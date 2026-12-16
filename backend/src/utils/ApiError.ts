export class ApiError extends Error {
  public statusCode: number;
  public errorCode: string;
  public details?: unknown;

  constructor(
    statusCode: number,
    message: string,
    errorCode = "INTERNAL_ERROR",
    details?: unknown,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static badRequest(
    message: string,
    errorCode = "BAD_REQUEST",
    details?: unknown,
  ): ApiError {
    return new ApiError(400, message, errorCode, details);
  }

  static unauthorized(
    message = "Unauthorized",
    errorCode = "UNAUTHORIZED",
  ): ApiError {
    return new ApiError(401, message, errorCode);
  }

  static forbidden(message = "Forbidden", errorCode = "FORBIDDEN"): ApiError {
    return new ApiError(403, message, errorCode);
  }

  static notFound(
    message = "Resource not found",
    errorCode = "NOT_FOUND",
  ): ApiError {
    return new ApiError(404, message, errorCode);
  }

  static conflict(message: string, errorCode = "CONFLICT"): ApiError {
    return new ApiError(409, message, errorCode);
  }

  static payloadTooLarge(
    message = "Request payload too large",
    errorCode = "PAYLOAD_TOO_LARGE",
  ): ApiError {
    return new ApiError(413, message, errorCode);
  }

  static internal(
    message = "Internal server error",
    errorCode = "INTERNAL_ERROR",
  ): ApiError {
    return new ApiError(500, message, errorCode);
  }
}
