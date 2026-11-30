import { z } from 'zod';

export const registerSchema = z.object({
    fullName: z.string().trim().min(3, 'Name must be at least 3 characters'),
    email: z.string().trim().toLowerCase().email('Invalid email'),
    phone: z.string().trim().regex(/^\+?[0-9]{10,15}$/, 'Invalid phone number'),
    password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
    role: z.enum(['CUSTOMER', 'RESTAURANT', 'DRIVER']).default('CUSTOMER'),
    referralCode: z.string().trim().optional(),
});

export const loginSchema = z.object({
    email: z.string().trim().toLowerCase().email('Invalid email'),
    password: z.string().min(1, 'Password is required'),
});

export const refreshSchema = z.object({
    refreshToken: z.string().min(1, 'Refresh token is required'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;