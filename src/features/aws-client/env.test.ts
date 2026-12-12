import { describe, expect, it, vi } from 'vitest';
import type { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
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
});
