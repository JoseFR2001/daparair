import { describe, expect, it } from 'vitest';
import {
  buildAnalyzePayload,
  buildNavigationLinks,
  DEMO_PRESETS,
  escapeHtml,
  extractShareTargetRequest,
  formatAnalysisSourceBadge,
  formatCoordinates,
  formatLatencyPill,
  formatLocationTitle,
  getCategoryMeta,
  getRiskVisualConfig,
  isValidBoundary,
} from './mapHelpers';

describe('world-map helpers', () => {
  describe('DEMO_PRESETS', () => {
    it('provides the 3 quick-demo presets with valid coordinates', () => {
      expect(DEMO_PRESETS).toHaveLength(3);
      expect(DEMO_PRESETS.map((preset) => preset.label)).toEqual([
        'Formosa, Argentina',
        'Palermo, Buenos Aires',
        'CDMX Centro',
      ]);

      for (const preset of DEMO_PRESETS) {
        expect(preset.lat).toBeGreaterThanOrEqual(-90);
        expect(preset.lat).toBeLessThanOrEqual(90);
        expect(preset.lng).toBeGreaterThanOrEqual(-180);
        expect(preset.lng).toBeLessThanOrEqual(180);
      }
    });
  });

  describe('getRiskVisualConfig', () => {
    it('returns teal transit styling, honest subtitle, and Spanish verdict for LOW risk', () => {
      const config = getRiskVisualConfig('LOW');
      expect(config.label).toBe('Da para ir');
      expect(config.subtitle).toBe('Sin alertas públicas recientes');
      expect(config.hex).toBe('#0D9488');
      expect(config.inkHex).toBe('#0F766E');
      expect(config.surfaceHex).toBe('#ECFDF5');
      expect(config.fillOpacity).toBeGreaterThan(0);
    });

    it('returns amber transit styling, subtitle, and Spanish verdict for MODERATE risk', () => {
      const config = getRiskVisualConfig('MODERATE');
      expect(config.label).toBe('Ir con cuidado');
      expect(config.subtitle).toBe('Alertas o antecedentes recientes en la zona');
      expect(config.hex).toBe('#D97706');
      expect(config.inkHex).toBe('#B45309');
      expect(config.surfaceHex).toBe('#FFFBEB');
    });

    it('returns crimson transit styling, subtitle, and Spanish verdict for HIGH risk', () => {
      const config = getRiskVisualConfig('HIGH');
      expect(config.label).toBe('Mejor evitar');
      expect(config.subtitle).toBe('Incidentes graves o alerta climática activa');
      expect(config.hex).toBe('#E11D48');
      expect(config.inkHex).toBe('#BE123C');
      expect(config.surfaceHex).toBe('#FFF1F2');
    });
  });

  describe('getCategoryMeta', () => {
    it('maps each reportable category to its neutral Spanish label', () => {
      expect(getCategoryMeta('security').label).toBe('Seguridad');
      expect(getCategoryMeta('weather').label).toBe('Clima');
      expect(getCategoryMeta('infrastructure').label).toBe('Infraestructura');
    });
  });

  describe('formatCoordinates', () => {
    it('formats southern and western coordinates with S and O hemispheres', () => {
      expect(formatCoordinates(-26.1849, -58.1731)).toBe(
        '26.1849° S, 58.1731° O',
      );
    });

    it('formats northern and eastern coordinates with N and E hemispheres', () => {
      expect(formatCoordinates(40.4168, 3.7038)).toBe('40.4168° N, 3.7038° E');
    });
  });

  describe('formatLatencyPill', () => {
    it('returns DynamoDB pill when served from cache under 100ms', () => {
      const pill = formatLatencyPill(true, 42);
      expect(pill.isCached).toBe(true);
      expect(pill.label).toBe('DynamoDB <100ms');
      expect(pill.detail).toContain('42 ms');
    });

    it('returns Bedrock IA pill in seconds when uncached latency >= 1000ms', () => {
      const pill = formatLatencyPill(false, 1450);
      expect(pill.isCached).toBe(false);
      expect(pill.label).toBe('Bedrock IA');
      expect(pill.detail).toBe('1.5 s');
    });

    it('returns Bedrock IA pill in milliseconds when uncached latency < 1000ms', () => {
      const pill = formatLatencyPill(false, 680);
      expect(pill.isCached).toBe(false);
      expect(pill.label).toBe('Bedrock IA');
      expect(pill.detail).toBe('680 ms');
    });
  });

  describe('formatLocationTitle', () => {
    it('joins unique non-empty geographic segments', () => {
      expect(formatLocationTitle('Palermo', 'Buenos Aires', 'Argentina')).toBe(
        'Palermo, Buenos Aires, Argentina',
      );
    });

    it('deduplicates repeated city and neighborhood names case-insensitively', () => {
      expect(formatLocationTitle('Formosa', 'formosa', 'Argentina')).toBe(
        'Formosa, Argentina',
      );
    });

    it('returns fallback label when all segments are empty', () => {
      expect(formatLocationTitle('', '   ', '')).toBe('Ubicación analizada');
    });
  });

  describe('isValidBoundary', () => {
    it('returns true for a valid hexagon polygon', () => {
      const hex: [number, number][] = [
        [-26.18, -58.17],
        [-26.185, -58.165],
        [-26.19, -58.17],
        [-26.19, -58.18],
        [-26.185, -58.185],
        [-26.18, -58.18],
      ];
      expect(isValidBoundary(hex)).toBe(true);
    });

    it('returns false when fewer than 3 vertices are provided', () => {
      expect(
        isValidBoundary([
          [-26.18, -58.17],
          [-26.19, -58.18],
        ]),
      ).toBe(false);
    });

    it('returns false when any coordinate is out of geographic bounds', () => {
      expect(
        isValidBoundary([
          [95, -58.17],
          [-26.185, -58.165],
          [-26.19, -58.17],
        ]),
      ).toBe(false);
    });
  });

  describe('buildAnalyzePayload', () => {
    it('parses direct lat, lng coordinates into numeric fields', () => {
      expect(buildAnalyzePayload(' -26.1849, -58.1731 ')).toEqual({
        lat: -26.1849,
        lng: -58.1731,
      });
    });

    it('passes Google Maps URLs as trimmed input strings', () => {
      const url = 'https://www.google.com/maps/@-34.5889,-58.4305,15z';
      expect(buildAnalyzePayload(`  ${url}  `)).toEqual({ input: url });
    });

    it('passes city names as trimmed input strings', () => {
      expect(buildAnalyzePayload('Formosa Centro')).toEqual({
        input: 'Formosa Centro',
      });
    });

    it('falls back to input string when numeric values exceed valid bounds', () => {
      expect(buildAnalyzePayload('120.5, 250.2')).toEqual({
        input: '120.5, 250.2',
      });
    });
  });

  describe('escapeHtml', () => {
    it('escapes HTML special characters safely', () => {
      expect(escapeHtml('<script>"alert(\'x\')&"</script>')).toBe(
        '&lt;script&gt;&quot;alert(&#39;x&#39;)&amp;&quot;&lt;/script&gt;',
      );
    });
  });

  describe('buildNavigationLinks', () => {
    it('builds Google Maps, Uber, and Waze deep links with encoded label', () => {
      const links = buildNavigationLinks(
        -26.1849,
        -58.1731,
        'Centro, Formosa, Argentina',
      );

      expect(links.googleMaps).toBe(
        'https://www.google.com/maps/dir/?api=1&destination=-26.1849,-58.1731',
      );
      expect(links.uber).toBe(
        'https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[latitude]=-26.1849&dropoff[longitude]=-58.1731&dropoff[nickname]=Centro%2C%20Formosa%2C%20Argentina',
      );
      expect(links.waze).toBe(
        'https://waze.com/ul?ll=-26.1849,-58.1731&navigate=yes',
      );
    });
  });

  describe('extractShareTargetRequest', () => {
    it('extracts numeric lat and lng query parameters', () => {
      expect(extractShareTargetRequest('?lat=-26.1849&lng=-58.1731')).toEqual({
        lat: -26.1849,
        lng: -58.1731,
      });
    });

    it('extracts shared text or url query parameters', () => {
      expect(
        extractShareTargetRequest(
          '?text=Ubicaci%C3%B3n%3A%20https%3A%2F%2Fmaps.app.goo.gl%2Fxyz123',
        ),
      ).toEqual({
        input: 'Ubicación: https://maps.app.goo.gl/xyz123',
      });

      expect(
        extractShareTargetRequest(
          '?url=https%3A%2F%2Fmaps.app.goo.gl%2Fabc987',
        ),
      ).toEqual({
        input: 'https://maps.app.goo.gl/abc987',
      });
    });

    it('returns null when no supported query parameters are present', () => {
      expect(extractShareTargetRequest('')).toBeNull();
      expect(extractShareTargetRequest('?utm_source=demo')).toBeNull();
    });
  });

  describe('formatAnalysisSourceBadge', () => {
    it('formats cached DynamoDB reads in milliseconds', () => {
      expect(formatAnalysisSourceBadge(true, 48)).toEqual({
        isCached: true,
        label: 'Índice H3 · 48 ms',
        title: 'Lectura pre-indexada desde Amazon DynamoDB en 48 ms',
      });
    });

    it('formats fresh Bedrock synthesis in seconds when >= 1000 ms', () => {
      expect(formatAnalysisSourceBadge(false, 4240)).toEqual({
        isCached: false,
        label: 'Bedrock IA · 4.2 s',
        title: 'Zona sintetizada en vivo con Amazon Bedrock en 4.2 s',
      });
    });

    it('clamps sub-millisecond latencies to at least 1 ms', () => {
      expect(formatAnalysisSourceBadge(true, 0).label).toBe('Índice H3 · 1 ms');
    });
  });
});
