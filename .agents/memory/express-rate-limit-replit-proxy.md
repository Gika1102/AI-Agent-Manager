---
name: express-rate-limit behind the Replit proxy
description: Why an Express API on Replit must set `trust proxy` or express-rate-limit throws on X-Forwarded-For.
---

# express-rate-limit + Replit proxy

Any Express app served through the Replit preview/deploy proxy receives an
`X-Forwarded-For` header. `express-rate-limit` v7+ **throws**
`ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` (validation error, logged per request) when
that header is present but Express `trust proxy` is left at its default (`false`),
because it can't trust the forwarded client IP for keying.

**Rule:** set `app.set("trust proxy", 1)` (trust exactly one upstream hop) on any
Express artifact that uses rate limiting or reads the client IP.

**Why:** without it, rate limiting keys on the proxy IP (all clients share one
bucket) and any code that logs/audits `req.ip` records the proxy address, not the
real client. Prefer the numeric `1` over `true` — `express-rate-limit` also warns
that `trust proxy === true` is too permissive.

**How to apply:** add the setting right after `express()` is created, before the
security/rate-limit middleware is registered.
