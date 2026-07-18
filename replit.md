# AgentGuard — Control Plane for Enterprise AI Agents

Backend-only governance layer that runs every AI-agent action through a Policy Engine
(`ALLOWED` / `BLOCKED` / `APPROVAL_REQUIRED`), records auditable telemetry, enforces
RBAC, and exposes a governance dashboard over REST. Agent execution is **simulated**
— no external AI provider is called. A minimal pt-BR React dashboard renders the data.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (dev = db:setup + build + start)
- `pnpm --filter @workspace/api-server run db:setup` — generate Prisma client, create + seed the SQLite DB
- `pnpm --filter @workspace/api-server run db:seed` — re-seed (idempotent)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate Zod schemas + React Query hooks from the OpenAPI spec
- Env: see `artifacts/api-server/.env.example` (`DATABASE_URL="file:./dev.db"`, `EXECUTION_COST_LIMIT`, `ACTOR_HEADER`, …)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (clean/layered architecture)
- DB: SQLite via Prisma ORM (single-file `artifacts/api-server/prisma/dev.db`)
- Validation: Zod schemas generated from the OpenAPI contract (`@workspace/api-zod`)
- Security: Helmet, CORS, rate limiting, body sanitization, pino request logging
- API codegen: Orval (from `lib/api-spec/openapi.yaml`)
- Build: esbuild (single ESM bundle; `@prisma/client` externalized)

## Where things live

- API contract (source of truth): `lib/api-spec/openapi.yaml` → codegen → `@workspace/api-zod`, `@workspace/api-client-react`
- Data model: `artifacts/api-server/prisma/schema.prisma`; seed: `artifacts/api-server/prisma/seed.ts`
- Backend layers: `artifacts/api-server/src/{config,constants,enums,types,repositories,policies,executors,services,middleware,controllers,routes}`
- Policy Engine: `artifacts/api-server/src/policies/policy-engine.ts` (+ one file per policy)
- RBAC matrix: `artifacts/api-server/src/config/permissions.ts`
- Dashboard pages: `artifacts/agents-dashboard/src/pages/{Dashboard,Agents,AgentDetail,Runs}.tsx`
- API README + Postman: `artifacts/api-server/README.md`, `artifacts/api-server/AgentGuard.postman_collection.json`

## Architecture decisions

- **SQLite-only via Prisma.** `config.databaseUrl` ignores any non-`file:` `DATABASE_URL`, so a stray Postgres URL never hijacks the datasource. The Prisma client and seed pass the URL explicitly via `datasources`.
- **Contract-first.** The generated Zod schemas are the request/response validators in the backend — one source of truth for the API surface.
- **Pluggable policies.** Each policy implements `IPolicy` and registers with the engine; the first triggered policy short-circuits, and the engine fails closed (`BLOCKED`) on errors. Adding a policy never edits existing ones.
- **Simulated provider + identity.** Execution runs behind `IAgentExecutionProvider` (mock). RBAC actor is resolved from the `x-user-id` header mapped to seeded users (no login flow); fails closed on unknown id / missing permission.
- **Enums as strings + JSON arrays** in SQLite; the agent repository (de)serializes array columns.

## Product

Enterprises register agents in an inventory, then run actions via `POST /api/executions`.
The Policy Engine allows/blocks/requires-approval each action, telemetry and audit events
are recorded, and a governance/FinOps dashboard aggregates totals, decisions, risk
distribution, recent activity, and cost per agent/department.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `prisma generate` (done automatically by `build`, `typecheck`, `db:setup`) before building or typechecking.
- `@prisma/client` is externalized in `build.mjs`, so the generated client must exist before esbuild runs.
- Production deploy uses `build:prod` (runs `db:setup`) so the deployed instance ships a seeded DB. SQLite is single-instance (hackathon MVP) — multi-instance persistence is out of scope.
- Health probe is `GET /api/healthz` (public, no RBAC) — preserve it.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
