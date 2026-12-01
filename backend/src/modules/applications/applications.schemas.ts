import { z } from 'zod';

export const restaurantApplySchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  deliveryFee: z.number().min(0).max(500).default(0),
  logoUrl: z.string().url().optional(),
  coverUrl: z.string().url().optional(),
});

export const driverApplySchema = z.object({
  vehicleType: z.string().trim().min(2).max(40),
  plateNumber: z.string().trim().min(2).max(20),
  licenseUrl: z.string().trim().min(1),
  nationalIdUrl: z.string().trim().min(1),
});

export type RestaurantApplyInput = z.infer<typeof restaurantApplySchema>;
export type DriverApplyInput = z.infer<typeof driverApplySchema>;