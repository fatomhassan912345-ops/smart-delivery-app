import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/errors';
import { verifyAccessToken } from '../lib/jwt';
import type { Role, TokenPayload } from '../lib/jwt';

declare global {
    namespace Express {
    interface Request {
        user?: TokenPayload;
    }
    }
}

export function authenticate(req: Request, _res: Response, next: NextFunction) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError(401, 'Authentication required', 'UNAUTHENTICATED'));
    }

    try {
    req.user = verifyAccessToken(header.slice(7));
    next();
    } catch {
    next(new AppError(401, 'Invalid or expired token', 'INVALID_TOKEN'));
    }
}

export function authorize(...roles: Role[]) {
    return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
        return next(new AppError(401, 'Authentication required', 'UNAUTHENTICATED'));
    }
    if (!roles.includes(req.user.role)) {
        return next(
        new AppError(403, 'You do not have permission to do this', 'FORBIDDEN'),
        );
    }
    next();
    };
}