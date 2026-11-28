import {
  HttpStatus,
  ValidationPipe,
  type ValidationError,
} from '@nestjs/common';
import { type ClassConstructor, plainToInstance } from 'class-transformer';
import { validate, type ValidatorOptions } from 'class-validator';

import { AppException } from './app.exception.js';
import { ErrorCode } from './error-codes.js';

export interface FieldError {
  field: string;
  rules: string[];
}

const validatorOptions: ValidatorOptions = {
  whitelist: true,
  forbidNonWhitelisted: true,
};

function flatten(errors: ValidationError[], parent = ''): FieldError[] {
  return errors.flatMap((error) => {
    const field = parent ? `${parent}.${error.property}` : error.property;
    const own = error.constraints
      ? [{ field, rules: Object.keys(error.constraints) }]
      : [];
    return [...own, ...flatten(error.children ?? [], field)];
  });
}

export function validationFailed(details: FieldError[]): AppException {
  return new AppException(
    HttpStatus.BAD_REQUEST,
    ErrorCode.ValidationFailed,
    'Validation failed',
    details,
  );
}

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    ...validatorOptions,
    transform: true,
    exceptionFactory: (errors) => validationFailed(flatten(errors)),
  });
}

export async function validateBody<T extends object>(
  dto: ClassConstructor<T>,
  body: unknown,
): Promise<T> {
  const instance = plainToInstance(
    dto,
    typeof body === 'object' && body !== null ? body : {},
  );
  const errors = await validate(instance, validatorOptions);

  if (errors.length > 0) {
    throw validationFailed(flatten(errors));
  }

  return instance;
}
