import { NextResponse } from 'next/server';
import { createAiAnalyzer } from '@/features/aws-client/bedrockAnalyzer';
import { createHexagonRepository } from '@/features/aws-client/dynamoRepository';
import { AnalyzeZoneUseCase } from '@/features/risk-analysis/analyzeZoneUseCase';
import { CompareNeighborsUseCase } from '@/features/risk-analysis/compareNeighborsUseCase';
import { isValidH3Cell } from '@/features/risk-analysis/h3Utils';
import { CompareNeighborsRequestSchema } from '@/features/risk-analysis/types';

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

  if (!isValidH3Cell(parsed.data.h3Index)) {
    return NextResponse.json(
      { error: 'El índice H3 proporcionado no es válido.' },
      { status: 400 },
    );
  }

  try {
    const repository = createHexagonRepository();
    const analyzer = createAiAnalyzer();
    const analyzeZoneUseCase = new AnalyzeZoneUseCase({ repository, analyzer });
    const compareUseCase = new CompareNeighborsUseCase({
      repository,
      analyzeZoneUseCase,
    });

    const payload = await compareUseCase.execute(parsed.data);
    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    if (error instanceof RangeError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error('[POST /api/analyze/neighbors] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Error interno al comparar las zonas vecinas.' },
      { status: 500 },
    );
  }
}
