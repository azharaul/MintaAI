import type { SafeErrorResponse } from "@mintaai/shared";

export type CoreErrorCode =
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "DEPENDENCY_CYCLE"
  | "PATH_SECURITY_ERROR"
  | "DIRECTORY_NOT_FOUND"
  | "REQUEST_ABORTED"
  | "INTERNAL_ERROR";

export class CoreServiceError extends Error {
  public readonly code: CoreErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: CoreErrorCode,
    message: string,
    statusCode = 400,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "CoreServiceError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }

  toSafeResponse(requestId?: string): SafeErrorResponse {
    return {
      code: this.code,
      message: this.message,
      statusCode: this.statusCode,
      ...(this.details ? { details: this.details } : {}),
      ...(requestId ? { requestId } : {}),
    };
  }
}
