import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from "@nestjs/common";
import type { Response } from "express";
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const status =
      exception instanceof HttpException ? exception.getStatus() : 500;
    const messages: Record<number, [string, string]> = {
      400: ["INVALID_REQUEST", "Request validation failed"],
      401: ["UNAUTHENTICATED", "Authentication required"],
      403: ["FORBIDDEN", "Access denied"],
      404: ["NOT_FOUND", "Resource not found"],
      409: ["CONFLICT", "Resource state conflicts with this request"],
      413: ["PAYLOAD_TOO_LARGE", "Request is too large"],
      429: ["RATE_LIMITED", "Too many requests"],
      503: ["SERVICE_UNAVAILABLE", "Service is not ready"],
    };
    const [code, message] = messages[status] ?? [
      "INTERNAL_ERROR",
      "Unable to process request",
    ];
    response.status(status).json({ error: { code, message, details: {} } });
  }
}
