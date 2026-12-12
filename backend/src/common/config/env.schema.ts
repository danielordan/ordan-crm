import { z } from 'zod';

const optionalString = z.string().trim().min(1).optional();

// Environment variables from ARCHITECTURE section 19.
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  BACKEND_API_KEY: z.string().min(16, 'must be at least 16 characters'),
  PORT: z.coerce.number().int().positive().optional(),
  API_PORT: z.coerce.number().int().positive().default(4000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  MAX_UPLOAD_BYTES: z.coerce.number().int().positive().default(4194304),
  OPENAI_TIMEOUT_MS: z.coerce.number().int().positive().default(60000),
  DATABASE_URL: z.string().trim().min(1, 'is required'),
  // Supabase project ID of the Development database (ARCHITECTURE ADR-20); required by seed and tests
  DATABASE_DEV_PROJECT_REF: optionalString,
  // Postgres schema for all tables; tests use a temporary one
  DATABASE_SCHEMA: z
    .string()
    .regex(/^[a-z_][a-z0-9_]{0,62}$/, 'must be a lowercase Postgres identifier')
    .default('public'),
  OPENAI_API_KEY: z.string().trim().min(1, 'is required'),
  OPENAI_MODEL: z.string().trim().min(1).default('gpt-5.4-mini'),
  OPENAI_EXTRACTION_PROMPT_VERSION: z.string().trim().min(1).default('v7'),
  // n8n automations (Milestone 15). Not set = nothing is sent to n8n.
  N8N_WEBHOOK_BASE_URL: z.url().optional(),
  // Shared with n8n in both directions; separate from BACKEND_API_KEY
  N8N_SHARED_SECRET: z.string().trim().min(32, 'must be at least 32 characters').optional(),
  N8N_TIMEOUT_MS: z.coerce.number().int().positive().default(3000),
});

export type Env = z.infer<typeof envSchema>;

// Rules that involve more than one variable
const checkedEnvSchema = envSchema.refine(
  (env) => !env.N8N_WEBHOOK_BASE_URL || env.N8N_SHARED_SECRET,
  { message: 'is required when N8N_WEBHOOK_BASE_URL is set', path: ['N8N_SHARED_SECRET'] },
);

export function validateEnv(raw: Record<string, unknown>): Env {
  // Treat empty values from .env (e.g. "OPENAI_API_KEY=") as not set
  const cleaned = Object.fromEntries(Object.entries(raw).filter(([, value]) => value !== ''));
  const result = checkedEnvSchema.safeParse(cleaned);
  if (!result.success) {
    // Report variable names only, never their values
    const problems = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${problems}`);
  }
  return result.data;
}
