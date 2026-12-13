import {
  computeFreshnessWeight,
  isEphemeralHeadline,
} from '@/features/risk-analysis/freshness';
import { SourceLinkSchema, type SourceLink } from '@/features/risk-analysis/types';

export interface GoogleNewsLocale {
  hl: string;
  gl: string;
  ceid: string;
}

const DEFAULT_GOOGLE_NEWS_LOCALE: GoogleNewsLocale = {
  hl: 'es-419',
  gl: 'AR',
  ceid: 'AR:es-419',
};

const COUNTRY_LOCALE_MAP: Record<string, GoogleNewsLocale> = {
  argentina: { hl: 'es-419', gl: 'AR', ceid: 'AR:es-419' },
  ar: { hl: 'es-419', gl: 'AR', ceid: 'AR:es-419' },
  mexico: { hl: 'es-419', gl: 'MX', ceid: 'MX:es-419' },
  mx: { hl: 'es-419', gl: 'MX', ceid: 'MX:es-419' },
  colombia: { hl: 'es-419', gl: 'CO', ceid: 'CO:es-419' },
  co: { hl: 'es-419', gl: 'CO', ceid: 'CO:es-419' },
  chile: { hl: 'es-419', gl: 'CL', ceid: 'CL:es-419' },
  cl: { hl: 'es-419', gl: 'CL', ceid: 'CL:es-419' },
  uruguay: { hl: 'es-419', gl: 'UY', ceid: 'UY:es-419' },
  uy: { hl: 'es-419', gl: 'UY', ceid: 'UY:es-419' },
  peru: { hl: 'es-419', gl: 'PE', ceid: 'PE:es-419' },
  pe: { hl: 'es-419', gl: 'PE', ceid: 'PE:es-419' },
  paraguay: { hl: 'es-419', gl: 'PY', ceid: 'PY:es-419' },
  py: { hl: 'es-419', gl: 'PY', ceid: 'PY:es-419' },
  ecuador: { hl: 'es-419', gl: 'EC', ceid: 'EC:es-419' },
  ec: { hl: 'es-419', gl: 'EC', ceid: 'EC:es-419' },
  bolivia: { hl: 'es-419', gl: 'BO', ceid: 'BO:es-419' },
  bo: { hl: 'es-419', gl: 'BO', ceid: 'BO:es-419' },
  brasil: { hl: 'es-419', gl: 'BR', ceid: 'BR:es-419' },
  brazil: { hl: 'es-419', gl: 'BR', ceid: 'BR:es-419' },
  br: { hl: 'es-419', gl: 'BR', ceid: 'BR:es-419' },
  espana: { hl: 'es', gl: 'ES', ceid: 'ES:es' },
  spain: { hl: 'es', gl: 'ES', ceid: 'ES:es' },
  es: { hl: 'es', gl: 'ES', ceid: 'ES:es' },
};

function normalizeCountryKey(country: string): string {
  return country
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function resolveGoogleNewsLocale(country?: string): GoogleNewsLocale {
  if (!country) {
    return DEFAULT_GOOGLE_NEWS_LOCALE;
  }

  const normalized = normalizeCountryKey(country);
  return COUNTRY_LOCALE_MAP[normalized] ?? DEFAULT_GOOGLE_NEWS_LOCALE;
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .trim();
}

function extractTagContent(block: string, tagName: string): string | undefined {
  const regex = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(regex);
  return match ? decodeXmlEntities(match[1]) : undefined;
}

function classifyHeadline(title: string): SourceLink['category'] {
  const normalized = title.toLowerCase();

  if (
    /(robo|asalto|inseguridad|delito|polic[ií]a|detenido|tiroteo|hurto|violencia|homicidio|seguridad)/.test(
      normalized,
    )
  ) {
    return 'security';
  }

  if (
    /(lluvia|tormenta|alerta|clima|inundaci[oó]n|inundacion|viento|granizo|temporal|calor|temperatura|meteorol[oó]gic|derrumbe|deslizamiento|incendio|humo|ola de calor|calor extremo|niebla|sequ[ií]a)/.test(
      normalized,
    )
  ) {
    return 'weather';
  }

  if (
    /(accidente|choque|vuelco|piquete|corte de ruta|tr[aá]nsito)/.test(normalized)
  ) {
    return 'infrastructure';
  }

  return 'infrastructure';
}

interface ScoredSourceItem {
  item: SourceLink;
  freshnessWeight: number;
  publishedMs: number;
}

export function parseGoogleNewsRssXml(
  xml: string,
  maxItems = 8,
  nowMs: number = Date.now(),
): SourceLink[] {
  const scoredItems: ScoredSourceItem[] = [];
  const itemMatches = xml.matchAll(/<item>([\s\S]*?)<\/item>/gi);

  for (const match of itemMatches) {
    const block = match[1];
    const rawTitle = extractTagContent(block, 'title');
    const url = extractTagContent(block, 'link');
    const sourceTag = extractTagContent(block, 'source');
    const pubDate = extractTagContent(block, 'pubDate');

    if (!rawTitle || !url) {
      continue;
    }

    const titleParts = rawTitle.split(' - ');
    const inferredSource =
      sourceTag ?? (titleParts.length > 1 ? titleParts[titleParts.length - 1] : 'Google News');
    const cleanTitle =
      titleParts.length > 1 ? titleParts.slice(0, -1).join(' - ').trim() : rawTitle;
    const effectiveTitle = cleanTitle || rawTitle;

    let publishedAt: string | undefined;
    let publishedMs = -Infinity;
    if (pubDate) {
      const parsedDate = new Date(pubDate);
      if (!Number.isNaN(parsedDate.getTime())) {
        publishedAt = parsedDate.toISOString();
        publishedMs = parsedDate.getTime();
      }
    }

    const freshnessWeight = computeFreshnessWeight(
      publishedAt,
      isEphemeralHeadline(effectiveTitle),
      nowMs,
    );
    if (freshnessWeight === 0) {
      continue;
    }

    const candidate = SourceLinkSchema.safeParse({
      title: effectiveTitle,
      url,
      source: inferredSource,
      publishedAt,
      category: classifyHeadline(effectiveTitle),
    });

    if (candidate.success) {
      scoredItems.push({
        item: candidate.data,
        freshnessWeight,
        publishedMs,
      });
    }
  }

  scoredItems.sort((a, b) => {
    if (b.freshnessWeight !== a.freshnessWeight) {
      return b.freshnessWeight - a.freshnessWeight;
    }
    return b.publishedMs - a.publishedMs;
  });

  return scoredItems.slice(0, maxItems).map((entry) => entry.item);
}

export interface NewsSourceAdapter {
  fetchByLocation(
    city: string,
    neighborhood: string,
    country?: string,
  ): Promise<SourceLink[]>;
}

const GENERIC_CITY_NAMES = new Set([
  '',
  'zona consultada',
  'zona sin identificar',
  'área general',
  'area general',
  'desconocido',
]);

export class GoogleNewsRssAdapter implements NewsSourceAdapter {
  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  async fetchByLocation(
    city: string,
    neighborhood: string,
    country?: string,
  ): Promise<SourceLink[]> {
    const normalizedCity = city.trim().toLowerCase();
    if (GENERIC_CITY_NAMES.has(normalizedCity)) {
      return [];
    }

    const locationTerm =
      neighborhood && neighborhood !== city && neighborhood !== 'Área general'
        ? `"${neighborhood}" "${city}"`
        : `"${city}"`;

    const query = `${locationTerm} (seguridad OR robo OR asalto OR tiroteo OR tormenta OR inundacion OR derrumbe OR incendio OR "ola de calor" OR accidente OR choque OR piquete OR "corte de ruta") when:30d`;
    const locale = resolveGoogleNewsLocale(country);
    const url =
      `https://news.google.com/rss/search?q=${encodeURIComponent(query)}` +
      `&hl=${encodeURIComponent(locale.hl)}` +
      `&gl=${encodeURIComponent(locale.gl)}` +
      `&ceid=${encodeURIComponent(locale.ceid)}`;

    try {
      const response = await this.fetchImpl(url, {
        headers: {
          'User-Agent': 'DaParaIr-SituationalRadar/1.0',
        },
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        return [];
      }

      const xml = await response.text();
      return parseGoogleNewsRssXml(xml);
    } catch {
      return [];
    }
  }
}
