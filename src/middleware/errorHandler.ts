import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';

export function errorHandler(
    err: Error,
    req: Request,
    res: Response,
    next: NextFunction
): void {
    console.error('Error:', err);

    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            error: err.error,
            message: err.message
        });
        return;
    }

    // Default to 500 for unknown errors
    res.status(500).json({
        error: 'InternalServerError',
        message: 'An unexpected error occurred'
    });
}
