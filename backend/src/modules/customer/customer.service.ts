import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import type { CreateAddressInput, UpdateAddressInput } from './customer.schemas';

// ---------- Addresses ----------
export function listAddresses(userId: string) {
  return prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { label: 'asc' }],
  });
}

export function createAddress(userId: string, input: CreateAddressInput) {
  return prisma.$transaction(async (tx) => {
    const count = await tx.address.count({ where: { userId } });
    const makeDefault = input.isDefault || count === 0;
    if (makeDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }
    return tx.address.create({
      data: { ...input, userId, isDefault: makeDefault },
    });
  });
}

export async function updateAddress(userId: string, id: string, input: UpdateAddressInput) {
  const existing = await prisma.address.findFirst({ where: { id, userId } });
  if (!existing) {
    throw new AppError(404, 'Address not found', 'ADDRESS_NOT_FOUND');
  }
  return prisma.$transaction(async (tx) => {
    if (input.isDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true, NOT: { id } },
        data: { isDefault: false },
      });
    }
    return tx.address.update({ where: { id }, data: input });
  });
}

export async function deleteAddress(userId: string, id: string) {
  const existing = await prisma.address.findFirst({ where: { id, userId } });
  if (!existing) {
    throw new AppError(404, 'Address not found', 'ADDRESS_NOT_FOUND');
  }

  try {
    await prisma.address.delete({ where: { id } });
  } catch (e) {
    if ((e as { code?: string }).code === 'P2003') {
      throw new AppError(409, 'This address is used by existing orders', 'ADDRESS_IN_USE');
    }
    throw e;
  }

  if (existing.isDefault) {
    const next = await prisma.address.findFirst({ where: { userId } });
    if (next) {
      await prisma.address.update({ where: { id: next.id }, data: { isDefault: true } });
    }
  }
}

// ---------- Favorites ----------
export async function listFavorites(userId: string) {
  const favorites = await prisma.favorite.findMany({
    where: { userId },
    include: {
      restaurant: {
        select: {
          id: true,
          name: true,
          logoUrl: true,
          coverUrl: true,
          isOpen: true,
          ratingAvg: true,
          deliveryFee: true,
        },
      },
    },
  });
  return favorites.map((f) => f.restaurant);
}

export async function addFavorite(userId: string, restaurantId: string) {
  const restaurant = await prisma.restaurant.findFirst({
    where: { id: restaurantId, approvalStatus: 'APPROVED' },
  });
  if (!restaurant) {
    throw new AppError(404, 'Restaurant not found', 'RESTAURANT_NOT_FOUND');
  }
  await prisma.favorite.upsert({
    where: { userId_restaurantId: { userId, restaurantId } },
    update: {},
    create: { userId, restaurantId },
  });
}

export async function removeFavorite(userId: string, restaurantId: string) {
  await prisma.favorite.deleteMany({ where: { userId, restaurantId } });
}