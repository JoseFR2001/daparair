import { describe, expect, it, vi } from 'vitest';
import type { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { BatchGetCommand, type DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import type { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import {
  BedrockZoneAnalyzer,
  HeuristicZoneAnalyzer,
  sanitizePiiText,
} from './bedrockAnalyzer';
import {
  DynamoHexagonRepository,
  InMemoryHexagonRepository,
} from './dynamoRepository';
import { parseAwsEnv, tryGetAwsEnv } from './env';
import type { HexagonRiskRecord } from '@/features/risk-analysis/types';

const SAMPLE_RECORD: HexagonRiskRecord = {
  h3Index: '88a8100c39fffff',
  lat: -26.1849,
  lng: -58.1731,
  city: 'Formosa',
  neighborhood: 'Centro',
  country: 'Argentina',
  riskLevel: 'MODERATE',
  riskScore: 45,
  aiSummary: 'Evaluación moderada en zona céntrica.',
  preventiveAdvice: 'Circular por vías iluminadas.',
  categories: {
    security: 1,
    weather: 1,
    infrastructure: 0,
  },
  recentEvents: [],
  sources: [],
  updatedAt: new Date().toISOString(),
};

describe('AWS environment validation (env.ts)', () => {
  it('parses valid required AWS environment variables without endpoint', () => {
    const parsed = parseAwsEnv({
      AWS_REGION: 'us-east-2',
      DYNAMODB_TABLE_NAME: 'HexagonRiskIndex',
      BEDROCK_MODEL_ID: 'amazon.nova-lite-v1:0',
    });

    expect(parsed).toEqual({
      AWS_REGION: 'us-east-2',
      DYNAMODB_TABLE_NAME: 'HexagonRiskIndex',
      BEDROCK_MODEL_ID: 'amazon.nova-lite-v1:0',
      DYNAMODB_ENDPOINT: undefined,
    });
  });

  it('parses optional DYNAMODB_ENDPOINT when provided as a valid URL', () => {
    const parsed = parseAwsEnv({
      AWS_REGION: 'us-east-2',
      DYNAMODB_TABLE_NAME: 'HexagonRiskIndex',
      BEDROCK_MODEL_ID: 'amazon.nova-lite-v1:0',
      DYNAMODB_ENDPOINT: 'http://localhost:8000',
    });

    expect(parsed.DYNAMODB_ENDPOINT).toBe('http://localhost:8000');
  });

  it('treats empty DYNAMODB_ENDPOINT string as undefined', () => {
    const parsed = parseAwsEnv({
      AWS_REGION: 'us-east-2',
      DYNAMODB_TABLE_NAME: 'HexagonRiskIndex',
      BEDROCK_MODEL_ID: 'amazon.nova-lite-v1:0',
      DYNAMODB_ENDPOINT: '   ',
    });

    expect(parsed.DYNAMODB_ENDPOINT).toBeUndefined();
  });

  it('throws descriptive error when required variables are missing', () => {
    expect(() =>
      parseAwsEnv({
        AWS_REGION: '',
        DYNAMODB_TABLE_NAME: undefined,
        BEDROCK_MODEL_ID: undefined,
      }),
    ).toThrow(/Invalid AWS environment configuration/);
  });

  it('throws when DYNAMODB_ENDPOINT is not a valid URL', () => {
    expect(() =>
      parseAwsEnv({
        AWS_REGION: 'us-east-2',
        DYNAMODB_TABLE_NAME: 'HexagonRiskIndex',
        BEDROCK_MODEL_ID: 'amazon.nova-lite-v1:0',
        DYNAMODB_ENDPOINT: 'not-a-url',
      }),
    ).toThrow(/DYNAMODB_ENDPOINT/);
  });

  it('returns null from tryGetAwsEnv when env is incomplete', () => {
    expect(tryGetAwsEnv({})).toBeNull();
  });
});

describe('Hexagon repositories (dynamoRepository.ts)', () => {
  it('saves and retrieves records in InMemoryHexagonRepository', async () => {
    const repo = new InMemoryHexagonRepository();

    expect(await repo.getByH3Index(SAMPLE_RECORD.h3Index)).toBeNull();
    await repo.save(SAMPLE_RECORD);

    const loaded = await repo.getByH3Index(SAMPLE_RECORD.h3Index);
    expect(loaded).toEqual(SAMPLE_RECORD);
  });

  it('auto-creates table on local DynamoDB endpoint when ResourceNotFoundException occurs', async () => {
    const mockSend = vi
      .fn()
      .mockRejectedValueOnce({ name: 'ResourceNotFoundException' })
      .mockResolvedValueOnce({});

    const mockDocSend = vi.fn().mockResolvedValueOnce({ Item: SAMPLE_RECORD });

    const repo = new DynamoHexagonRepository({
      region: 'us-east-2',
      tableName: 'HexagonRiskIndex',
      endpoint: 'http://localhost:8000',
      client: { send: mockSend } as unknown as DynamoDBClient,
      docClient: { send: mockDocSend } as unknown as DynamoDBDocumentClient,
    });

    const result = await repo.getByH3Index(SAMPLE_RECORD.h3Index);

    expect(result).toEqual(SAMPLE_RECORD);
    expect(mockSend).toHaveBeenCalledTimes(2);
    expect(mockDocSend).toHaveBeenCalledTimes(1);
  });

  it('fetches multiple records with InMemoryHexagonRepository.getManyByH3Indices', async () => {
    const repo = new InMemoryHexagonRepository();
    const secondRecord: HexagonRiskRecord = {
      ...SAMPLE_RECORD,
      h3Index: '88a8100c3bfffff',
      neighborhood: 'San Martín',
    };

    await repo.save(SAMPLE_RECORD);
    await repo.save(secondRecord);

    const found = await repo.getManyByH3Indices([
      SAMPLE_RECORD.h3Index,
      secondRecord.h3Index,
      SAMPLE_RECORD.h3Index,
      '88a8100c3dfffff',
    ]);

    expect(found.size).toBe(2);
    expect(found.get(SAMPLE_RECORD.h3Index)?.neighborhood).toBe('Centro');
    expect(found.get(secondRecord.h3Index)?.neighborhood).toBe('San Martín');
    expect((await repo.getManyByH3Indices([])).size).toBe(0);
  });

  it('batches neighbor lookups with DynamoDB BatchGetCommand and deduplicates keys', async () => {
    const secondRecord: HexagonRiskRecord = {
      ...SAMPLE_RECORD,
      h3Index: '88a8100c3bfffff',
      neighborhood: 'San Martín',
    };

    const mockDocSend = vi.fn().mockResolvedValueOnce({
      Responses: {
        HexagonRiskIndex: [
          SAMPLE_RECORD,
          secondRecord,
          { invalid: 'record-ignored-by-zod' },
        ],
      },
    });

    const repo = new DynamoHexagonRepository({
      region: 'us-east-2',
      tableName: 'HexagonRiskIndex',
      client: { send: vi.fn() } as unknown as DynamoDBClient,
      docClient: { send: mockDocSend } as unknown as DynamoDBDocumentClient,
    });

    expect((await repo.getManyByH3Indices([])).size).toBe(0);
    expect(mockDocSend).not.toHaveBeenCalled();

    const found = await repo.getManyByH3Indices([
      SAMPLE_RECORD.h3Index,
      secondRecord.h3Index,
      SAMPLE_RECORD.h3Index,
    ]);

    expect(mockDocSend).toHaveBeenCalledTimes(1);
    const sentCommand = mockDocSend.mock.calls[0]?.[0];
    expect(sentCommand).toBeInstanceOf(BatchGetCommand);
    expect(
      (sentCommand as BatchGetCommand).input.RequestItems?.HexagonRiskIndex?.Keys,
    ).toEqual([
      { h3Index: SAMPLE_RECORD.h3Index },
      { h3Index: secondRecord.h3Index },
    ]);
    expect(found.size).toBe(2);
    expect(found.get(SAMPLE_RECORD.h3Index)).toEqual(SAMPLE_RECORD);
    expect(found.get(secondRecord.h3Index)).toEqual(secondRecord);
  });
});

describe('AI analyzers and Law 25.326 sanitization (bedrockAnalyzer.ts)', () => {
  it('sanitizes DNI, license plates, emails, and exact street numbers including N°1234', () => {
    const raw =
      'Auto patente AB123CD chocó al 1450 frente a Rivadavia N°1234, testigo DNI 35.123.456 escribió a juan@example.com';
    const sanitized = sanitizePiiText(raw);

    expect(sanitized).not.toContain('AB123CD');
    expect(sanitized).not.toContain('35.123.456');
    expect(sanitized).not.toContain('1450');
    expect(sanitized).not.toContain('1234');
    expect(sanitized).not.toContain('N°1234');
    expect(sanitized).not.toContain('juan@example.com');
  });

  it('sanitizes hyphenated license plates and unprefixed street heights', () => {
    const raw =
      'Moto patente AB-123-CD y auto ABC-456 en Av. Corrientes 1234 esquina Calle San Martín 450';
    const sanitized = sanitizePiiText(raw);

    expect(sanitized).not.toContain('AB-123-CD');
    expect(sanitized).not.toContain('ABC-456');
    expect(sanitized).not.toContain('1234');
    expect(sanitized).not.toContain('450');
    expect(sanitized).toContain('[vehículo]');
    expect(sanitized).toContain('Av. Corrientes (zona)');
    expect(sanitized).toContain('Calle San Martín (zona)');
  });

  it('sanitizes extractedLocation in HeuristicZoneAnalyzer.analyzeReport', async () => {
    const analyzer = new HeuristicZoneAnalyzer();
    const report = await analyzer.analyzeReport({
      lat: -34.6037,
      lng: -58.3816,
      city: 'Buenos Aires',
      neighborhood: 'Av. Corrientes 1234',
      description: 'Corte total por accidente frente a Av. Corrientes 1234, patente AB-123-CD.',
    });

    expect(report.extractedLocation).not.toContain('1234');
    expect(report.extractedLocation).toContain('Av. Corrientes (zona)');
    expect(report.anonymizedSummary).not.toContain('AB-123-CD');
    expect(report.anonymizedSummary).not.toContain('1234');
  });

  it('sanitizes PII before sending prompts to Bedrock and sanitizes extractedLocation', async () => {
    const mockSend = vi.fn().mockResolvedValue({
      output: {
        message: {
          content: [
            {
              text: JSON.stringify({
                isRelevant: true,
                category: 'security',
                severity: 7,
                extractedLocation: 'Av. Rivadavia N°1234, Centro',
                anonymizedSummary: 'Incidente reportado en la zona céntrica.',
                preventiveAdvice: 'Circular por vías iluminadas.',
              }),
            },
          ],
        },
      },
    });

    const analyzer = new BedrockZoneAnalyzer({
      region: 'us-east-2',
      modelId: 'amazon.nova-lite-v1:0',
      client: { send: mockSend } as unknown as BedrockRuntimeClient,
    });

    const report = await analyzer.analyzeReport({
      lat: -26.1849,
      lng: -58.1731,
      city: 'Formosa',
      neighborhood: 'Centro',
      description: 'Robo frente a Rivadavia N°1234, patente AB123CD, DNI 35.123.456.',
    });

    const sentCommand = mockSend.mock.calls[0]?.[0] as {
      input?: { messages?: Array<{ content?: Array<{ text?: string }> }> };
    };
    const sentPrompt = sentCommand.input?.messages?.[0]?.content?.[0]?.text ?? '';

    expect(sentPrompt).not.toContain('N°1234');
    expect(sentPrompt).not.toContain('AB123CD');
    expect(sentPrompt).not.toContain('35.123.456');
    expect(report.extractedLocation).not.toContain('N°1234');
    expect(report.extractedLocation).not.toContain('1234');
  });

  it('computes high risk in HeuristicZoneAnalyzer when weather alert and security sources exist', async () => {
    const analyzer = new HeuristicZoneAnalyzer();
    const result = await analyzer.analyzeZone({
      lat: -26.1849,
      lng: -58.1731,
      city: 'Formosa',
      neighborhood: 'Centro',
      country: 'Argentina',
      weather: {
        temperatureC: 29,
        precipitationMm: 18,
        windSpeedKmh: 55,
        weatherCode: 95,
        conditionLabel: 'Tormenta eléctrica',
        isAlert: true,
      },
      sources: [
        {
          title: 'Alerta por tormenta fuerte y anegamientos',
          url: 'https://example.com/news/1',
          source: 'Diario Local',
          category: 'weather',
        },
        {
          title: 'Reportan robo en zona comercial',
          url: 'https://example.com/news/2',
          source: 'Diario Local',
          category: 'security',
        },
      ],
      existingEvents: [],
    });

    expect(result.riskLevel).toBe('HIGH');
    expect(result.riskScore).toBeGreaterThanOrEqual(65);
    expect(result.aiSummary).toContain('Se registraron 2 alertas recientes');
    expect(result.aiSummary).toContain('Tormenta eléctrica');
    expect(result.aiSummary).not.toContain('Evaluación para');
  });

  it('falls back to HeuristicZoneAnalyzer when Bedrock client fails', async () => {
    const failingClient = {
      send: vi.fn().mockRejectedValue(new Error('CredentialsProviderError')),
    } as unknown as BedrockRuntimeClient;

    const analyzer = new BedrockZoneAnalyzer({
      region: 'us-east-2',
      modelId: 'amazon.nova-lite-v1:0',
      client: failingClient,
    });

    const report = await analyzer.analyzeReport({
      lat: -26.1849,
      lng: -58.1731,
      city: 'Formosa',
      neighborhood: 'Centro',
      description: 'Inundación grave en la avenida principal tras tormenta.',
    });

    expect(report.isRelevant).toBe(true);
    expect(report.category).toBe('weather');
    expect(report.severity).toBeGreaterThanOrEqual(6);
  });

  it('weights older news sources lower in HeuristicZoneAnalyzer so calm zones stay LOW', async () => {
    const analyzer = new HeuristicZoneAnalyzer();
    const twentyDaysAgo = new Date(Date.now() - 20 * 86_400_000).toISOString();
    const oneDayAgo = new Date(Date.now() - 1 * 86_400_000).toISOString();

    const oldNewsResult = await analyzer.analyzeZone({
      lat: -26.1849,
      lng: -58.1731,
      city: 'Formosa',
      neighborhood: 'Centro',
      country: 'Argentina',
      sources: [
        {
          title: 'Robo en comercio hace semanas',
          url: 'https://example.com/old/1',
          source: 'Diario Local',
          publishedAt: twentyDaysAgo,
          category: 'security',
        },
        {
          title: 'Asalto reportado anteriormente',
          url: 'https://example.com/old/2',
          source: 'Diario Local',
          publishedAt: twentyDaysAgo,
          category: 'security',
        },
        {
          title: 'Choque en avenida',
          url: 'https://example.com/old/3',
          source: 'Diario Local',
          publishedAt: twentyDaysAgo,
          category: 'infrastructure',
        },
      ],
      existingEvents: [],
    });

    const freshNewsResult = await analyzer.analyzeZone({
      lat: -26.1849,
      lng: -58.1731,
      city: 'Formosa',
      neighborhood: 'Centro',
      country: 'Argentina',
      sources: [
        {
          title: 'Robo en comercio hoy',
          url: 'https://example.com/fresh/1',
          source: 'Diario Local',
          publishedAt: oneDayAgo,
          category: 'security',
        },
        {
          title: 'Asalto reportado hoy',
          url: 'https://example.com/fresh/2',
          source: 'Diario Local',
          publishedAt: oneDayAgo,
          category: 'security',
        },
        {
          title: 'Choque en avenida hoy',
          url: 'https://example.com/fresh/3',
          source: 'Diario Local',
          publishedAt: oneDayAgo,
          category: 'infrastructure',
        },
      ],
      existingEvents: [],
    });

    expect(oldNewsResult.riskLevel).toBe('LOW');
    expect(oldNewsResult.riskScore).toBeLessThan(freshNewsResult.riskScore);
    expect(freshNewsResult.riskLevel).toBe('MODERATE');
  });

  it('annotates sources with relativeAge, freshnessWeight, and temporal rules in BedrockZoneAnalyzer prompt', async () => {
    const mockSend = vi.fn().mockResolvedValue({
      output: {
        message: {
          content: [
            {
              text: JSON.stringify({
                riskLevel: 'LOW',
                riskScore: 18,
                aiSummary: 'Sin alertas públicas recientes en la zona.',
                preventiveAdvice: 'Mantener precauciones habituales.',
                recentEvents: [],
              }),
            },
          ],
        },
      },
    });

    const analyzer = new BedrockZoneAnalyzer({
      region: 'us-east-2',
      modelId: 'amazon.nova-lite-v1:0',
      client: { send: mockSend } as unknown as BedrockRuntimeClient,
    });

    const recentDate = new Date(Date.now() - 2 * 3_600_000).toISOString();
    await analyzer.analyzeZone({
      lat: -26.1849,
      lng: -58.1731,
      city: 'Formosa',
      neighborhood: 'Centro',
      country: 'Argentina',
      sources: [
        {
          title: 'Robo en zona céntrica',
          url: 'https://example.com/news/1',
          source: 'Diario Local',
          publishedAt: recentDate,
          category: 'security',
        },
      ],
      existingEvents: [],
    });

    const sentCommand = mockSend.mock.calls[0]?.[0] as {
      input?: { messages?: Array<{ content?: Array<{ text?: string }> }> };
    };
    const sentPromptText =
      sentCommand.input?.messages?.[0]?.content?.[0]?.text ?? '{}';
    const parsedPrompt = JSON.parse(sentPromptText) as {
      guidelines?: string[];
      zoneData?: {
        sources?: Array<{ relativeAge?: string; freshnessWeight?: number }>;
      };
    };

    expect(parsedPrompt.guidelines?.join(' ')).toContain('72 horas');
    expect(parsedPrompt.guidelines?.join(' ')).toContain('riesgo cero');
    expect(parsedPrompt.zoneData?.sources?.[0]?.freshnessWeight).toBe(1);
    expect(parsedPrompt.zoneData?.sources?.[0]?.relativeAge).toBeTruthy();
  });
});
