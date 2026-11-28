import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

import type { ErrorBody } from './app.exception.js';
import { ErrorCode } from './error-codes.js';

const codeByStatus: Partial<Record<number, ErrorCode>> = {
  [HttpStatus.BAD_REQUEST]: ErrorCode.BadRequest,
  [HttpStatus.UNAUTHORIZED]: ErrorCode.Unauthorized,
  [HttpStatus.FORBIDDEN]: ErrorCode.Forbidden,
  [HttpStatus.NOT_FOUND]: ErrorCode.NotFound,
  [HttpStatus.CONFLICT]: ErrorCode.Conflict,
  [HttpStatus.PAYLOAD_TOO_LARGE]: ErrorCode.FileTooLarge,
  [HttpStatus.TOO_MANY_REQUESTS]: ErrorCode.TooManyRequests,
  [HttpStatus.SERVICE_UNAVAILABLE]: ErrorCode.ServiceUnavailable,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNestDefaultBody(value: Record<string, unknown>): boolean {
  return 'statusCode' in value && 'message' in value && !('code' in value);
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (!(exception instanceof HttpException)) {
      this.logger.error(exception);
      const body: ErrorBody = {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        code: ErrorCode.InternalError,
        message: 'Internal server error',
      };
      response.status(body.statusCode).json(body);
      return;
    }

    const status = exception.getStatus();
    const payload = exception.getResponse();

    if (isRecord(payload) && !isNestDefaultBody(payload)) {
      response.status(status).json(payload);
      return;
    }

    const message = isRecord(payload) ? payload.message : payload;
    const body: ErrorBody = {
      statusCode: status,
      code: codeByStatus[status] ?? ErrorCode.InternalError,
      message: Array.isArray(message) ? message.join('; ') : String(message),
    };
    response.status(status).json(body);
  }
}
