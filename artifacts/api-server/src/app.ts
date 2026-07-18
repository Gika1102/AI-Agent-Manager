import express, { type Express } from "express";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import {
  helmetMiddleware,
  corsMiddleware,
  rateLimitMiddleware,
  sanitizeBody,
} from "./middleware/security";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";

const app: Express = express();

// Trust the single upstream proxy (Replit / load balancer) so req.ip and the
// X-Forwarded-For header resolve to the real client — required for accurate
// per-client rate limiting and for the IP captured in auth audit events.
app.set("trust proxy", 1);

// --- Security layer (every request passes through this before controllers) ---
app.disable("x-powered-by");
app.use(helmetMiddleware());
app.use(corsMiddleware());
app.use(rateLimitMiddleware());

// Structured request logging.
app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return { id: req.id, method: req.method, url: req.url?.split("?")[0] };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);

// Body parsing + sanitization.
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(sanitizeBody());

// --- Routes ---
app.use("/api", router);

// --- 404 + centralized error handler (enterprise error shape) ---
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
