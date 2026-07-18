import type { Request, Response, NextFunction, RequestHandler } from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import validator from "validator";
import { config } from "../config";
import { ERROR_MESSAGES } from "../constants";

/** Helmet with sensible defaults for a JSON API. */
export function helmetMiddleware(): RequestHandler {
  return helmet();
}

/** CORS restricted to configured origins ("*" allows all in dev). */
export function corsMiddleware(): RequestHandler {
  const origins = config.corsOrigins;
  const allowAll = origins.includes("*");
  return cors({
    origin: allowAll ? true : origins,
    credentials: !allowAll,
  });
}

/** Global rate limiter returning the enterprise error shape when exceeded. */
export function rateLimitMiddleware(): RequestHandler {
  return rateLimit({
    windowMs: config.rateLimitWindowMs,
    max: config.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req: Request, res: Response) => {
      res.status(429).json({
        error: "Too Many Requests",
        message: ERROR_MESSAGES.RATE_LIMITED,
        status: 429,
      });
    },
  });
}

/** Recursively escapes string values in the request body to defang injection. */
function sanitizeValue(value: unknown): unknown {
  if (typeof value === "string") return validator.escape(value.trim());
  if (Array.isArray(value)) return value.map(sanitizeValue);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = sanitizeValue(v);
    return out;
  }
  return value;
}

/** Body sanitization middleware. */
export function sanitizeBody(): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (req.body && typeof req.body === "object") {
      req.body = sanitizeValue(req.body);
    }
    next();
  };
}
