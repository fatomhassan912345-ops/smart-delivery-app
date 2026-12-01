import { z } from 'zod';

export const restaurantOrdersQuery = z.object({
  status: z
    .enum([
      'PENDING',
      'ACCEPTED',
      'PREPARING',
      'READY',
      'PICKED_UP',
      'ON_THE_WAY',
      'DELIVERED',
      'CANCELLED',
      'REJECTED',
    ])
    .optional(),
  restaurantId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['ACCEPTED', 'REJECTED', 'PREPARING', 'READY']),
});

export const setOpenSchema = z.object({ isOpen: z.boolean() });

export const createSectionSchema = z.object({
  name: z.string().trim().min(1).max(60),
  sortOrder: z.number().int().min(0).default(0),
});

export const createItemSchema = z.object({
  sectionId: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(300).optional(),
  price: z.number().positive().max(100000),
  imageUrl: z.string().url().optional(),
  extras: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        price: z.number().min(0).max(100000),
      }),
    )
    .default([]),
});

export const updateItemSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    description: z.string().trim().max(300).nullable().optional(),
    price: z.number().positive().max(100000).optional(),
    imageUrl: z.string().url().nullable().optional(),
    isAvailable: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Send at least one field to update',
  });

export type RestaurantOrdersQuery = z.infer<typeof restaurantOrdersQuery>;
export type CreateSectionInput = z.infer<typeof createSectionSchema>;
export type CreateItemInput = z.infer<typeof createItemSchema>;
export type UpdateItemInput = z.infer<typeof updateItemSchema>;