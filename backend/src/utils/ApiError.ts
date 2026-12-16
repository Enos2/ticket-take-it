// ==========================================
// FILE: backend/src/utils/ApiError.ts
// PURPOSE: Custom error object.
// ==========================================
export class ApiError extends Error {
  public readonly statusCode: number;
  // A short machine-readable reason, for the few cases where the frontend must act on it (for example TWO_FACTOR_REQUIRED).
  public readonly code?: string;

  constructor(statusCode: number, message: string, code?: string) {
    super(message);
    // Keeps `instanceof ApiError` working even if TypeScript compiles to an old target.
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = code;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(m = "Bad request") { return new ApiError(400, m); }
  static unauthorized(m = "Unauthorized") { return new ApiError(401, m); }
  static forbidden(m = "Forbidden") { return new ApiError(403, m); }
  static notFound(m = "Not found") { return new ApiError(404, m); }
  static conflict(m = "Conflict") { return new ApiError(409, m); }
  static unprocessable(m = "Unprocessable request") { return new ApiError(422, m); }
  static tooManyRequests(m = "Too many requests") { return new ApiError(429, m); }
  static twoFactorRequired() { return new ApiError(403, "Turn on two-factor sign-in to use the admin area", "TWO_FACTOR_REQUIRED"); }
  static internal(m = "Internal error") { return new ApiError(500, m); }
  static serviceUnavailable(m = "Service temporarily unavailable") { return new ApiError(503, m); }
}
// ==========================================
// END OF FILE: backend/src/utils/ApiError.ts
// ==========================================