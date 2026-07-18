/**
 * Application error carrying an HTTP status and the enterprise error shape.
 * The centralized error handler serializes these to { error, message, status }.
 */
export class AppError extends Error {
  public readonly status: number;
  public readonly error: string;

  constructor(status: number, error: string, message: string) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.error = error;
  }

  static badRequest(message: string, error = "Bad Request"): AppError {
    return new AppError(400, error, message);
  }

  static unauthorized(message: string, error = "Unauthorized"): AppError {
    return new AppError(401, error, message);
  }

  static forbidden(message: string, error = "Forbidden"): AppError {
    return new AppError(403, error, message);
  }

  static notFound(message: string, error = "Not Found"): AppError {
    return new AppError(404, error, message);
  }

  static conflict(message: string, error = "Conflict"): AppError {
    return new AppError(409, error, message);
  }

  static internal(message: string, error = "Internal Server Error"): AppError {
    return new AppError(500, error, message);
  }
}
