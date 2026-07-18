import dotenv from "dotenv";

// Load .env for local/dev. In production the values are provided by the
// artifact run environment; dotenv never overrides already-set env vars.
dotenv.config();

function num(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function list(value: string | undefined, fallback: string[]): string[] {
  if (!value) return fallback;
  return value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

/**
 * Central configuration. Everything the app reads from the environment funnels
 * through here so the rest of the codebase never touches process.env directly.
 */
export const config = {
  nodeEnv: process.env["NODE_ENV"] ?? "development",
  isProduction: process.env["NODE_ENV"] === "production",

  port: num(process.env["PORT"], 8080),

  // file:-style SQLite URL. Relative paths resolve against the Prisma schema
  // directory (artifacts/api-server/prisma), so this works from any cwd.
  // Any non-file: value (e.g. a stray Postgres URL from a previously-provisioned
  // module) is ignored in favor of the SQLite default — this backend is
  // SQLite-only.
  databaseUrl: (() => {
    const raw = process.env["DATABASE_URL"];
    return raw && raw.startsWith("file:") ? raw : "file:./dev.db";
  })(),

  logLevel: process.env["LOG_LEVEL"] ?? "info",

  // Governance: configurable per-execution cost threshold used by the cost policy.
  executionCostLimit: num(process.env["EXECUTION_COST_LIMIT"], 1),

  // Security layer.
  corsOrigins: list(process.env["CORS_ORIGINS"], ["*"]),
  rateLimitWindowMs: num(process.env["RATE_LIMIT_WINDOW_MS"], 60_000),
  rateLimitMax: num(process.env["RATE_LIMIT_MAX"], 100),

  // RBAC: the header carrying the acting user id, and the fallback identity used
  // when no header is present (simulated identity — no real login flow). Used
  // only by the legacy governance routes; the auth/user routes use JWT.
  actorHeader: (process.env["ACTOR_HEADER"] ?? "x-user-id").toLowerCase(),
  defaultActorId: process.env["DEFAULT_ACTOR_ID"] ?? "user-operator",

  // --- Authentication (JWT + refresh tokens) ---
  // JWT signing secret. Required in production (fail closed); a clearly-insecure
  // fallback is used in development with a loud warning.
  jwtSecret: (() => {
    const raw = process.env["JWT_SECRET"];
    if (raw && raw.length > 0) return raw;
    if (process.env["NODE_ENV"] === "production") {
      throw new Error(
        "JWT_SECRET must be set in production. Refusing to start with an insecure fallback secret.",
      );
    }
    // eslint-disable-next-line no-console
    console.warn(
      "[config] JWT_SECRET is not set — using an insecure development fallback. Set JWT_SECRET before deploying.",
    );
    return "dev-insecure-jwt-secret-do-not-use-in-production";
  })(),
  // Access token TTL as a jsonwebtoken expiresIn string (e.g. "15m", "1h").
  accessTokenTtl: process.env["JWT_ACCESS_TTL"] ?? "15m",
  // Refresh token lifetime in days.
  refreshTokenTtlDays: num(process.env["REFRESH_TOKEN_TTL_DAYS"], 7),
  // bcrypt cost factor (work rounds) for password hashing.
  bcryptRounds: num(process.env["BCRYPT_ROUNDS"], 10),
  // Stricter rate limit applied to the login endpoint (per IP).
  loginRateLimitWindowMs: num(process.env["LOGIN_RATE_LIMIT_WINDOW_MS"], 900_000),
  loginRateLimitMax: num(process.env["LOGIN_RATE_LIMIT_MAX"], 10),
} as const;

export type AppConfig = typeof config;
