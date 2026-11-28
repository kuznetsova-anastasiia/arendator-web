import {
  HttpStatus,
  ValidationPipe,
  type ValidationError,
} from '@nestjs/common';

import { AppException } from './app.exception.js';
import { ErrorCode } from './error-codes.js';

export interface FieldError {
  field: string;
  rules: string[];
}

function flatten(errors: ValidationError[], parent = ''): FieldError[] {
  return errors.flatMap((error) => {
    const field = parent ? `${parent}.${error.property}` : error.property;
    const own = error.constraints
      ? [{ field, rules: Object.keys(error.constraints) }]
      : [];
    return [...own, ...flatten(error.children ?? [], field)];
  });
}

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) =>
      new AppException(
        HttpStatus.BAD_REQUEST,
        ErrorCode.ValidationFailed,
        'Validation failed',
        flatten(errors),
      ),
  });
}
