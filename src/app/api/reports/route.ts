import { NextResponse } from 'next/server';
import { createAiAnalyzer } from '@/features/aws-client/bedrockAnalyzer';
import { createHexagonRepository } from '@/features/aws-client/dynamoRepository';
import { NonLandLocationError } from '@/features/risk-analysis/analyzeZoneUseCase';
import {
  extractClientKey,
  reportRateLimiter,
} from '@/features/risk-analysis/rateLimit';
import { SubmitReportUseCase } from '@/features/risk-analysis/submitReportUseCase';
import { ReportRequestSchema } from '@/features/risk-analysis/types';

export async function POST(request: Request): Promise<NextResponse> {
  const rateLimit = reportRateLimiter.check(extractClientKey(request.headers));
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error:
          'Alcanzaste el límite de reportes recientes. Intentá nuevamente en unos minutos.',
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(rateLimit.retryAfterSeconds),
        },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'El cuerpo de la solicitud debe ser un JSON válido.' },
      { status: 400 },
    );
  }

  const parsed = ReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Datos del reporte ciudadano inválidos.',
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  try {
    const useCase = new SubmitReportUseCase({
      repository: createHexagonRepository(),
      analyzer: createAiAnalyzer(),
    });

    const result = await useCase.execute(parsed.data);
    return NextResponse.json(result, { status: result.accepted ? 201 : 200 });
  } catch (error) {
    if (error instanceof NonLandLocationError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }

    if (error instanceof RangeError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error('[POST /api/reports] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Error interno al procesar el reporte ciudadano.' },
      { status: 500 },
    );
  }
}
