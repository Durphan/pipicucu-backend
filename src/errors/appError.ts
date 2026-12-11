export abstract class AppError extends Error {
  public readonly isOperational: boolean;

  constructor(message: string, isOperational = true) {
    super(message);
    this.name = new.target.name;
    this.isOperational = isOperational;
  }
}

export class ValidationError extends AppError {}

export class NotFoundError extends AppError {}

export class InternalError extends AppError {
  constructor(message: string) {
    super(message, false);
  }
}

export function rethrow(error: unknown, fallbackMessage: string): never {
  if (error instanceof AppError) throw error;
  if (typeof (error as { status?: number })?.status === 'number') throw error;
  throw new InternalError(fallbackMessage);
}
