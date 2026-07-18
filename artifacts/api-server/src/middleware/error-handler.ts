import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/http-error";
import { ERROR_MESSAGES } from "../constants";
import { logger } from "../lib/logger";

/** 404 handler for unmatched routes — enterprise error shape. */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: "Not Found",
    message: `${ERROR_MESSAGES.NOT_FOUND} (${req.method} ${req.originalUrl})`,
    status: 404,
  });
}

/**
 * Centralized error handler. Every error surfaces as { error, message, status }.
 * Unknown errors are logged and returned as a generic 500 (no internals leak).
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.status).json({
      error: err.error,
      message: err.message,
      status: err.status,
    });
    return;
  }

  logger.error({ err }, "unhandled error");
  res.status(500).json({
    error: "Internal Server Error",
    message: ERROR_MESSAGES.INTERNAL,
    status: 500,
  });
}
