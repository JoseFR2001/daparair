import { SourceLinkSchema, type SourceLink } from '@/features/risk-analysis/types';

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
    /(lluvia|tormenta|alerta|clima|inundaci[oó]n|viento|granizo|temporal|calor|temperatura|meteorol[oó]gic)/.test(
      normalized,
    )
  ) {
    return 'weather';
  }

  return 'infrastructure';
}

export function parseGoogleNewsRssXml(xml: string, maxItems = 8): SourceLink[] {
  const items: SourceLink[] = [];
  const itemMatches = xml.matchAll(/<item>([\s\S]*?)<\/item>/gi);

  for (const match of itemMatches) {
    if (items.length >= maxItems) {
      break;
    }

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

    let publishedAt: string | undefined;
    if (pubDate) {
      const parsedDate = new Date(pubDate);
      if (!Number.isNaN(parsedDate.getTime())) {
        publishedAt = parsedDate.toISOString();
      }
    }

    const candidate = SourceLinkSchema.safeParse({
      title: cleanTitle || rawTitle,
      url,
      source: inferredSource,
      publishedAt,
      category: classifyHeadline(cleanTitle || rawTitle),
    });

    if (candidate.success) {
      items.push(candidate.data);
    }
  }

  return items;
}

export interface NewsSourceAdapter {
  fetchByLocation(city: string, neighborhood: string): Promise<SourceLink[]>;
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

  async fetchByLocation(city: string, neighborhood: string): Promise<SourceLink[]> {
    const normalizedCity = city.trim().toLowerCase();
    if (GENERIC_CITY_NAMES.has(normalizedCity)) {
      return [];
    }

    const locationTerm =
      neighborhood && neighborhood !== city && neighborhood !== 'Área general'
        ? `"${neighborhood}" "${city}"`
        : `"${city}"`;

    const query = `${locationTerm} (seguridad OR robo OR tormenta OR inundacion OR transito OR corte)`;
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=es-419&gl=AR&ceid=AR:es-419`;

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
