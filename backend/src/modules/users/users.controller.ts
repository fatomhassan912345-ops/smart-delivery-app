import type { Request, Response } from 'express';
import * as usersService from './users.service';

export async function getMe(req: Request, res: Response) {
    const data = await usersService.getMe(req.user!.sub);
    res.json({ success: true, data, message: 'OK' });
}

export async function updateMe(req: Request, res: Response) {
    const data = await usersService.updateMe(req.user!.sub, req.body);
    res.json({ success: true, data, message: 'Profile updated' });
}