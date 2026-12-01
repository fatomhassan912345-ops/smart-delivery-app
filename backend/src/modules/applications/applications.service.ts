import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import type { DriverApplyInput, RestaurantApplyInput } from './applications.schemas';

export async function applyRestaurant(userId: string, input: RestaurantApplyInput) {
  const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
  if (!category) {
    throw new AppError(404, 'Category not found', 'CATEGORY_NOT_FOUND');
  }

  return prisma.restaurant.create({
    data: {
      ownerId: userId,
      categoryId: input.categoryId,
      name: input.name,
      description: input.description,
      lat: input.lat,
      lng: input.lng,
      deliveryFee: input.deliveryFee,
      logoUrl: input.logoUrl,
      coverUrl: input.coverUrl,
    },
    select: { id: true, name: true, approvalStatus: true },
  });
}

export async function applyDriver(userId: string, input: DriverApplyInput) {
  const existing = await prisma.driverProfile.findUnique({ where: { userId } });

  if (existing && existing.approvalStatus !== 'REJECTED') {
    throw new AppError(409, 'You already applied as a driver', 'ALREADY_APPLIED');
  }

  if (existing) {
    // A rejected driver can re-apply with new documents
    return prisma.driverProfile.update({
      where: { userId },
      data: { ...input, approvalStatus: 'PENDING' },
      select: { id: true, approvalStatus: true },
    });
  }

  return prisma.driverProfile.create({
    data: { userId, ...input },
    select: { id: true, approvalStatus: true },
  });
}