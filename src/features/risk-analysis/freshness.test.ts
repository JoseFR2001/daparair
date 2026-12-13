import { describe, expect, it } from 'vitest';
import {
  EPHEMERAL_MAX_AGE_DAYS,
  MAX_NEWS_AGE_DAYS,
  computeFreshnessWeight,
  formatRelativeAgeEs,
  isEphemeralHeadline,
} from './freshness';

const NOW_MS = Date.parse('2026-12-13T12:00:00.000Z');
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

describe('News freshness & time-decay engine (freshness.ts)', () => {
  it('exports expected cutoff constants', () => {
    expect(MAX_NEWS_AGE_DAYS).toBe(30);
    expect(EPHEMERAL_MAX_AGE_DAYS).toBe(3);
  });

  it('classifies transient street and weather disruptions as ephemeral', () => {
    expect(isEphemeralHeadline('Piquete y corte de ruta en acceso norte')).toBe(true);
    expect(isEphemeralHeadline('Corte de calle por manifestación en el centro')).toBe(true);
    expect(isEphemeralHeadline('Corte total en avenida principal')).toBe(true);
    expect(isEphemeralHeadline('Alerta meteorológica por tormenta y granizo')).toBe(true);
    expect(isEphemeralHeadline('Inundación y anegamiento tras fuertes lluvias')).toBe(true);
    expect(isEphemeralHeadline('Densa niebla reduce visibilidad en autopista')).toBe(true);

    expect(isEphemeralHeadline('Robo a mano armada en zona comercial')).toBe(false);
    expect(isEphemeralHeadline('Derrumbe en ruta de montaña tras sismo')).toBe(false);
    expect(isEphemeralHeadline('Incendio forestal en zona serrana')).toBe(false);
    expect(isEphemeralHeadline('Choque múltiple en autopista')).toBe(false);
  });

  it('applies 30-day ceiling, 72-hour ephemeral cutoff, and tiered weights', () => {
    const futureSkew = new Date(NOW_MS + 2 * HOUR_MS).toISOString();
    const oneDayAgo = new Date(NOW_MS - 1 * DAY_MS).toISOString();
    const threeDaysAgo = new Date(NOW_MS - 3 * DAY_MS).toISOString();
    const fourDaysAgo = new Date(NOW_MS - 4 * DAY_MS).toISOString();
    const fourteenDaysAgo = new Date(NOW_MS - 14 * DAY_MS).toISOString();
    const twentyDaysAgo = new Date(NOW_MS - 20 * DAY_MS).toISOString();
    const thirtyDaysAgo = new Date(NOW_MS - 30 * DAY_MS).toISOString();
    const thirtyOneDaysAgo = new Date(NOW_MS - 31 * DAY_MS).toISOString();

    expect(computeFreshnessWeight(futureSkew, false, NOW_MS)).toBe(1.0);
    expect(computeFreshnessWeight(futureSkew, true, NOW_MS)).toBe(1.0);

    expect(computeFreshnessWeight(oneDayAgo, false, NOW_MS)).toBe(1.0);
    expect(computeFreshnessWeight(threeDaysAgo, true, NOW_MS)).toBe(1.0);

    expect(computeFreshnessWeight(fourDaysAgo, false, NOW_MS)).toBe(0.5);
    expect(computeFreshnessWeight(fourDaysAgo, true, NOW_MS)).toBe(0);
    expect(computeFreshnessWeight(fourteenDaysAgo, false, NOW_MS)).toBe(0.5);

    expect(computeFreshnessWeight(twentyDaysAgo, false, NOW_MS)).toBe(0.25);
    expect(computeFreshnessWeight(thirtyDaysAgo, false, NOW_MS)).toBe(0.25);
    expect(computeFreshnessWeight(thirtyOneDaysAgo, false, NOW_MS)).toBe(0);
    expect(computeFreshnessWeight(thirtyOneDaysAgo, true, NOW_MS)).toBe(0);
  });

  it('handles missing or invalid dates conservatively', () => {
    expect(computeFreshnessWeight(undefined, false, NOW_MS)).toBe(0.35);
    expect(computeFreshnessWeight('not-a-date', false, NOW_MS)).toBe(0.35);
    expect(computeFreshnessWeight(undefined, true, NOW_MS)).toBe(0);
    expect(computeFreshnessWeight('invalid', true, NOW_MS)).toBe(0);
  });

  it('formats concise Spanish relative ages using es-AR locale', () => {
    expect(formatRelativeAgeEs(undefined, NOW_MS)).toBe('reciente');
    expect(formatRelativeAgeEs('invalid', NOW_MS)).toBe('reciente');
    expect(formatRelativeAgeEs(new Date(NOW_MS + 60_000).toISOString(), NOW_MS)).toBe(
      'reciente',
    );
    expect(formatRelativeAgeEs(new Date(NOW_MS - 4 * HOUR_MS).toISOString(), NOW_MS)).toBe(
      'hace 4 horas',
    );
    expect(formatRelativeAgeEs(new Date(NOW_MS - 1 * DAY_MS).toISOString(), NOW_MS)).toBe(
      'ayer',
    );
    expect(formatRelativeAgeEs(new Date(NOW_MS - 12 * DAY_MS).toISOString(), NOW_MS)).toBe(
      'hace 12 días',
    );
  });
});
