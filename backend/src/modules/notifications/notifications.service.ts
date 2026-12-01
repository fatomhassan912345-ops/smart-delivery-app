import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';

// Never let a failed notification break the main action
export async function notify(userId: string, title: string, body: string) {
  try {
    await prisma.notification.create({ data: { userId, title, body } });
  } catch (e) {
    console.error('Failed to create notification', e);
  }
}

export async function listNotifications(userId: string, page: number, limit: number) {
  const where = { userId };
  const [items, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);
  return {
    items,
    unreadCount,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function markRead(userId: string, id: string) {
  const result = await prisma.notification.updateMany({
    where: { id, userId },
    data: { isRead: true },
  });
  if (result.count === 0) {
    throw new AppError(404, 'Notification not found', 'NOTIFICATION_NOT_FOUND');
  }
}

export async function markAllRead(userId: string) {
  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
}