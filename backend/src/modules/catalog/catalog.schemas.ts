import { z } from 'zod';

export const listRestaurantsQuery = z.object({
    categoryId: z.string().uuid().optional(),
    search: z.string().trim().min(1).optional(),
    sort: z.enum(['rating', 'newest', 'delivery_fee']).default('rating'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const idParamSchema = z.object({
    id: z.string().uuid('Invalid id'),
});

export type ListRestaurantsQuery = z.infer<typeof listRestaurantsQuery>;