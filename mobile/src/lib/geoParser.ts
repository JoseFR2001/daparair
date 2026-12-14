export const DEFAULT_BASE_URL = 'https://daparair.amplify.app';
export const ALLOWED_WEBVIEW_ORIGIN = new URL(DEFAULT_BASE_URL).origin;
export const MAX_QUERY_LENGTH = 256;

export type NavigationAction = 'allow-webview' | 'open-external' | 'block';

export const WEBVIEW_BRIDGE_SCRIPT = `(function(){try{var id='daparair-hide-install-cta';if(!document.getElementById(id)){var style=document.createElement('style');style.id=id;style.textContent='a[href="/instalar"],a[href^="/instalar?"],a[href^="/instalar#"]{display:none !important;}a[data-apk-help="true"]{position:fixed !important;top:1rem !important;left:1rem !important;right:auto !important;width:2.5rem !important;height:2.5rem !important;padding:0 !important;justify-content:center !important;}a[data-apk-help="true"] span{display:none !important;}';(document.head||document.documentElement).appendChild(style);}var postTheme=function(){try{var theme=document.documentElement.getAttribute('data-theme')==='dark'?'dark':'light';if(window.ReactNativeWebView&&window.ReactNativeWebView.postMessage){window.ReactNativeWebView.postMessage(JSON.stringify({type:'theme',theme:theme}));}}catch(e){}};postTheme();if(!window.__daparairThemeObserver&&typeof MutationObserver!=='undefined'){window.__daparairThemeObserver=new MutationObserver(postTheme);window.__daparairThemeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});}}catch(e){}})();true;`;

interface Coordinates {
  lat: number;
  lng: number;
}

const COORD_PAIR_REGEX =
  /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*-?\d+(?:\.\d+)?)?(?:\s*\(.*\))?\s*$/;

const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;
const SAFE_TEL_REGEX = /^tel:\+?[\d\s()-]{3,20}$/i;

function isValidCoordinates(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function isZeroPlaceholder(lat: number, lng: number): boolean {
  return lat === 0 && lng === 0;
}

function normalizeQueryParam(raw: string | null): string {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) {
    return '';
  }
  return trimmed.slice(0, MAX_QUERY_LENGTH);
}

function parseCoordinatePair(raw: string): Coordinates | null {
  const match = COORD_PAIR_REGEX.exec(raw);
  if (!match) {
    return null;
  }

  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!isValidCoordinates(lat, lng)) {
    return null;
  }

  return { lat, lng };
}

function parseCoordinateParams(
  latRaw: string | null,
  lngRaw: string | null
): Coordinates | null {
  const latTrimmed = latRaw?.trim() ?? '';
  const lngTrimmed = lngRaw?.trim() ?? '';
  if (!latTrimmed || !lngTrimmed) {
    return null;
  }

  const lat = Number(latTrimmed);
  const lng = Number(lngTrimmed);
  if (!isValidCoordinates(lat, lng) || isZeroPlaceholder(lat, lng)) {
    return null;
  }

  return { lat, lng };
}

function formatCoordinatesUrl(baseUrl: string, coords: Coordinates): string {
  return `${baseUrl}/?lat=${coords.lat}&lng=${coords.lng}`;
}

function formatQueryUrl(baseUrl: string, query: string): string {
  return `${baseUrl}/?q=${encodeURIComponent(query)}`;
}

function parseSearchParamsTarget(
  searchParams: URLSearchParams,
  baseUrl: string
): string | null {
  const coords = parseCoordinateParams(
    searchParams.get('lat'),
    searchParams.get('lng')
  );
  if (coords) {
    return formatCoordinatesUrl(baseUrl, coords);
  }

  const qParam = normalizeQueryParam(searchParams.get('q'));
  if (qParam) {
    const qCoords = parseCoordinatePair(qParam);
    if (qCoords && !isZeroPlaceholder(qCoords.lat, qCoords.lng)) {
      return formatCoordinatesUrl(baseUrl, qCoords);
    }
    if (!qCoords) {
      return formatQueryUrl(baseUrl, qParam);
    }
  }

  return null;
}

function parseGeoUri(rawUrl: string, baseUrl: string): string | null {
  const withoutScheme = rawUrl.slice(4);
  const queryIndex = withoutScheme.indexOf('?');
  const rawCoordsPart =
    queryIndex === -1 ? withoutScheme : withoutScheme.slice(0, queryIndex);
  const rawQueryPart =
    queryIndex === -1 ? '' : withoutScheme.slice(queryIndex + 1);

  // Strip optional RFC 5870 geo parameters such as ";u=35" or ";crs=wgs84"
  const coordsPart = rawCoordsPart.split(';')[0] ?? '';
  const pathCoords = parseCoordinatePair(coordsPart);

  const params = new URLSearchParams(rawQueryPart);
  const rawQParam = normalizeQueryParam(params.get('q'));
  const qParam = rawQParam.replace(/^loc:/i, '').trim();
  const qCoords = qParam ? parseCoordinatePair(qParam) : null;

  if (qCoords && !isZeroPlaceholder(qCoords.lat, qCoords.lng)) {
    return formatCoordinatesUrl(baseUrl, qCoords);
  }

  if (pathCoords && !isZeroPlaceholder(pathCoords.lat, pathCoords.lng)) {
    return formatCoordinatesUrl(baseUrl, pathCoords);
  }

  if (qParam && !qCoords) {
    return formatQueryUrl(baseUrl, qParam);
  }

  return null;
}

function parseCustomSchemeUrl(rawUrl: string, baseUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    return parseSearchParamsTarget(parsed.searchParams, baseUrl);
  } catch {
    return null;
  }
}

function parseRelativePathUrl(rawUrl: string, baseUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl, `${baseUrl}/`);
    return parseSearchParamsTarget(parsed.searchParams, baseUrl);
  } catch {
    return null;
  }
}

function parseHttpsUrl(rawUrl: string, baseUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const allowedOrigin = new URL(baseUrl).origin;
    if (parsed.origin !== allowedOrigin) {
      return null;
    }

    const latRaw = parsed.searchParams.get('lat');
    const lngRaw = parsed.searchParams.get('lng');
    if (latRaw !== null || lngRaw !== null) {
      const coords = parseCoordinateParams(latRaw, lngRaw);
      if (!coords) {
        return null;
      }
      return formatCoordinatesUrl(baseUrl, coords);
    }

    const qRaw = parsed.searchParams.get('q');
    if (qRaw !== null) {
      const qParam = normalizeQueryParam(qRaw);
      if (!qParam) {
        return null;
      }
      const qCoords = parseCoordinatePair(qParam);
      if (qCoords && !isZeroPlaceholder(qCoords.lat, qCoords.lng)) {
        return formatCoordinatesUrl(baseUrl, qCoords);
      }
      if (!qCoords) {
        return formatQueryUrl(baseUrl, qParam);
      }
      return null;
    }

    const path = parsed.pathname || '/';
    return `${baseUrl}${path}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

export function resolveExplicitTargetWebUrl(
  incomingUrl: string | null | undefined,
  baseUrl = DEFAULT_BASE_URL
): string | null {
  if (!incomingUrl || typeof incomingUrl !== 'string') {
    return null;
  }

  const trimmed = incomingUrl.trim();
  if (!trimmed) {
    return null;
  }

  const normalizedBase = baseUrl.replace(/\/+$/, '');

  if (/^geo:/i.test(trimmed)) {
    return parseGeoUri(trimmed, normalizedBase);
  }

  if (/^daparair:/i.test(trimmed)) {
    return parseCustomSchemeUrl(trimmed, normalizedBase);
  }

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return parseRelativePathUrl(trimmed, normalizedBase);
  }

  if (/^https:/i.test(trimmed)) {
    return parseHttpsUrl(trimmed, normalizedBase);
  }

  return null;
}

export function buildTargetWebUrl(
  incomingUrl: string | null | undefined,
  baseUrl = DEFAULT_BASE_URL
): string {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  return (
    resolveExplicitTargetWebUrl(incomingUrl, normalizedBase) ??
    `${normalizedBase}/`
  );
}

export function classifyNavigationUrl(
  rawUrl: string,
  allowedOrigin = ALLOWED_WEBVIEW_ORIGIN
): NavigationAction {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return 'block';
  }

  if (CONTROL_CHAR_REGEX.test(rawUrl)) {
    return 'block';
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return 'block';
  }

  if (trimmed === 'about:blank') {
    return 'allow-webview';
  }

  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();

    if (protocol === 'tel:') {
      return SAFE_TEL_REGEX.test(trimmed) ? 'open-external' : 'block';
    }

    if (protocol === 'mailto:') {
      const address = trimmed.slice('mailto:'.length).split('?')[0]?.trim() ?? '';
      return address.length > 0 ? 'open-external' : 'block';
    }

    if (protocol === 'https:') {
      if (parsed.origin === allowedOrigin) {
        return 'allow-webview';
      }
      return 'open-external';
    }

    return 'block';
  } catch {
    return 'block';
  }
}
