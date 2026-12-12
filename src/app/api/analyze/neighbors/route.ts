import { NextResponse } from 'next/server';
import { createAiAnalyzer } from '@/features/aws-client/bedrockAnalyzer';
import { createHexagonRepository } from '@/features/aws-client/dynamoRepository';
import {
  AnalyzeZoneUseCase,
  NonLandLocationError,
} from '@/features/risk-analysis/analyzeZoneUseCase';
import {
  getNeighborH3Cells,
  h3ToBoundary,
  h3ToCenter,
  isValidH3Cell,
} from '@/features/risk-analysis/h3Utils';
import {
  CompareNeighborsRequestSchema,
  CompareNeighborsResponseSchema,
  type NeighborHex,
} from '@/features/risk-analysis/types';

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'El cuerpo de la solicitud debe ser un JSON válido.' },
      { status: 400 },
    );
  }

  const parsed = CompareNeighborsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Parámetros de comparación inválidos.',
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  const { h3Index } = parsed.data;
  if (!isValidH3Cell(h3Index)) {
    return NextResponse.json(
      { error: 'El índice H3 proporcionado no es válido.' },
      { status: 400 },
    );
  }

  try {
    const repository = createHexagonRepository();
    const analyzer = createAiAnalyzer();
    const useCase = new AnalyzeZoneUseCase({ repository, analyzer });

    const neighborIds = getNeighborH3Cells(h3Index);

    const results = await Promise.all(
      neighborIds.map(
        async (
          id,
        ): Promise<{ neighbor: NeighborHex; fromCache: boolean }> => {
          const center = h3ToCenter(id);
          const boundary = h3ToBoundary(id);
          const cached = await repository.getByH3Index(id);

          if (cached) {
            return {
              fromCache: true,
              neighbor: {
                h3Index: id,
                lat: center.lat,
                lng: center.lng,
                boundary,
                riskLevel: cached.riskLevel,
                riskScore: cached.riskScore,
                neighborhood: cached.neighborhood || cached.city,
              },
            };
          }

          try {
            const analyzed = await useCase.execute({
              lat: center.lat,
              lng: center.lng,
            });

            return {
              fromCache: false,
              neighbor: {
                h3Index: id,
                lat: center.lat,
                lng: center.lng,
                boundary,
                riskLevel: analyzed.record.riskLevel,
                riskScore: analyzed.record.riskScore,
                neighborhood:
                  analyzed.record.neighborhood || analyzed.record.city,
              },
            };
          } catch (neighborError) {
            if (neighborError instanceof NonLandLocationError) {
              return {
                fromCache: true,
                neighbor: {
                  h3Index: id,
                  lat: center.lat,
                  lng: center.lng,
                  boundary,
                },
              };
            }
            throw neighborError;
          }
        },
      ),
    );

    const neighbors = results.map((item) => item.neighbor);
    const cachedCount = results.filter((item) => item.fromCache).length;
    const analyzedCount = results.length - cachedCount;

    const payload = CompareNeighborsResponseSchema.parse({
      neighbors,
      analyzedCount,
      cachedCount,
    });

    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    console.error('[POST /api/analyze/neighbors] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Error interno al comparar las zonas vecinas.' },
      { status: 500 },
    );
  }
}
