import { NextResponse } from 'next/server';
import {
  LocationSearchQuerySchema,
  searchLocationSuggestions,
} from '@/features/risk-analysis/locationSearch';

const CACHE_CONTROL_HEADER = 'public, max-age=300';

export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const rawQuery = searchParams.get('q');

  if (rawQuery === null) {
    return NextResponse.json(
      {
        error: 'Debe proporcionar el parámetro de búsqueda q.',
        suggestions: [],
      },
      { status: 400 },
    );
  }

  const parsedQuery = LocationSearchQuerySchema.safeParse(rawQuery);
  if (!parsedQuery.success) {
    return NextResponse.json(
      { suggestions: [] },
      { status: 200, headers: { 'Cache-Control': CACHE_CONTROL_HEADER } },
    );
  }

  const result = await searchLocationSuggestions(parsedQuery.data);
  return NextResponse.json(result, {
    status: 200,
    headers: { 'Cache-Control': CACHE_CONTROL_HEADER },
  });
}
