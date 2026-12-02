import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { restaurantTransitions } from '../../lib/order-flow';
import type { OrderStatusValue } from '../../lib/order-flow';
import type {
  CreateItemInput,
  CreateSectionInput,
  RestaurantOrdersQuery,
  UpdateItemInput,
} from './restaurant.schemas';
import { notify } from '../notifications/notifications.service';
import { emitToDrivers, emitToUser } from '../../lib/realtime';
const orderDetailsInclude = {
  customer: { select: { fullName: true, phone: true } },
  address: true,
  items: {
    include: {
      menuItem: { select: { name: true } },
      extras: { include: { extra: { select: { name: true } } } },
    },
  },
  statusHistory: { orderBy: { changedAt: 'asc' as const } },
} as const;

export function listMyRestaurants(ownerId: string) {
  return prisma.restaurant.findMany({
    where: { ownerId },
    select: {
      id: true,
      name: true,
      isOpen: true,
      approvalStatus: true,
      ratingAvg: true,
    },
  });
}

export async function setOpen(ownerId: string, restaurantId: string, isOpen: boolean) {
  const restaurant = await prisma.restaurant.findFirst({
    where: { id: restaurantId, ownerId },
  });
  if (!restaurant) {
    throw new AppError(404, 'Restaurant not found', 'RESTAURANT_NOT_FOUND');
  }
  return prisma.restaurant.update({
    where: { id: restaurantId },
    data: { isOpen },
    select: { id: true, name: true, isOpen: true },
  });
}

export async function listOrders(ownerId: string, query: RestaurantOrdersQuery) {
  const where = {
    restaurant: { ownerId },
    ...(query.status ? { status: query.status } : {}),
    ...(query.restaurantId ? { restaurantId: query.restaurantId } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      include: {
        customer: { select: { fullName: true, phone: true } },
        restaurant: { select: { id: true, name: true } },
        _count: { select: { items: true } },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export async function getOrder(ownerId: string, id: string) {
  const order = await prisma.order.findFirst({
    where: { id, restaurant: { ownerId } },
    include: orderDetailsInclude,
  });
  if (!order) {
    throw new AppError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }
  return order;
}

export async function updateOrderStatus(ownerId: string, id: string, next: OrderStatusValue) {
  const order = await prisma.order.findFirst({
    where: { id, restaurant: { ownerId } },
  });
  if (!order) {
    throw new AppError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }

  const allowed = restaurantTransitions[order.status as OrderStatusValue] ?? [];
  if (!allowed.includes(next)) {
    throw new AppError(
      409,
      `Cannot change order from ${order.status} to ${next}`,
      'INVALID_TRANSITION',
    );
  }

  await prisma.$transaction(async (tx) => {
    const updated = await tx.order.updateMany({
      where: { id, status: order.status },
      data: { status: next },
    });
    if (updated.count === 0) {
      throw new AppError(409, 'Order status changed, please refresh', 'STATUS_CONFLICT');
    }
    await tx.orderStatusHistory.create({ data: { orderId: id, status: next } });

    if (next === 'REJECTED' && order.paymentMethod === 'WALLET') {
      const wallet = await tx.wallet.findUnique({ where: { userId: order.customerId } });
      if (wallet) {
        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: { increment: order.total } },
        });
        await tx.walletTransaction.create({
          data: { walletId: wallet.id, type: 'REFUND', amount: order.total },
        });
      }
    }
  });
  const messages: Record<string, string> = {
    ACCEPTED: 'Your order was accepted by the restaurant',
    PREPARING: 'Your order is being prepared',
    READY: 'Your order is ready and waiting for a driver',
    REJECTED: 'Sorry, the restaurant could not accept your order',
  };
  await notify(order.customerId, 'Order update', messages[next] ?? 'Your order was updated'); 
  emitToUser(order.customerId, 'order:status-changed', { orderId: id, status: next });
  if (next === 'READY') {
    emitToDrivers('order:available', { orderId: id });
  }
  return getOrder(ownerId, id);
}

export async function getStats(ownerId: string) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const todayWhere = { restaurant: { ownerId }, createdAt: { gte: start } };

  const [byStatus, delivered] = await Promise.all([
    prisma.order.groupBy({
      by: ['status'],
      where: todayWhere,
      _count: { _all: true },
    }),
    prisma.order.aggregate({
      where: { ...todayWhere, status: 'DELIVERED' },
      _sum: { subtotal: true },
      _count: { _all: true },
    }),
  ]);

  return {
    today: {
      ordersByStatus: byStatus.map((s) => ({ status: s.status, count: s._count._all })),
      deliveredOrders: delivered._count._all,
      revenue: delivered._sum.subtotal ?? 0,
    },
  };
}

// ---------- Menu management ----------
export async function createSection(
  ownerId: string,
  restaurantId: string,
  input: CreateSectionInput,
) {
  const restaurant = await prisma.restaurant.findFirst({
    where: { id: restaurantId, ownerId },
  });
  if (!restaurant) {
    throw new AppError(404, 'Restaurant not found', 'RESTAURANT_NOT_FOUND');
  }
  return prisma.menuSection.create({
    data: { restaurantId, name: input.name, sortOrder: input.sortOrder },
  });
}

export async function createItem(ownerId: string, input: CreateItemInput) {
  const section = await prisma.menuSection.findFirst({
    where: { id: input.sectionId, restaurant: { ownerId } },
  });
  if (!section) {
    throw new AppError(404, 'Section not found', 'SECTION_NOT_FOUND');
  }
  return prisma.menuItem.create({
    data: {
      sectionId: section.id,
      restaurantId: section.restaurantId,
      name: input.name,
      description: input.description,
      price: input.price,
      imageUrl: input.imageUrl,
      extras: { create: input.extras },
    },
    include: { extras: true },
  });
}

export async function updateItem(ownerId: string, id: string, input: UpdateItemInput) {
  const item = await prisma.menuItem.findFirst({
    where: { id, restaurant: { ownerId } },
  });
  if (!item) {
    throw new AppError(404, 'Menu item not found', 'ITEM_NOT_FOUND');
  }
  return prisma.menuItem.update({
    where: { id },
    data: input,
    include: { extras: true },
  });
}

export async function deleteItem(ownerId: string, id: string) {
  const item = await prisma.menuItem.findFirst({
    where: { id, restaurant: { ownerId } },
  });
  if (!item) {
    throw new AppError(404, 'Menu item not found', 'ITEM_NOT_FOUND');
  }

  try {
    await prisma.menuItem.delete({ where: { id } });
    return { archived: false };
  } catch (e) {
    // The item exists in old orders, so hide it instead of deleting it
    if ((e as { code?: string }).code === 'P2003') {
      await prisma.menuItem.update({ where: { id }, data: { isAvailable: false } });
      return { archived: true };
    }
    throw e;
  }
}