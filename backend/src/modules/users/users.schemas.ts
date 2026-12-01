import { z } from 'zod';

export const updateProfileSchema = z
    .object({
    fullName: z.string().trim().min(3, 'Name must be at least 3 characters').optional(),
    phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/, 'Invalid phone number')
    .optional(),
    avatarUrl: z.string().url('Invalid image URL').nullable().optional(),
    language: z.enum(['ar', 'en']).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
    message: 'Send at least one field to update',
    });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;