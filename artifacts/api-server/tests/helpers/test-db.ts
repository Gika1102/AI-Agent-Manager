import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Provisions a throwaway SQLite database for tests: a fresh temp file that gets
 * the Prisma schema pushed and the standard seed applied, then is torn down.
 *
 * DATABASE_URL is set on process.env BEFORE any app module (which reads it once,
 * at import time, via src/config) is imported. Callers must therefore create the
 * DB before dynamically importing the app / repositories.
 */

const packageRoot = fileURLToPath(new URL("../../", import.meta.url));

export interface TestDatabase {
  url: string;
  dir: string;
  cleanup(): void;
}

export function createTestDatabase(): TestDatabase {
  const dir = mkdtempSync(join(tmpdir(), "agentguard-test-"));
  const dbPath = join(dir, "test.db");
  const url = `file:${dbPath}`;

  const env = { ...process.env, DATABASE_URL: url };

  // Create the schema in the throwaway file.
  execFileSync(
    "pnpm",
    ["exec", "prisma", "db", "push", "--skip-generate"],
    { cwd: packageRoot, env, stdio: "pipe" },
  );

  // Seed the canonical agents, policies and RBAC users.
  execFileSync("pnpm", ["exec", "tsx", "prisma/seed.ts"], {
    cwd: packageRoot,
    env,
    stdio: "pipe",
  });

  // Expose the URL so app modules imported afterwards resolve to this DB.
  process.env["DATABASE_URL"] = url;

  return {
    url,
    dir,
    cleanup() {
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
