---
name: Prisma + SQLite on Replit
description: Non-obvious constraints for running Prisma + SQLite in a pnpm monorepo artifact on Replit.
---

# Prisma + SQLite on Replit (pnpm monorepo artifact)

Lessons from making a Prisma 6 + SQLite backend run in an esbuild-bundled Express artifact.

## Install scripts are blocked by pnpm
Add `@prisma/client`, `@prisma/engines`, `prisma` to `onlyBuiltDependencies` in
`pnpm-workspace.yaml`, or the client/query engine never installs.
**Why:** pnpm blocks package postinstall scripts by default.

## file: URL resolves against the schema dir, not cwd
A relative `file:./dev.db` in `DATABASE_URL` (and in `datasources.db.url`) resolves
against the Prisma **schema directory** (where `schema.prisma` lives), regardless of
process cwd. So the same value works in dev (cwd = package) and in the bundled prod
build (cwd = repo root). No driver-adapter workaround needed.

## Guard against a stray non-file DATABASE_URL
Provisioning a Postgres module injects a `DATABASE_URL` that survives in already-booted
shells/workflows even after the module is removed, and it overrides `.env` (dotenv never
overrides an existing env var; Prisma reads process.env first).
**How to apply:** in config, ignore any `DATABASE_URL` that doesn't start with `file:`
and fall back to the SQLite default; pass the resolved URL explicitly via
`new PrismaClient({ datasources: { db: { url } } })` in both the app and the seed. For
Prisma CLI (`db push`), prefix the script with `DATABASE_URL="file:./dev.db"` so a stray
value can't hijack it. Removing a module from `.replit` requires the artifact/verify
tooling — direct `.replit` edits are blocked.

## esbuild must not bundle the client
`@prisma/client` is (already) in `build.mjs` externals. Therefore `prisma generate` must
run **before** esbuild — wire it into `build`, `typecheck`, and `db:setup`.

## Throwaway test DB: no --force-reset
For a fresh temp SQLite file, provision it with plain `prisma db push --skip-generate`
(create the file, push schema, run the seed via `tsx prisma/seed.ts` with `DATABASE_URL`
pointing at the temp file). Set `process.env.DATABASE_URL` BEFORE dynamically importing
any app module, since `src/config` reads it once at import time.
**Why:** `prisma db push --force-reset` (and other Prisma Migrate destructive ops) trip
Replit's dangerous-action guard and abort unless `PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION`
is set — which needs explicit user consent. A brand-new empty file never needs a reset.

## Seed on deploy
Autoscale build and run share a filesystem image, so point the artifact's
production build at a script that runs `db:setup` (generate + push + seed) so the deployed
instance ships a seeded `dev.db`. SQLite here is single-instance (MVP); multi-instance
shared persistence is a separate concern.
