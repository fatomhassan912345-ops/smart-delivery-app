import { z } from 'zod';

export const availabilitySchema = z.object({ isOnline: z.boolean() });

export const locationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const driverStatusSchema = z.object({
  status: z.enum(['PICKED_UP', 'ON_THE_WAY', 'DELIVERED']),
});