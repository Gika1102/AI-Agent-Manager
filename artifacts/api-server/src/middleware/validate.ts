import type { Request, Response, NextFunction, RequestHandler } from "express";
import type { ZodTypeAny } from "zod";
import { AppError } from "../utils/http-error";
import { ERROR_MESSAGES } from "../constants";

interface Schemas {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
}

/**
 * Zod-based request validation. Uses the generated contract schemas so there is
 * a single source of truth for request/response shape. Invalid requests are
 * rejected with the enterprise error shape before reaching a controller.
 */
export function validate(schemas: Schemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schemas.params) req.params = schemas.params.parse(req.params);
      if (schemas.query) {
        // Express 5 exposes req.query as a getter; validate without reassigning.
        schemas.query.parse(req.query);
      }
      if (schemas.body) req.body = schemas.body.parse(req.body);
      next();
    } catch (err) {
      const issues =
        err && typeof err === "object" && "issues" in err
          ? (err as { issues: { path: (string | number)[]; message: string }[] })
              .issues.map((i) => `${i.path.join(".") || "value"}: ${i.message}`)
              .join("; ")
          : undefined;
      next(
        AppError.badRequest(
          issues
            ? `${ERROR_MESSAGES.VALIDATION_FAILED} ${issues}`
            : ERROR_MESSAGES.VALIDATION_FAILED,
          "Validation Error",
        ),
      );
    }
  };
}
