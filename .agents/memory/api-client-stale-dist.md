---
name: api-client-react stale dist
description: Why the dashboard typecheck fails with "no exported member" after the API client src changes, and how to fix it.
---

# api-client-react is consumed via a rebuilt dist, not its src

The `@workspace/api-client-react` package's `exports` points at `src/index.ts`, but
consumers (e.g. `artifacts/agents-dashboard`) resolve its **types** through a
TypeScript *project reference* (`references: [{ path: "../../lib/api-client-react" }]`),
which reads the emitted `dist/*.d.ts`. That `dist/` is **gitignored** (a build
artifact), produced by `tsc -b` (the lib tsconfig is `composite` + `emitDeclarationOnly`).

**Symptom:** after the generated client src is regenerated (or you add a new export),
the dashboard typecheck fails with confusing errors like `has no exported member
'useUpdateAgentStatus'`, `Property 'riskLevel' does not exist on type 'Agent'`, or
`has no exported member 'setRequestHeadersGetter'` — even though those exist in `src/`.
The dist `.d.ts` is simply stale.

**Fix:** rebuild the declaration output before typechecking consumers:
`npx tsc -b lib/api-client-react --force`.

**Why:** the stale dist is a local build-cache mismatch, not a code bug. Grepping
`src/generated/api.ts` will show the symbol exists; grepping `dist/generated/api.d.ts`
will show it missing. Trust the rebuild, not a source edit.
