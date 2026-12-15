export type ErrorCode =
  | 'AUTH_ERROR'
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'FORBIDDEN'
  | 'NETWORK_ERROR'
  | 'AI_NOT_CONFIGURED'
  | 'AI_VALIDATION_ERROR'
  | 'SUPABASE_NOT_CONFIGURED'
  | 'UNKNOWN_ERROR';

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly status?: number;
  public readonly details?: unknown;

  constructor(message: string, code: ErrorCode = 'UNKNOWN_ERROR', status?: number, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function normalizeError(error: unknown, fallbackMessage = 'An unexpected error occurred.'): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof Error) {
    const message = error.message || fallbackMessage;
    if (message.toLowerCase().includes('fetch') || message.toLowerCase().includes('network')) {
      return new AppError(message, 'NETWORK_ERROR');
    }
    return new AppError(message, 'UNKNOWN_ERROR');
  }

  if (typeof error === 'object' && error !== null && 'message' in error) {
    const msg = String((error as { message: unknown }).message);
    return new AppError(msg || fallbackMessage, 'UNKNOWN_ERROR');
  }

  return new AppError(fallbackMessage, 'UNKNOWN_ERROR');
}
