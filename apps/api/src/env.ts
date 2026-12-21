/** Validated, env-aware server configuration. */
export interface ApiEnv {
  host: string;
  port: number;
  logLevel: string;
  apiKeySalt: string;
  /** Guards POST /v1/keys. Absent means issuance is disabled. */
  adminToken: string | null;
  /** Seeds documented local-dev keys (dev only, never in production). */
  seedDevKeys: boolean;
  /** Redis counters for rate limits. Absent means in-memory counters. */
  redisUrl: string | null;
  /** File path for persistent API key storage. Absent means in-memory only. */
  keyStorePath: string | null;
  /** Allowed CORS origins from CORS_ORIGINS. Null means reflect every origin (unchanged default). */
  corsOrigins: string[] | null;
  /** Trust the X-Forwarded-For header (Fastify trustProxy). Only enable behind a proxy you control. */
  trustProxy?: boolean;
}

function numberOr(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') {
    return fallback;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Invalid ${name}: expected a number, got "${raw}".`);
  }
  return parsed;
}

function boolOr(name: string, fallback: boolean): boolean {
  const raw = process.env[name];
  if (raw === undefined || raw === '') {
    return fallback;
  }
  if (raw === 'true') {
    return true;
  }
  if (raw === 'false') {
    return false;
  }
  throw new Error(`Invalid ${name}: expected "true" or "false", got "${raw}".`);
}

export function loadEnv(): ApiEnv {
  return {
    host: process.env['API_HOST'] ?? '0.0.0.0',
    port: numberOr('API_PORT', 4000),
    logLevel: process.env['LOG_LEVEL'] ?? 'info',
    apiKeySalt: process.env['API_KEY_SALT'] ?? 'dev-salt-change-in-production',
    adminToken: process.env['ADMIN_TOKEN'] ?? null,
    seedDevKeys: process.env['SEED_DEV_KEYS'] === 'true',
    redisUrl: process.env['REDIS_URL'] ?? null,
    keyStorePath: process.env['KEY_STORE_PATH'] ?? null,
    corsOrigins: parseOrigins(process.env['CORS_ORIGINS']),
    trustProxy: boolOr('TRUST_PROXY', false),
  };
}

/** Splits a comma separated origin list. Unset or blank means no allowlist (#60). */
function parseOrigins(raw: string | undefined): string[] | null {
  const origins = (raw ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== '');
  return origins.length > 0 ? origins : null;
}
