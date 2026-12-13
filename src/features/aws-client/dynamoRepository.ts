import {
  CreateTableCommand,
  DescribeTableCommand,
  DynamoDBClient,
} from '@aws-sdk/client-dynamodb';
import {
  BatchGetCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
} from '@aws-sdk/lib-dynamodb';
import type {
  HexagonRepository,
  RiskReader,
  RiskWriter,
} from '@/features/risk-analysis/ports';
import {
  HexagonRiskRecordSchema,
  type HexagonRiskRecord,
} from '@/features/risk-analysis/types';
import { tryGetAwsEnv } from './env';

export type { HexagonRepository, RiskReader, RiskWriter };

export class InMemoryHexagonRepository implements HexagonRepository {
  private readonly store = new Map<string, HexagonRiskRecord>();

  async getByH3Index(h3Index: string): Promise<HexagonRiskRecord | null> {
    const found = this.store.get(h3Index);
    return found ? structuredClone(found) : null;
  }

  async getManyByH3Indices(
    h3Indices: string[],
  ): Promise<Map<string, HexagonRiskRecord>> {
    const result = new Map<string, HexagonRiskRecord>();
    for (const h3Index of new Set(h3Indices)) {
      const found = this.store.get(h3Index);
      if (found) {
        result.set(h3Index, structuredClone(found));
      }
    }
    return result;
  }

  async save(record: HexagonRiskRecord): Promise<void> {
    const validated = HexagonRiskRecordSchema.parse(record);
    this.store.set(validated.h3Index, structuredClone(validated));
  }
}

export interface DynamoHexagonRepositoryConfig {
  region: string;
  tableName: string;
  endpoint?: string;
  client?: DynamoDBClient;
  docClient?: DynamoDBDocumentClient;
}

function getErrorName(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'name' in error) {
    const name = (error as { name?: unknown }).name;
    if (typeof name === 'string') {
      return name;
    }
  }
  return '';
}

export class DynamoHexagonRepository implements HexagonRepository {
  private readonly tableName: string;
  private readonly endpoint?: string;
  private readonly client: DynamoDBClient;
  private readonly docClient: DynamoDBDocumentClient;
  private tableReady = false;

  constructor(config: DynamoHexagonRepositoryConfig) {
    this.tableName = config.tableName;
    this.endpoint = config.endpoint;
    this.client =
      config.client ??
      new DynamoDBClient({
        region: config.region,
        ...(config.endpoint ? { endpoint: config.endpoint } : {}),
      });
    this.docClient =
      config.docClient ??
      DynamoDBDocumentClient.from(this.client, {
        marshallOptions: { removeUndefinedValues: true },
      });
  }

  private async ensureLocalTable(): Promise<void> {
    if (!this.endpoint || this.tableReady) {
      return;
    }

    try {
      await this.client.send(
        new DescribeTableCommand({ TableName: this.tableName }),
      );
      this.tableReady = true;
    } catch (error) {
      if (getErrorName(error) !== 'ResourceNotFoundException') {
        throw error;
      }

      try {
        await this.client.send(
          new CreateTableCommand({
            TableName: this.tableName,
            KeySchema: [{ AttributeName: 'h3Index', KeyType: 'HASH' }],
            AttributeDefinitions: [
              { AttributeName: 'h3Index', AttributeType: 'S' },
            ],
            BillingMode: 'PAY_PER_REQUEST',
          }),
        );
      } catch (createError) {
        if (getErrorName(createError) !== 'ResourceInUseException') {
          throw createError;
        }
      }
      this.tableReady = true;
    }
  }

  async getByH3Index(h3Index: string): Promise<HexagonRiskRecord | null> {
    await this.ensureLocalTable();
    const response = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { h3Index },
      }),
    );

    if (!response.Item) {
      return null;
    }

    const parsed = HexagonRiskRecordSchema.safeParse(response.Item);
    return parsed.success ? parsed.data : null;
  }

  async getManyByH3Indices(
    h3Indices: string[],
  ): Promise<Map<string, HexagonRiskRecord>> {
    const result = new Map<string, HexagonRiskRecord>();
    const uniqueIds = Array.from(
      new Set(h3Indices.filter((id) => id.trim().length > 0)),
    );
    if (uniqueIds.length === 0) {
      return result;
    }

    await this.ensureLocalTable();

    for (let offset = 0; offset < uniqueIds.length; offset += 100) {
      const chunk = uniqueIds.slice(offset, offset + 100);
      const response = await this.docClient.send(
        new BatchGetCommand({
          RequestItems: {
            [this.tableName]: {
              Keys: chunk.map((h3Index) => ({ h3Index })),
            },
          },
        }),
      );

      const items = response.Responses?.[this.tableName] ?? [];
      for (const item of items) {
        const parsed = HexagonRiskRecordSchema.safeParse(item);
        if (parsed.success) {
          result.set(parsed.data.h3Index, parsed.data);
        }
      }
    }

    return result;
  }

  async save(record: HexagonRiskRecord): Promise<void> {
    await this.ensureLocalTable();
    const validated = HexagonRiskRecordSchema.parse(record);
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: validated,
      }),
    );
  }
}

let cachedRepository: HexagonRepository | null = null;

export function createHexagonRepository(): HexagonRepository {
  if (cachedRepository) {
    return cachedRepository;
  }

  const awsEnv = tryGetAwsEnv();
  if (!awsEnv) {
    cachedRepository = new InMemoryHexagonRepository();
    return cachedRepository;
  }

  cachedRepository = new DynamoHexagonRepository({
    region: awsEnv.AWS_REGION,
    tableName: awsEnv.DYNAMODB_TABLE_NAME,
    endpoint: awsEnv.DYNAMODB_ENDPOINT,
  });

  return cachedRepository;
}

export function resetCachedRepository(): void {
  cachedRepository = null;
}
