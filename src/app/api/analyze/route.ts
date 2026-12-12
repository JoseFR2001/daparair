import { NextResponse } from 'next/server';
import { createAiAnalyzer } from '@/features/aws-client/bedrockAnalyzer';
import { createHexagonRepository } from '@/features/aws-client/dynamoRepository';
import {
  AnalyzeZoneUseCase,
  NonLandLocationError,
} from '@/features/risk-analysis/analyzeZoneUseCase';
import { LocationResolutionError } from '@/features/risk-analysis/locationParser';
import { AnalyzeRequestSchema } from '@/features/risk-analysis/types';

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

  const parsed = AnalyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Parámetros de análisis inválidos.',
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  const hasCoordinates =
    parsed.data.lat !== undefined && parsed.data.lng !== undefined;
  const hasInput = Boolean(parsed.data.input);

  if (!hasCoordinates && !hasInput) {
    return NextResponse.json(
      {
        error:
          'Debe proporcionar coordenadas (lat y lng) o una ubicación/enlace de Google Maps en el campo input.',
      },
      { status: 400 },
    );
  }

  try {
    const useCase = new AnalyzeZoneUseCase({
      repository: createHexagonRepository(),
      analyzer: createAiAnalyzer(),
    });

    const result = await useCase.execute(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof NonLandLocationError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }

    if (error instanceof LocationResolutionError || error instanceof RangeError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error('[POST /api/analyze] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Error interno al analizar la zona solicitada.' },
      { status: 500 },
    );
  }
}
