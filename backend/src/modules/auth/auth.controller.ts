import type { Request, Response } from 'express';
import * as authService from './auth.service';

export async function register(req: Request, res: Response) {
    const data = await authService.register(req.body);
    res.status(201).json({
    success: true,
    data,
    message: 'Account created successfully',
    });
}

export async function login(req: Request, res: Response) {
    const data = await authService.login(req.body);
    res.json({
    success: true,
    data,
    message: 'Logged in successfully',
    });
}

export async function refresh(req: Request, res: Response) {
    const data = await authService.refresh(req.body.refreshToken);
    res.json({
    success: true,
    data,
    message: 'Token refreshed',
    });
}