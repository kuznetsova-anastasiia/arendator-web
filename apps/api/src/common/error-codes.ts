export const ErrorCode = {
  ValidationFailed: 'VALIDATION_FAILED',
  BadRequest: 'BAD_REQUEST',
  NotFound: 'NOT_FOUND',
  Conflict: 'CONFLICT',
  TooManyRequests: 'TOO_MANY_REQUESTS',
  ServiceUnavailable: 'SERVICE_UNAVAILABLE',
  InternalError: 'INTERNAL_ERROR',
  Unauthorized: 'AUTH_UNAUTHORIZED',
  Forbidden: 'AUTH_FORBIDDEN',
  EmailTaken: 'AUTH_EMAIL_TAKEN',
  InvalidCredentials: 'AUTH_INVALID_CREDENTIALS',
  EmailNotVerified: 'AUTH_EMAIL_NOT_VERIFIED',
  InvalidToken: 'AUTH_INVALID_TOKEN',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
