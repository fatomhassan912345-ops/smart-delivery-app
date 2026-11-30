import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/errors';

export function notFound(_req: Request, res: Response) {
    res.status(404).json({
    success: false,
    message: 'Route not found',
    code: 'NOT_FOUND',
    });
}

export function errorHandler(
    err: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction,
) {
    if (err instanceof AppError) {
    return res.status(err.statusCode).json({
        success: false,
        message: err.message,
        code: err.code,
    });
    }

    console.error(err);
    return res.status(500).json({
    success: false,
    message: 'Internal server error',
    code: 'INTERNAL_ERROR',
    });
}