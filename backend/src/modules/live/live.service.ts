import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { emitToUser } from '../../lib/realtime';

async function loadChatOrder(userId: string, orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, status: true, customerId: true, driverId: true },
  });
  if (!order || (order.customerId !== userId && order.driverId !== userId)) {
    throw new AppError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }
  return order;
}

export async function listMessages(userId: string, orderId: string) {
  await loadChatOrder(userId, orderId);
  return prisma.message.findMany({
    where: { orderId },
    orderBy: { sentAt: 'asc' },
    include: { sender: { select: { id: true, fullName: true, role: true } } },
  });
}

export async function sendMessage(userId: string, orderId: string, body: string) {
  const order = await loadChatOrder(userId, orderId);

  if (!order.driverId) {
    throw new AppError(409, 'Chat opens when a driver accepts the order', 'CHAT_NOT_AVAILABLE');
  }
  if (!['READY', 'PICKED_UP', 'ON_THE_WAY'].includes(order.status)) {
    throw new AppError(409, 'Chat is closed for this order', 'CHAT_CLOSED');
  }

  const message = await prisma.message.create({
    data: { orderId, senderId: userId, body },
    include: { sender: { select: { id: true, fullName: true, role: true } } },
  });

  const recipientId = userId === order.customerId ? order.driverId : order.customerId;
  emitToUser(recipientId, 'chat:message', message);
  return message;
}

export async function getTracking(customerId: string, orderId: string) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, customerId },
    select: {
      id: true,
      status: true,
      driverId: true,
      restaurant: { select: { name: true, lat: true, lng: true } },
      address: { select: { street: true, lat: true, lng: true } },
    },
  });
  if (!order) {
    throw new AppError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }

  const driver = order.driverId
    ? await prisma.driverProfile.findUnique({
        where: { userId: order.driverId },
        select: {
          lat: true,
          lng: true,
          vehicleType: true,
          ratingAvg: true,
          user: { select: { fullName: true, phone: true, avatarUrl: true } },
        },
      })
    : null;

  return {
    orderId: order.id,
    status: order.status,
    restaurant: order.restaurant,
    destination: order.address,
    driver,
  };
}