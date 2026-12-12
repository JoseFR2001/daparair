import { z } from 'zod';

const optionalEndpointSchema = z.preprocess(
  (value) => {
    if (typeof value === 'string' && value.trim() === '') {
      return undefined;
    }
    return value;
  },
  z.string().trim().url('DYNAMODB_ENDPOINT must be a valid URL').optional(),
);

export const AwsEnvSchema = z.object({
  AWS_REGION: z.string().trim().min(1, 'AWS_REGION is required'),
  DYNAMODB_TABLE_NAME: z.string().trim().min(1, 'DYNAMODB_TABLE_NAME is required'),
  BEDROCK_MODEL_ID: z.string().trim().min(1, 'BEDROCK_MODEL_ID is required'),
  DYNAMODB_ENDPOINT: optionalEndpointSchema,
});

export type AwsEnv = z.infer<typeof AwsEnvSchema>;

export function parseAwsEnv(rawEnv: Record<string, string | undefined>): AwsEnv {
  const parsed = AwsEnvSchema.safeParse({
    AWS_REGION: rawEnv.AWS_REGION,
    DYNAMODB_TABLE_NAME: rawEnv.DYNAMODB_TABLE_NAME,
    BEDROCK_MODEL_ID: rawEnv.BEDROCK_MODEL_ID,
    DYNAMODB_ENDPOINT: rawEnv.DYNAMODB_ENDPOINT,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid AWS environment configuration: ${details}`);
  }

  return parsed.data;
}

export function getAwsEnv(): AwsEnv {
  return parseAwsEnv(process.env);
}

export function tryGetAwsEnv(
  rawEnv: Record<string, string | undefined> = process.env,
): AwsEnv | null {
  const parsed = AwsEnvSchema.safeParse({
    AWS_REGION: rawEnv.AWS_REGION,
    DYNAMODB_TABLE_NAME: rawEnv.DYNAMODB_TABLE_NAME,
    BEDROCK_MODEL_ID: rawEnv.BEDROCK_MODEL_ID,
    DYNAMODB_ENDPOINT: rawEnv.DYNAMODB_ENDPOINT,
  });

  return parsed.success ? parsed.data : null;
}
