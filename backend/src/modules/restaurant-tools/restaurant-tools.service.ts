import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import type {
  OwnerCouponInput,
  OwnerCouponUpdateInput,
  WorkingHoursInput,
} from './restaurant-tools.schemas';

async function requireOwnedRestaurant(ownerId: string, restaurantId: string) {
  const restaurant = await prisma.restaurant.findFirst({ where: { id: restaurantId, ownerId } });
  if (!restaurant) {
    throw new AppError(404, 'Restaurant not found', 'RESTAURANT_NOT_FOUND');
  }
  return restaurant;
}

export async function setWorkingHours(
  ownerId: string,
  restaurantId: string,
  input: WorkingHoursInput,
) {
  await requireOwnedRestaurant(ownerId, restaurantId);
  await prisma.$transaction([
    prisma.workingHour.deleteMany({ where: { restaurantId } }),
    prisma.workingHour.createMany({
      data: input.hours.map((h) => ({ restaurantId, ...h })),
    }),
  ]);
  return prisma.workingHour.findMany({ where: { restaurantId }, orderBy: { dayOfWeek: 'asc' } });
}

export function listCoupons(ownerId: string) {
  return prisma.coupon.findMany({
    where: { restaurant: { ownerId } },
    orderBy: { code: 'asc' },
  });
}

export async function createCoupon(ownerId: string, input: OwnerCouponInput) {
  await requireOwnedRestaurant(ownerId, input.restaurantId);
  try {
    return await prisma.coupon.create({ data: input });
  } catch (e) {
    if ((e as { code?: string }).code === 'P2002') {
      throw new AppError(409, 'This coupon code already exists', 'COUPON_EXISTS');
    }
    throw e;
  }
}

export async function updateCoupon(ownerId: string, id: string, input: OwnerCouponUpdateInput) {
  const coupon = await prisma.coupon.findFirst({ where: { id, restaurant: { ownerId } } });
  if (!coupon) {
    throw new AppError(404, 'Coupon not found', 'COUPON_NOT_FOUND');
  }
  return prisma.coupon.update({ where: { id }, data: input });
}