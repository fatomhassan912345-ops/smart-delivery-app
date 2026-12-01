import { z } from 'zod';

const page = z.coerce.number().int().min(1).default(1);
const limit = z.coerce.number().int().min(1).max(50).default(20);
const nonEmpty = (data: object) => Object.keys(data).length > 0;

export const adminUsersQuery = z.object({
  role: z.enum(['CUSTOMER', 'RESTAURANT', 'DRIVER', 'ADMIN']).optional(),
  search: z.string().trim().min(1).optional(),
  page,
  limit,
});

export const userStatusSchema = z.object({ isActive: z.boolean() });

export const applicationsQuery = z.object({
  type: z.enum(['restaurant', 'driver']),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).default('PENDING'),
});

export const applicationParams = z.object({
  type: z.enum(['restaurant', 'driver']),
  id: z.string().uuid(),
});

export const decisionSchema = z.object({ status: z.enum(['APPROVED', 'REJECTED']) });

export const adminOrdersQuery = z.object({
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
  page,
  limit,
});

export const categorySchema = z.object({
  nameAr: z.string().trim().min(1).max(40),
  nameEn: z.string().trim().min(1).max(40),
  iconUrl: z.string().trim().min(1).optional(),
});

export const updateCategorySchema = z
  .object({
    nameAr: z.string().trim().min(1).max(40).optional(),
    nameEn: z.string().trim().min(1).max(40).optional(),
    iconUrl: z.string().trim().min(1).nullable().optional(),
  })
  .refine(nonEmpty, { message: 'Send at least one field to update' });

export const couponSchema = z.object({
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
  restaurantId: z.string().uuid().optional(),
});

export const updateCouponSchema = z
  .object({
    discountValue: z.number().positive().max(100000).optional(),
    minOrder: z.number().min(0).optional(),
    expiresAt: z.coerce.date().nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine(nonEmpty, { message: 'Send at least one field to update' });

export const bannerSchema = z.object({
  title: z.string().trim().min(1).max(80),
  imageUrl: z.string().trim().min(1),
});

export const updateBannerSchema = z
  .object({
    title: z.string().trim().min(1).max(80).optional(),
    imageUrl: z.string().trim().min(1).optional(),
    isActive: z.boolean().optional(),
  })
  .refine(nonEmpty, { message: 'Send at least one field to update' });

export type AdminUsersQuery = z.infer<typeof adminUsersQuery>;
export type AdminOrdersQuery = z.infer<typeof adminOrdersQuery>;
export type CategoryInput = z.infer<typeof categorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CouponInput = z.infer<typeof couponSchema>;
export type UpdateCouponInput = z.infer<typeof updateCouponSchema>;
export type BannerInput = z.infer<typeof bannerSchema>;
export type UpdateBannerInput = z.infer<typeof updateBannerSchema>;