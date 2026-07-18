# AgentGuard — Control Plane for Enterprise AI Agents

AgentGuard is a governance backend that runs every AI-agent action through a
**Policy Engine** that decides `ALLOWED`, `BLOCKED`, or `APPROVAL_REQUIRED`,
records auditable telemetry, enforces **RBAC**, and exposes everything over a
clean REST API. Agent execution is **simulated** — no external AI provider is
called.

## Stack

- **Runtime:** Node.js + Express 5, TypeScript
- **Data:** Prisma ORM + SQLite (single-file `prisma/dev.db`)
- **Validation:** Zod schemas generated from the OpenAPI contract (`@workspace/api-zod`)
- **Security:** Helmet, CORS, rate limiting, body sanitization, structured logging (pino)
- **Build:** esbuild (single ESM bundle; `@prisma/client` externalized)

## Setup

```bash
# From the repo root
pnpm install

# Generate the Prisma client, create the SQLite DB, and seed it
pnpm --filter @workspace/api-server run db:setup

# Run the API server (dev = db:setup + build + start)
pnpm --filter @workspace/api-server run dev
```

Copy `.env.example` to `.env` and adjust as needed. Key variables:

| Variable              | Default            | Purpose                                             |
| --------------------- | ------------------ | --------------------------------------------------- |
| `DATABASE_URL`        | `file:./dev.db`    | SQLite datasource (non-`file:` values are ignored). |
| `EXECUTION_COST_LIMIT`| `1`                | Cost threshold (USD) → `APPROVAL_REQUIRED`.         |
| `ACTOR_HEADER`        | `x-user-id`        | Header carrying the acting user id.                 |
| `DEFAULT_ACTOR_ID`    | `user-operator`    | Fallback identity when no header is sent.           |
| `CORS_ORIGINS`        | `*`                | Comma-separated allowed origins.                    |
| `RATE_LIMIT_MAX`      | `100`              | Requests per window per IP.                         |

### Useful scripts

- `db:setup` — `prisma generate` + `db:push` + `db:seed`
- `db:seed` — (re)seed the two agents, three policies, and RBAC users (idempotent)
- `db:push` — sync the schema to SQLite
- `build` — `prisma generate` + esbuild bundle
- `build:prod` — `db:setup` + bundle (used by the production deploy build)
- `typecheck` — `prisma generate` + `tsc --noEmit`

## Simulated identity (RBAC)

There is **no login flow**. The acting user is resolved from the `x-user-id`
request header, mapped to a seeded user. Send one of the seeded ids:

| Header value    | Role             |
| --------------- | ---------------- |
| `user-admin`    | Administrator    |
| `user-security` | Security Analyst |
| `user-owner`    | Business Owner   |
| `user-operator` | Operator (default) |
| `user-viewer`   | Viewer           |

Unknown ids are rejected with `401`; missing permissions with `403`. The system
**fails closed**.

## API surface

Base path: `/api`

| Method | Path                        | Permission          | Description                          |
| ------ | --------------------------- | ------------------- | ------------------------------------ |
| GET    | `/healthz`                  | public              | Health check (deployment probe).     |
| GET    | `/agents`                   | `agents:read`       | Agent inventory.                     |
| GET    | `/agents/:id`               | `agents:read`       | Single agent.                        |
| GET    | `/agents/:id/executions`    | `executions:read`   | Executions for one agent.            |
| GET    | `/executions`               | `executions:read`   | All executions (with decisions).     |
| POST   | `/executions`               | `executions:create` | Run the full governance flow.        |
| GET    | `/executions/:id`           | `executions:read`   | Single execution.                    |
| GET    | `/policies`                 | `policies:read`     | Configured policies.                 |
| GET    | `/dashboard`                | `dashboard:read`    | Governance/FinOps aggregations.      |
| GET    | `/audit`                    | `audit:read`        | Audit trail.                         |

### The governance flow (`POST /api/executions`)

`validate → find agent → honor agent status → simulate execution → evaluate
policies → decide → persist → audit → respond`. The response contains the
decision, a human-readable reason, the triggered policy, and telemetry
(duration, latency, estimated cost, requested tool, `traceId`/`spanId`).

The three required policies:

1. **Sensitive Data Protection** → `BLOCKED` when the input contains keywords
   (`cpf`, `credit card`, `salary`, `bank account`, `financial report`,
   `customer export`).
2. **Execution Cost Threshold** → `APPROVAL_REQUIRED` when estimated cost exceeds
   `EXECUTION_COST_LIMIT`.
3. **Authorized Tools** → `BLOCKED` when the requested tool is not in the agent's
   authorized list.

Otherwise → `ALLOWED`. Policies are pluggable: adding one means registering an
`IPolicy` in the engine — existing policies are untouched. The engine
**fails closed** (`BLOCKED`) on evaluation errors.

Errors use the enterprise shape: `{ "error", "message", "status" }`.

## Architecture (clean / layered)

Dependencies point inward; controllers hold no business logic; only repositories
touch Prisma.

```
src/
  config/        env-driven configuration + RBAC permission matrix
  constants/     policy definitions, sensitive keywords, reasons, messages
  enums/         Decision, ExecutionStatus, RiskLevel, AgentStatus, Policy*, Role, Permission, AuditAction
  types/         domain entities + interfaces (IPolicy, IAgentExecutionProvider, repositories)
  repositories/  the only Prisma-touching layer (agent, execution, policy, audit, user)
  policies/      pluggable policies + policy-engine (single decision)
  executors/     mock agent executor behind a provider interface
  services/      orchestration (agent, execution, dashboard, audit)
  middleware/    rbac, validate (zod), security, error-handler
  controllers/   thin request/response adapters
  routes/        route wiring (rbac + validation + controller)
  lib/           prisma client, logger
prisma/
  schema.prisma  data model
  seed.ts        seed command
```

### Extensibility (scaffolding only)

Real providers (OpenAI/Anthropic/Gemini/LangGraph/CrewAI/AutoGen/MCP) plug in
behind `IAgentExecutionProvider` without changing controllers or routes.
Advanced governance features (execution redirection, forecasting,
chargeback/showback) are intentionally out of scope and represented as notes.

## Deliverables

- `.env.example` — environment template
- `AgentGuard.postman_collection.json` — every endpoint, with the 4 decision scenarios
- This README
