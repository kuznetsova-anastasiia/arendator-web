import { HttpException, HttpStatus } from '@nestjs/common';

import type { ErrorCode } from './error-codes.js';

export interface ErrorBody {
  statusCode: number;
  code: ErrorCode;
  message: string;
  details?: unknown;
}

export class AppException extends HttpException {
  constructor(
    status: HttpStatus,
    code: ErrorCode,
    message: string,
    details?: unknown,
  ) {
    const body: ErrorBody = { statusCode: status, code, message };

    if (details !== undefined) {
      body.details = details;
    }

    super(body, status);
  }
}
