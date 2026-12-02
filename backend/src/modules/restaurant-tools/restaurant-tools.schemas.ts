import { z } from 'zod';

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM format');

export const workingHoursSchema = z
  .object({
    hours: z
      .array(
        z.object({
          dayOfWeek: z.number().int().min(0).max(6),
          openTime: time,
          closeTime: time,
        }),
      )
      .min(1)
      .max(7),
  })
  .refine((d) => new Set(d.hours.map((h) => h.dayOfWeek)).size === d.hours.length, {
    message: 'Each day can appear only once',
  });

export const ownerCouponSchema = z.object({
  restaurantId: z.string().uuid(),
  code: z
    .string()
    .trim()
    .min(3)
    .max(20)
    .transform((s) => s.toUpperCase()),
  discountType: z.enum(['PERCENT', 'FIXED']),
  discountValue: z.number().positive().max(100000),
  minOrder: z.number().min(0).default(0),
  expiresAt: z.coerce.date().optional(),
});

export const ownerCouponUpdateSchema = z
  .object({
    discountValue: z.number().positive().max(100000).optional(),
    minOrder: z.number().min(0).optional(),
    expiresAt: z.coerce.date().nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Send at least one field to update',
  });

export type WorkingHoursInput = z.infer<typeof workingHoursSchema>;
export type OwnerCouponInput = z.infer<typeof ownerCouponSchema>;
export type OwnerCouponUpdateInput = z.infer<typeof ownerCouponUpdateSchema>;