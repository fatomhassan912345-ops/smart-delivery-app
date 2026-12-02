import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { driverTransitions } from '../../lib/order-flow';
import type { OrderStatusValue } from '../../lib/order-flow';
import { notify } from '../notifications/notifications.service';
import { emitToUser } from '../../lib/realtime';

const ACTIVE_STATUSES = ['READY', 'PICKED_UP', 'ON_THE_WAY'] as const;

const driverOrderInclude = {
  restaurant: { select: { id: true, name: true, logoUrl: true, lat: true, lng: true } },
  address: true,
  customer: { select: { fullName: true, phone: true } },
  items: { include: { menuItem: { select: { name: true } } } },
} as const;

async function requireDriver(userId: string) {
  const profile = await prisma.driverProfile.findUnique({ where: { userId } });
  if (!profile) {
    throw new AppError(403, 'Driver profile not found', 'NO_DRIVER_PROFILE');
  }
  if (profile.approvalStatus !== 'APPROVED') {
    throw new AppError(403, 'Your driver account is not approved yet', 'DRIVER_NOT_APPROVED');
  }
  return profile;
}

export async function getMe(userId: string) {
  const profile = await prisma.driverProfile.findUnique({
    where: { userId },
    include: { user: { select: { fullName: true, phone: true, avatarUrl: true } } },
  });
  if (!profile) {
    throw new AppError(404, 'Driver profile not found', 'NO_DRIVER_PROFILE');
  }
  const deliveries = await prisma.order.count({
    where: { driverId: userId, status: 'DELIVERED' },
  });
  return { ...profile, deliveries };
}

export async function setAvailability(userId: string, isOnline: boolean) {
  await requireDriver(userId);
  return prisma.driverProfile.update({
    where: { userId },
    data: { isOnline },
    select: { isOnline: true },
  });
}

export async function updateLocation(userId: string, lat: number, lng: number) {
  await requireDriver(userId);
  await prisma.driverProfile.update({ where: { userId }, data: { lat, lng } });

  const current = await getCurrentOrder(userId);
  if (current && current.status !== 'READY') {
    emitToUser(current.customerId, 'driver:location-updated', {
      orderId: current.id,
      lat,
      lng,
    });
  }
}

export async function listAvailableOrders(userId: string) {
  const profile = await requireDriver(userId);
  if (!profile.isOnline) {
    throw new AppError(400, 'Go online to see available orders', 'DRIVER_OFFLINE');
  }
  return prisma.order.findMany({
    where: { status: 'READY', driverId: null },
    orderBy: { createdAt: 'asc' },
    take: 20,
    include: driverOrderInclude,
  });
}

export async function getCurrentOrder(userId: string) {
  return prisma.order.findFirst({
    where: { driverId: userId, status: { in: [...ACTIVE_STATUSES] } },
    include: driverOrderInclude,
  });
}

async function getDriverOrder(userId: string, id: string) {
  const order = await prisma.order.findFirst({
    where: { id, driverId: userId },
    include: driverOrderInclude,
  });
  if (!order) {
    throw new AppError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }
  return order;
}

export async function acceptOrder(userId: string, id: string) {
  const profile = await requireDriver(userId);
  if (!profile.isOnline) {
    throw new AppError(400, 'Go online first', 'DRIVER_OFFLINE');
  }

  const current = await getCurrentOrder(userId);
  if (current) {
    throw new AppError(409, 'Finish your current delivery first', 'ALREADY_DELIVERING');
  }

  const claimed = await prisma.order.updateMany({
    where: { id, status: 'READY', driverId: null },
    data: { driverId: userId },
  });
  if (claimed.count === 0) {
    throw new AppError(409, 'This order is no longer available', 'ORDER_TAKEN');
  }
  const accepted = await getDriverOrder(userId, id);
  await notify(accepted.customerId, 'Order update', 'A driver accepted your order');
  emitToUser(accepted.customerId, 'order:status-changed', {
    orderId: id,
    status: accepted.status,
    driverAssigned: true,
  });
  return accepted;
}

export async function updateStatus(userId: string, id: string, next: OrderStatusValue) {
  const order = await prisma.order.findFirst({
    where: { id, driverId: userId },
    include: { restaurant: { select: { ownerId: true } } },
  });
  if (!order) {
    throw new AppError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }

  const allowed = driverTransitions[order.status as OrderStatusValue] ?? [];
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

    if (next === 'DELIVERED') {
      const credit = async (uid: string, amount: number) => {
        let wallet = await tx.wallet.findUnique({ where: { userId: uid } });
        if (!wallet) {
          wallet = await tx.wallet.create({ data: { userId: uid } });
        }
        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: { increment: amount } },
        });
        await tx.walletTransaction.create({
          data: { walletId: wallet.id, type: 'EARNING', amount },
        });
      };

      await credit(userId, Number(order.deliveryFee));
      await credit(order.restaurant.ownerId, Number(order.subtotal));
      await tx.wallet.updateMany({
        where: { userId: order.customerId },
        data: { loyaltyPoints: { increment: Math.floor(Number(order.total) / 10) } },
      });
    }
  });

  const messages: Record<string, string> = {
    PICKED_UP: 'The driver picked up your order',
    ON_THE_WAY: 'Your order is on the way',
    DELIVERED: 'Your order was delivered. Enjoy your meal!',
  };
  await notify(order.customerId, 'Order update', messages[next] ?? 'Your order was updated');
  emitToUser(order.customerId, 'order:status-changed', { orderId: id, status: next });

  return getDriverOrder(userId, id);
}

export async function listHistory(userId: string, page: number, limit: number) {
  const where = { driverId: userId, status: 'DELIVERED' as const };
  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        restaurant: { select: { id: true, name: true } },
        address: { select: { street: true } },
      },
    }),
    prisma.order.count({ where }),
  ]);
  return {
    items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getEarnings(userId: string) {
  const wallet = await prisma.wallet.findUnique({ where: { userId } });
  if (!wallet) {
    return { balance: 0, total: 0, today: 0, transactions: [] };
  }

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const earningWhere = { walletId: wallet.id, type: 'EARNING' as const };

  const [total, today, transactions] = await Promise.all([
    prisma.walletTransaction.aggregate({ where: earningWhere, _sum: { amount: true } }),
    prisma.walletTransaction.aggregate({
      where: { ...earningWhere, createdAt: { gte: start } },
      _sum: { amount: true },
    }),
    prisma.walletTransaction.findMany({
      where: earningWhere,
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
  ]);

  return {
    balance: wallet.balance,
    total: total._sum.amount ?? 0,
    today: today._sum.amount ?? 0,
    transactions,
  };
}