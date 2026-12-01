import { z } from 'zod';

export const createOrderSchema = z.object({
  restaurantId: z.string().uuid(),
  addressId: z.string().uuid(),
  paymentMethod: z.enum(['CASH', 'CARD', 'WALLET']),
  couponCode: z.string().trim().min(1).optional(),
  notes: z.string().trim().max(300).optional(),
  scheduledAt: z.coerce
    .date()
    .refine((d) => d.getTime() > Date.now(), 'Scheduled time must be in the future')
    .optional(),
  items: z
    .array(
      z.object({
        menuItemId: z.string().uuid(),
        quantity: z.number().int().min(1).max(20),
        extraIds: z.array(z.string().uuid()).default([]),
      }),
    )
    .min(1, 'Cart is empty')
    .max(50),
});

export const validateCouponSchema = z.object({
  code: z.string().trim().min(1),
  restaurantId: z.string().uuid(),
  subtotal: z.number().min(0),
});

export const listOrdersQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type ListOrdersQuery = z.infer<typeof listOrdersQuery>;