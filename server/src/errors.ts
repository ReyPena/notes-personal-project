import type { ErrorRequestHandler } from 'express';
import { z } from 'zod';

export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export const notFound = (what: string) => new HttpError(404, `${what} not found.`);

export const handleErrors: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);

  if (error instanceof z.ZodError) {
    const message = error.issues[0]?.message ?? 'The request is not valid.';
    res.status(400).json({ message, fields: z.flattenError(error).fieldErrors });
    return;
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ message: error.message });
    return;
  }
  // Raised by Express itself, for example for malformed or oversized JSON.
  if (error?.expose === true && error.status >= 400 && error.status < 500) {
    const message = error.status === 413 ? 'The note is too large.' : 'The request is not valid.';
    res.status(error.status).json({ message });
    return;
  }

  console.error(error);
  res.status(500).json({ message: 'Something went wrong on the server. Try again.' });
};
