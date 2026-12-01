import { z } from 'zod';

export const createAddressSchema = z.object({
  label: z.string().trim().min(1).max(30),
  street: z.string().trim().min(3).max(200),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  isDefault: z.boolean().default(false),
});

export const updateAddressSchema = z
  .object({
    label: z.string().trim().min(1).max(30).optional(),
    street: z.string().trim().min(3).max(200).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    isDefault: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Send at least one field to update',
  });

export const restaurantParamSchema = z.object({
  restaurantId: z.string().uuid('Invalid restaurant id'),
});

export type CreateAddressInput = z.infer<typeof createAddressSchema>;
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;