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
  // when no header is present (simulated identity — no real login flow).
  actorHeader: (process.env["ACTOR_HEADER"] ?? "x-user-id").toLowerCase(),
  defaultActorId: process.env["DEFAULT_ACTOR_ID"] ?? "user-operator",
} as const;

export type AppConfig = typeof config;
