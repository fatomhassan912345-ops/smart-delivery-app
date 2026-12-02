import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { notify } from '../notifications/notifications.service';

export function createTicket(userId: string, subject: string, message: string) {
  return prisma.supportTicket.create({ data: { userId, subject, message } });
}

export function listMyTickets(userId: string) {
  return prisma.supportTicket.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function adminListTickets(
  status: 'OPEN' | 'IN_PROGRESS' | 'CLOSED' | undefined,
  page: number,
  limit: number,
) {
  const where = status ? { status } : {};
  const [items, total] = await Promise.all([
    prisma.supportTicket.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: { user: { select: { fullName: true, email: true, role: true } } },
    }),
    prisma.supportTicket.count({ where }),
  ]);
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function adminUpdateTicket(id: string, status: 'OPEN' | 'IN_PROGRESS' | 'CLOSED') {
  const ticket = await prisma.supportTicket.findUnique({ where: { id } });
  if (!ticket) {
    throw new AppError(404, 'Ticket not found', 'TICKET_NOT_FOUND');
  }
  const updated = await prisma.supportTicket.update({ where: { id }, data: { status } });
  await notify(ticket.userId, 'Support ticket', `Your ticket "${ticket.subject}" is now ${status}`);
  return updated;
}