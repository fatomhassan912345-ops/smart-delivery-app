import { z } from 'zod';

export const topupSchema = z.object({ amount: z.number().min(10).max(10000) });
export const withdrawSchema = z.object({ amount: z.number().min(50).max(100000) });
export const redeemSchema = z.object({ points: z.number().int().min(10) });