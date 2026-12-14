export class AppError extends Error {
  constructor(public code: string, public status = 400, message?: string) {
    super(message ?? code);
  }
}
export class UnauthorizedError extends AppError { constructor() { super("UNAUTHORIZED", 401); } }
export class ForbiddenError extends AppError { constructor() { super("FORBIDDEN", 403); } }
export class NotFoundError extends AppError { constructor() { super("NOT_FOUND", 404); } }
export class RateLimitError extends AppError { constructor() { super("RATE_LIMITED", 429); } }
