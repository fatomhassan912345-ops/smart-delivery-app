import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import type { CreateReviewInput } from './reviews.schemas';

const round1 = (n: number) => Math.round(n * 10) / 10;

export async function createReview(customerId: string, orderId: string, input: CreateReviewInput) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, customerId },
    include: { review: true },
  });
  if (!order) {
    throw new AppError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }
  if (order.status !== 'DELIVERED') {
    throw new AppError(409, 'You can only review delivered orders', 'ORDER_NOT_DELIVERED');
  }
  if (order.review) {
    throw new AppError(409, 'You already reviewed this order', 'ALREADY_REVIEWED');
  }

  const driverRating = order.driverId ? input.driverRating : undefined;

  try {
    return await prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: {
          orderId,
          restaurantRating: input.restaurantRating,
          driverRating,
          comment: input.comment,
        },
      });

      const restaurantAvg = await tx.review.aggregate({
        where: { order: { restaurantId: order.restaurantId } },
        _avg: { restaurantRating: true },
      });
      await tx.restaurant.update({
        where: { id: order.restaurantId },
        data: { ratingAvg: round1(restaurantAvg._avg.restaurantRating ?? 0) },
      });

      if (order.driverId && driverRating) {
        const driverAvg = await tx.review.aggregate({
          where: { order: { driverId: order.driverId }, driverRating: { not: null } },
          _avg: { driverRating: true },
        });
        await tx.driverProfile.update({
          where: { userId: order.driverId },
          data: { ratingAvg: round1(driverAvg._avg.driverRating ?? 0) },
        });
      }

      return review;
    });
  } catch (e) {
    if ((e as { code?: string }).code === 'P2002') {
      throw new AppError(409, 'You already reviewed this order', 'ALREADY_REVIEWED');
    }
    throw e;
  }
}

function firstName(fullName: string) {
  return fullName.split(' ')[0];
}

export async function listRestaurantReviews(restaurantId: string, page: number, limit: number) {
  const where = { order: { restaurantId } };
  const [rows, total] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: { order: { select: { customer: { select: { fullName: true } } } } },
    }),
    prisma.review.count({ where }),
  ]);

  const items = rows.map((r) => ({
    id: r.id,
    rating: r.restaurantRating,
    comment: r.comment,
    createdAt: r.createdAt,
    customerName: firstName(r.order.customer.fullName),
  }));
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function listOwnerReviews(ownerId: string, page: number, limit: number) {
  const where = { order: { restaurant: { ownerId } } };
  const [rows, total] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        order: {
          select: {
            restaurant: { select: { name: true } },
            customer: { select: { fullName: true } },
          },
        },
      },
    }),
    prisma.review.count({ where }),
  ]);

  const items = rows.map((r) => ({
    id: r.id,
    restaurant: r.order.restaurant.name,
    rating: r.restaurantRating,
    comment: r.comment,
    createdAt: r.createdAt,
    customerName: firstName(r.order.customer.fullName),
  }));
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}