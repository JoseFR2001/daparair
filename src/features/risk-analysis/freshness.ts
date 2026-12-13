export const MAX_NEWS_AGE_DAYS = 30;
export const EPHEMERAL_MAX_AGE_DAYS = 3;

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

const EPHEMERAL_HEADLINE_REGEX =
  /(piquete|corte de ruta|corte de calle|corte total|manifestaci[oó]n|tormenta|granizo|inundaci[oó]n|inundacion|anegamiento|niebla|alerta meteorol[oó]gic)/i;

const RELATIVE_TIME_FORMATTER_ES = new Intl.RelativeTimeFormat('es-AR', {
  numeric: 'auto',
});

/**
 * Identifies transient street or weather disruption headlines whose relevance
 * expires much faster than structural crime or major incidents.
 */
export function isEphemeralHeadline(title: string): boolean {
  return EPHEMERAL_HEADLINE_REGEX.test(title);
}

/**
 * Computes a deterministic freshness weight in [0, 1] for a news signal.
 * - Articles older than 30 days are discarded (0).
 * - Ephemeral disruptions older than 3 days (72h) are discarded (0).
 * - Valid articles receive tiered weights: <=3d -> 1.0, <=14d -> 0.5, <=30d -> 0.25.
 * - Missing or unparseable dates return 0 for ephemeral items and 0.35 otherwise.
 */
export function computeFreshnessWeight(
  publishedAt: string | undefined,
  isEphemeral: boolean,
  nowMs: number = Date.now(),
): number {
  if (!publishedAt) {
    return isEphemeral ? 0 : 0.35;
  }

  const parsedMs = Date.parse(publishedAt);
  if (!Number.isFinite(parsedMs)) {
    return isEphemeral ? 0 : 0.35;
  }

  const ageDays = (nowMs - parsedMs) / MS_PER_DAY;
  if (ageDays > MAX_NEWS_AGE_DAYS) {
    return 0;
  }

  if (isEphemeral && ageDays > EPHEMERAL_MAX_AGE_DAYS) {
    return 0;
  }

  if (ageDays <= 3) {
    return 1.0;
  }

  if (ageDays <= 14) {
    return 0.5;
  }

  return 0.25;
}

/**
 * Formats a concise Spanish relative-age label (e.g. "hace 4 horas", "ayer", "hace 12 días").
 */
export function formatRelativeAgeEs(
  publishedAt: string | undefined,
  nowMs: number = Date.now(),
): string {
  if (!publishedAt) {
    return 'reciente';
  }

  const parsedMs = Date.parse(publishedAt);
  if (!Number.isFinite(parsedMs)) {
    return 'reciente';
  }

  const diffMs = Math.max(0, nowMs - parsedMs);
  if (diffMs < MS_PER_MINUTE) {
    return 'reciente';
  }

  if (diffMs < MS_PER_HOUR) {
    const minutes = Math.floor(diffMs / MS_PER_MINUTE);
    return RELATIVE_TIME_FORMATTER_ES.format(-minutes, 'minute');
  }

  if (diffMs < MS_PER_DAY) {
    const hours = Math.floor(diffMs / MS_PER_HOUR);
    return RELATIVE_TIME_FORMATTER_ES.format(-hours, 'hour');
  }

  const days = Math.floor(diffMs / MS_PER_DAY);
  return RELATIVE_TIME_FORMATTER_ES.format(-days, 'day');
}
