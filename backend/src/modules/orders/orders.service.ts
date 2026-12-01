import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import type { CreateOrderInput, ListOrdersQuery } from './orders.schemas';

const round2 = (n: number) => Math.round(n * 100) / 100;

const orderDetailsInclude = {
  restaurant: { select: { id: true, name: true, logoUrl: true } },
  address: true,
  driver: { select: { id: true, fullName: true, phone: true, avatarUrl: true } },
  items: {
    include: {
      menuItem: { select: { name: true, imageUrl: true } },
      extras: { include: { extra: { select: { name: true } } } },
    },
  },
  statusHistory: { orderBy: { changedAt: 'asc' as const } },
  review: true,
} as const;

async function resolveCoupon(code: string, restaurantId: string, subtotal: number) {
  const coupon = await prisma.coupon.findUnique({ where: { code: code.toUpperCase() } });
  const now = new Date();

  if (
    !coupon ||
    !coupon.isActive ||
    (coupon.expiresAt && coupon.expiresAt < now) ||
    (coupon.restaurantId && coupon.restaurantId !== restaurantId)
  ) {
    throw new AppError(400, 'Invalid or expired coupon', 'INVALID_COUPON');
  }
  if (subtotal < Number(coupon.minOrder)) {
    throw new AppError(
      400,
      `Minimum order for this coupon is ${coupon.minOrder}`,
      'COUPON_MIN_ORDER',
    );
  }

  const value = Number(coupon.discountValue);
  const raw = coupon.discountType === 'PERCENT' ? (subtotal * value) / 100 : value;
  const discount = round2(Math.min(raw, subtotal));
  return { coupon, discount };
}

export async function validateCoupon(code: string, restaurantId: string, subtotal: number) {
  const { coupon, discount } = await resolveCoupon(code, restaurantId, subtotal);
  return { code: coupon.code, discountType: coupon.discountType, discount };
}

export async function createOrder(customerId: string, input: CreateOrderInput) {
  const restaurant = await prisma.restaurant.findFirst({
    where: { id: input.restaurantId, approvalStatus: 'APPROVED' },
  });
  if (!restaurant) {
    throw new AppError(404, 'Restaurant not found', 'RESTAURANT_NOT_FOUND');
  }
  if (!restaurant.isOpen && !input.scheduledAt) {
    throw new AppError(400, 'Restaurant is currently closed', 'RESTAURANT_CLOSED');
  }

  const address = await prisma.address.findFirst({
    where: { id: input.addressId, userId: customerId },
  });
  if (!address) {
    throw new AppError(404, 'Address not found', 'ADDRESS_NOT_FOUND');
  }

  const itemIds = [...new Set(input.items.map((i) => i.menuItemId))];
  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: itemIds }, restaurantId: restaurant.id, isAvailable: true },
    include: { extras: true },
  });
  const byId = new Map(menuItems.map((m) => [m.id, m]));

  let subtotal = 0;
  const orderItems = input.items.map((line) => {
    const menuItem = byId.get(line.menuItemId);
    if (!menuItem) {
      throw new AppError(400, 'One or more items are unavailable', 'ITEM_UNAVAILABLE');
    }
    const extras = line.extraIds.map((extraId) => {
      const extra = menuItem.extras.find((e) => e.id === extraId);
      if (!extra) {
        throw new AppError(400, 'Invalid extra for this item', 'INVALID_EXTRA');
      }
      return { extraId: extra.id, price: Number(extra.price) };
    });
    const unitPrice = Number(menuItem.price);
    const extrasTotal = extras.reduce((sum, e) => sum + e.price, 0);
    subtotal += (unitPrice + extrasTotal) * line.quantity;
    return {
      menuItemId: menuItem.id,
      quantity: line.quantity,
      unitPrice,
      extras: { create: extras },
    };
  });
  subtotal = round2(subtotal);

  let discount = 0;
  let couponId: string | undefined;
  if (input.couponCode) {
    const resolved = await resolveCoupon(input.couponCode, restaurant.id, subtotal);
    discount = resolved.discount;
    couponId = resolved.coupon.id;
  }

  const deliveryFee = Number(restaurant.deliveryFee);
  const total = round2(subtotal + deliveryFee - discount);

  return prisma.$transaction(async (tx) => {
    if (input.paymentMethod === 'WALLET') {
      const wallet = await tx.wallet.findUnique({ where: { userId: customerId } });
      if (!wallet) {
        throw new AppError(400, 'Wallet not found', 'WALLET_NOT_FOUND');
      }
      const updated = await tx.wallet.updateMany({
        where: { id: wallet.id, balance: { gte: total } },
        data: { balance: { decrement: total } },
      });
      if (updated.count === 0) {
        throw new AppError(400, 'Insufficient wallet balance', 'INSUFFICIENT_BALANCE');
      }
      await tx.walletTransaction.create({
        data: { walletId: wallet.id, type: 'PAYMENT', amount: total },
      });
    }

    return tx.order.create({
      data: {
        customerId,
        restaurantId: restaurant.id,
        addressId: address.id,
        couponId,
        paymentMethod: input.paymentMethod,
        subtotal,
        deliveryFee,
        discount,
        total,
        notes: input.notes,
        scheduledAt: input.scheduledAt,
        items: { create: orderItems },
        statusHistory: { create: { status: 'PENDING' } },
      },
      include: orderDetailsInclude,
    });
  });
}

export async function listOrders(customerId: string, query: ListOrdersQuery) {
  const where = { customerId };
  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      include: {
        restaurant: { select: { id: true, name: true, logoUrl: true } },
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

export async function getOrder(customerId: string, id: string) {
  const order = await prisma.order.findFirst({
    where: { id, customerId },
    include: orderDetailsInclude,
  });
  if (!order) {
    throw new AppError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }
  return order;
}

export async function cancelOrder(customerId: string, id: string) {
  const order = await prisma.order.findFirst({ where: { id, customerId } });
  if (!order) {
    throw new AppError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }
  if (order.status !== 'PENDING') {
    throw new AppError(409, 'Only pending orders can be cancelled', 'ORDER_NOT_CANCELLABLE');
  }

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        statusHistory: { create: { status: 'CANCELLED' } },
      },
    });

    if (order.paymentMethod === 'WALLET') {
      const wallet = await tx.wallet.findUnique({ where: { userId: customerId } });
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

  return getOrder(customerId, id);
}