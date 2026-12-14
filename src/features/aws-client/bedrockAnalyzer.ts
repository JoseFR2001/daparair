import {
  BedrockRuntimeClient,
  ConverseCommand,
} from '@aws-sdk/client-bedrock-runtime';
import { z } from 'zod';
import {
  computeFreshnessWeight,
  formatRelativeAgeEs,
  isEphemeralHeadline,
} from '@/features/risk-analysis/freshness';
import { sanitizePiiText } from '@/features/risk-analysis/pii';
import type {
  AiAnalyzer,
  ReportAnalysisInput,
  ZoneAnalysisInput,
  ZoneAnalysisOutput,
  ZoneAnalysisResult,
} from '@/features/risk-analysis/ports';
import { scoreToRiskLevel } from '@/features/risk-analysis/scoring';
import {
  BedrockAnalysisOutputSchema,
  RecentEventSchema,
  RiskLevelSchema,
  type BedrockAnalysisOutput,
  type RecentEvent,
  type RiskLevel,
  type WeatherSnapshot,
} from '@/features/risk-analysis/types';
import { tryGetAwsEnv } from './env';

export { sanitizePiiText };

export type {
  AiAnalyzer,
  ReportAnalysisInput,
  ZoneAnalysisInput,
  ZoneAnalysisOutput,
  ZoneAnalysisResult,
};

const BedrockZoneOutputSchema = z.object({
  riskLevel: RiskLevelSchema,
  riskScore: z.number().min(0).max(100),
  aiSummary: z.string().min(1),
  preventiveAdvice: z.string().min(1),
  recentEvents: z.array(RecentEventSchema).max(10),
});

const LAW_25326_SYSTEM_PROMPT = [
  'Eres el motor de análisis situacional urbano y climático de "¿DaParaIr?".',
  'Cumples estrictamente la Ley 25.326 de Protección de Datos Personales de Argentina.',
  'REGLAS OBLIGATORIAS DE ANONIMIZACIÓN:',
  '- Nunca incluyas nombres propios de personas, apellidos, apodos ni perfiles personales.',
  '- Nunca incluyas patentes de vehículos, números de DNI, CUIT, teléfonos ni correos electrónicos.',
  '- Nunca incluyas numeraciones exactas de domicilios (alturas catastrales); generaliza a barrio, intersección aproximada o zona.',
  '- Redacta siempre en español neutro, claro y profesional.',
  '- Responde exclusivamente con un objeto JSON válido, sin texto adicional ni bloques markdown.',
].join('\n');

const SECURITY_KEYWORDS = [
  'robo',
  'asalto',
  'inseguridad',
  'hurto',
  'tiroteo',
  'policía',
  'policia',
  'delito',
  'arrebato',
  'motochorro',
  'violencia',
  'secuestro',
];

const WEATHER_KEYWORDS = [
  'lluvia',
  'tormenta',
  'inundación',
  'inundacion',
  'granizo',
  'viento',
  'alerta',
  'calor',
  'temporal',
  'anegamiento',
  'niebla',
  'frío',
  'frio',
];

const INFRASTRUCTURE_KEYWORDS = [
  'corte',
  'tránsito',
  'transito',
  'semáforo',
  'semaforo',
  'bache',
  'luz',
  'energía',
  'energia',
  'agua',
  'cloaca',
  'puente',
  'calle',
  'avenida',
  'obra',
  'manifestación',
  'manifestacion',
  'piquete',
  'accidente',
  'choque',
];

const HIGH_SEVERITY_KEYWORDS = [
  'urgente',
  'grave',
  'emergencia',
  'peligro',
  'armado',
  'tiroteo',
  'inundado',
  'corte total',
  'evacuación',
  'evacuacion',
  'herido',
  'incendio',
];

function extractJsonObject(rawText: string): string {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return cleaned;
  }
  return cleaned.slice(firstBrace, lastBrace + 1);
}

export class HeuristicZoneAnalyzer implements AiAnalyzer {
  async analyzeZone(input: ZoneAnalysisInput): Promise<ZoneAnalysisResult> {
    let score = 12;

    if (input.weather) {
      if (input.weather.isAlert) {
        score += 32;
      }
      if (input.weather.precipitationMm >= 5) {
        score += 14;
      } else if (input.weather.precipitationMm > 0) {
        score += 6;
      }
      if (input.weather.windSpeedKmh >= 45) {
        score += 12;
      }
    }

    let securitySources = 0;
    let weatherSources = 0;
    let infraSources = 0;
    let securityWeight = 0;
    let weatherWeight = 0;
    let infraWeight = 0;

    for (const source of input.sources) {
      const weight = computeFreshnessWeight(
        source.publishedAt,
        isEphemeralHeadline(source.title),
      );
      if (source.category === 'security') {
        securitySources += 1;
        securityWeight += weight;
      } else if (source.category === 'weather') {
        weatherSources += 1;
        weatherWeight += weight;
      } else {
        infraSources += 1;
        infraWeight += weight;
      }
    }

    score += Math.min(securityWeight * 10, 30);
    score += Math.min(weatherWeight * 8, 20);
    score += Math.min(infraWeight * 6, 18);
    score += Math.min(input.existingEvents.length * 7, 21);

    const riskScore = Math.max(0, Math.min(100, Math.round(score)));
    const riskLevel = scoreToRiskLevel(riskScore);

    const securityCount =
      securitySources +
      input.existingEvents.filter((event) => event.type === 'security').length;
    const weatherCount =
      weatherSources +
      input.existingEvents.filter((event) => event.type === 'weather').length;
    const infraCount =
      infraSources +
      input.existingEvents.filter((event) => event.type === 'infrastructure').length;
    const totalSignals = securityCount + weatherCount + infraCount;

    const affectedLabels: string[] = [];
    if (infraCount > 0) affectedLabels.push('infraestructura');
    if (weatherCount > 0) affectedLabels.push('clima');
    if (securityCount > 0) affectedLabels.push('seguridad');

    const formatCategoryList = (items: string[]): string => {
      if (items.length === 0) return '';
      if (items.length === 1) return items[0];
      if (items.length === 2) return `${items[0]} y ${items[1]}`;
      return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
    };

    const signalsSentence =
      totalSignals > 0
        ? totalSignals === 1
          ? `Se registró 1 alerta reciente de ${formatCategoryList(affectedLabels)} en la zona.`
          : `Se registraron ${totalSignals} alertas recientes de ${formatCategoryList(affectedLabels)} en la zona.`
        : 'Sin incidentes recientes reportados.';

    const weatherSentence = input.weather
      ? `${input.weather.conditionLabel} (${Math.round(input.weather.temperatureC)} °C) y viento de ${Math.round(input.weather.windSpeedKmh)} km/h.`
      : '';

    const aiSummary = weatherSentence
      ? `${signalsSentence} ${weatherSentence}`
      : signalsSentence;

    const preventiveAdvice = this.buildPreventiveAdvice(riskLevel, input.weather, securitySources);

    const derivedEvents: RecentEvent[] = input.sources.slice(0, 4).map((source) => ({
      date: source.publishedAt ?? new Date().toISOString().slice(0, 10),
      type: source.category,
      description: sanitizePiiText(source.title),
      source: source.source,
      url: source.url,
    }));

    const combinedEvents = [...input.existingEvents, ...derivedEvents].slice(0, 6);

    return {
      riskLevel,
      riskScore,
      aiSummary,
      preventiveAdvice,
      recentEvents: combinedEvents,
    };
  }

  async analyzeReport(input: ReportAnalysisInput): Promise<BedrockAnalysisOutput> {
    const normalized = input.description.toLowerCase();
    const sanitized = sanitizePiiText(input.description);

    const hasSecurity = SECURITY_KEYWORDS.some((kw) => normalized.includes(kw));
    const hasWeather = WEATHER_KEYWORDS.some((kw) => normalized.includes(kw));
    const hasInfra = INFRASTRUCTURE_KEYWORDS.some((kw) => normalized.includes(kw));
    const hasHighSeverity = HIGH_SEVERITY_KEYWORDS.some((kw) => normalized.includes(kw));

    let category: BedrockAnalysisOutput['category'] = 'irrelevant';
    if (input.preferredCategory) {
      category = input.preferredCategory;
    } else if (hasSecurity) {
      category = 'security';
    } else if (hasWeather) {
      category = 'weather';
    } else if (hasInfra) {
      category = 'infrastructure';
    }

    const isRelevant = category !== 'irrelevant';
    const baseSeverity = !isRelevant ? 1 : category === 'security' ? 7 : category === 'weather' ? 6 : 5;
    const severity = Math.min(10, Math.max(1, baseSeverity + (hasHighSeverity && isRelevant ? 2 : 0)));

    const rawLocation =
      input.neighborhood && input.neighborhood !== input.city
        ? `${input.neighborhood}, ${input.city}`
        : input.city;
    const extractedLocation = sanitizePiiText(rawLocation);

    const preventiveAdvice = !isRelevant
      ? 'El mensaje no describe un evento de riesgo urbano o climático accionable.'
      : category === 'security'
        ? 'Evitá circular solo por el sector reportado, preferí avenidas iluminadas y avisá tu recorrido.'
        : category === 'weather'
          ? 'Tomá precauciones por el clima, evitá calles anegadas y revisá alertas oficiales.'
          : 'Buscá rutas alternativas y circulá con atención por posibles demoras o cortes.';

    return BedrockAnalysisOutputSchema.parse({
      isRelevant,
      category,
      severity,
      extractedLocation,
      anonymizedSummary: sanitized,
      preventiveAdvice,
    });
  }

  private buildPreventiveAdvice(
    riskLevel: RiskLevel,
    weather: WeatherSnapshot | undefined,
    securitySources: number,
  ): string {
    if (riskLevel === 'HIGH') {
      if (weather?.isAlert) {
        return 'Conviene postergar traslados no esenciales por alerta meteorológica activa y evitar calles anegables.';
      }
      return 'Conviene extremar precauciones, evitar traslados solo de noche y revisar rutas alternativas antes de salir.';
    }

    if (riskLevel === 'MODERATE') {
      if (securitySources > 0) {
        return 'Circular con atención y preferir avenidas iluminadas.';
      }
      return 'Circular con atención y revisar el clima o posibles desvíos antes de salir.';
    }

    return 'Sin alertas públicas recientes en la zona. Mantené precauciones habituales y revisá el clima si salís más tarde.';
  }
}

export interface BedrockZoneAnalyzerConfig {
  region: string;
  modelId: string;
  client?: BedrockRuntimeClient;
  fallback?: AiAnalyzer;
}

export class BedrockZoneAnalyzer implements AiAnalyzer {
  private readonly modelId: string;
  private readonly client: BedrockRuntimeClient;
  private readonly fallback: AiAnalyzer;

  constructor(config: BedrockZoneAnalyzerConfig) {
    this.modelId = config.modelId;
    this.client = config.client ?? new BedrockRuntimeClient({ region: config.region });
    this.fallback = config.fallback ?? new HeuristicZoneAnalyzer();
  }

  async analyzeZone(input: ZoneAnalysisInput): Promise<ZoneAnalysisResult> {
    const prompt = JSON.stringify({
      task: 'Analiza el riesgo situacional urbano y climático de la zona y devuelve JSON exacto.',
      guidelines: [
        'Prioriza señales de las últimas 72 horas (freshnessWeight: 1) para evaluar el riesgo activo inmediato.',
        'Trata los artículos de 4 a 30 días (freshnessWeight: 0.5 o 0.25) como contexto histórico reciente y nunca afirmes que una noticia antigua está ocurriendo en este momento.',
        'Cuando riskLevel sea LOW, nunca prometas riesgo cero ni seguridad absoluta: indica que no hay alertas públicas recientes manteniendo precaución habitual.',
        'Basate únicamente en los datos medidos de clima (temperatureC, precipitationMm, windSpeedKmh y conditionLabel). Nunca afirmes que cayó granizo ni inventes fenómenos no confirmados si conditionLabel solo indica posibilidad o tormenta eléctrica.',
      ],
      outputSchema: {
        riskLevel: 'LOW | MODERATE | HIGH',
        riskScore: 'number 0-100',
        aiSummary: 'string (español neutro, 2-3 oraciones, anonimizado)',
        preventiveAdvice: 'string (español neutro, 1-2 recomendaciones concretas)',
        recentEvents: [
          {
            date: 'YYYY-MM-DD',
            type: 'security | weather | infrastructure',
            description: 'string anonimizado',
            source: 'string',
          },
        ],
      },
      zoneData: {
        city: input.city,
        neighborhood: input.neighborhood,
        country: input.country,
        weather: input.weather ?? null,
        sources: input.sources.slice(0, 6).map((source) => ({
          ...source,
          title: sanitizePiiText(source.title),
          relativeAge: formatRelativeAgeEs(source.publishedAt),
          freshnessWeight: computeFreshnessWeight(
            source.publishedAt,
            isEphemeralHeadline(source.title),
          ),
        })),
        existingEvents: input.existingEvents.slice(0, 4).map((event) => ({
          ...event,
          description: sanitizePiiText(event.description),
        })),
      },
    });

    try {
      const text = await this.invokeConverse(prompt);
      const parsedJson: unknown = JSON.parse(extractJsonObject(text));
      const validated = BedrockZoneOutputSchema.parse(parsedJson);

      return {
        ...validated,
        aiSummary: sanitizePiiText(validated.aiSummary),
        preventiveAdvice: sanitizePiiText(validated.preventiveAdvice),
        recentEvents: validated.recentEvents.map((event) => ({
          ...event,
          description: sanitizePiiText(event.description),
        })),
      };
    } catch {
      return this.fallback.analyzeZone(input);
    }
  }

  async analyzeReport(input: ReportAnalysisInput): Promise<BedrockAnalysisOutput> {
    const prompt = JSON.stringify({
      task: 'Evalúa y anonimiza este reporte ciudadano cumpliendo estrictamente la Ley 25.326.',
      outputSchema: {
        isRelevant: 'boolean',
        category: 'security | weather | infrastructure | irrelevant',
        severity: 'number 1-10',
        extractedLocation: 'string (barrio y ciudad, sin altura exacta)',
        anonymizedSummary: 'string (español neutro, sin nombres, patentes, DNI ni direcciones exactas)',
        preventiveAdvice: 'string (español neutro, recomendación práctica)',
      },
      report: {
        city: input.city,
        neighborhood: input.neighborhood,
        preferredCategory: input.preferredCategory ?? null,
        description: sanitizePiiText(input.description),
      },
    });

    try {
      const text = await this.invokeConverse(prompt);
      const parsedJson: unknown = JSON.parse(extractJsonObject(text));
      const validated = BedrockAnalysisOutputSchema.parse(parsedJson);

      return {
        ...validated,
        extractedLocation: sanitizePiiText(validated.extractedLocation),
        anonymizedSummary: sanitizePiiText(validated.anonymizedSummary),
        preventiveAdvice: sanitizePiiText(validated.preventiveAdvice),
      };
    } catch {
      return this.fallback.analyzeReport(input);
    }
  }

  private async invokeConverse(userPrompt: string): Promise<string> {
    const command = new ConverseCommand({
      modelId: this.modelId,
      system: [{ text: LAW_25326_SYSTEM_PROMPT }],
      messages: [
        {
          role: 'user',
          content: [{ text: userPrompt }],
        },
      ],
      inferenceConfig: {
        temperature: 0.2,
        maxTokens: 700,
      },
    });

    const response = await this.client.send(command);
    const contentBlocks = response.output?.message?.content ?? [];
    const textBlock = contentBlocks.find(
      (block): block is { text: string } =>
        typeof block === 'object' && block !== null && typeof block.text === 'string',
    );

    if (!textBlock?.text) {
      throw new Error('Empty response from Amazon Bedrock');
    }

    return textBlock.text;
  }
}

let cachedAnalyzer: AiAnalyzer | null = null;

export function createAiAnalyzer(): AiAnalyzer {
  if (cachedAnalyzer) {
    return cachedAnalyzer;
  }

  const awsEnv = tryGetAwsEnv();
  if (!awsEnv) {
    cachedAnalyzer = new HeuristicZoneAnalyzer();
    return cachedAnalyzer;
  }

  cachedAnalyzer = new BedrockZoneAnalyzer({
    region: awsEnv.AWS_REGION,
    modelId: awsEnv.BEDROCK_MODEL_ID,
  });

  return cachedAnalyzer;
}

export function resetCachedAnalyzer(): void {
  cachedAnalyzer = null;
}
