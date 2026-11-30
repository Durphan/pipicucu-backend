import { Request, Response, NextFunction } from 'express';
import { ErrorResponseDTO } from '../api/models/DTO/response/errorResponeDTO';
import logger from '../config/logger';
import {
  AppError,
  InternalError,
  NotFoundError,
  ValidationError,
} from '../errors/appError';

type ErrorClass = new (...args: any[]) => Error;

const statusByErrorType: ReadonlyArray<readonly [ErrorClass, number]> = [
  [ValidationError, 400],
  [NotFoundError, 404],
  [InternalError, 500],
];

const errorMessages: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  500: 'Internal Server Error',
  503: 'Service Unavailable',
  504: 'Gateway Timeout',
};

const statusOf = (err: { status?: number }): number => {
  for (const [type, status] of statusByErrorType) {
    if (err instanceof type) return status;
  }
  return typeof err.status === 'number' ? err.status : 500;
};

export const errorHandler = (
  err: Error & { status?: number },
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
) => {
  const status = statusOf(err);
  const message =
    err.message && (err instanceof AppError || typeof err.status === 'number')
      ? err.message
      : errorMessages[status] || 'Unhandled Error';
  const isOperational =
    err instanceof AppError ? err.isOperational : status < 500;

  if (!isOperational) {
    logger.error(`${req.method} ${req.originalUrl} -> ${status}`, {
      errorMessage: err.message,
      stack: err.stack,
    });
  }

  res.status(status).json({
    error: new ErrorResponseDTO(message, status),
  });
};

export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    error: new ErrorResponseDTO('Route not found', 404),
  });
};
