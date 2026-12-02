import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';

const POINTS_PER_CURRENCY_UNIT = 10; // 10 points = 1 EGP

async function getOrCreateWallet(userId: string) {
  const wallet = await prisma.wallet.findUnique({ where: { userId } });
  return wallet ?? prisma.wallet.create({ data: { userId } });
}

export async function getWallet(userId: string) {
  const wallet = await getOrCreateWallet(userId);
  return { balance: wallet.balance, loyaltyPoints: wallet.loyaltyPoints };
}

export async function listTransactions(userId: string, page: number, limit: number) {
  const wallet = await getOrCreateWallet(userId);
  const where = { walletId: wallet.id };
  const [items, total] = await Promise.all([
    prisma.walletTransaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.walletTransaction.count({ where }),
  ]);
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

// Demo top-up (a real payment gateway would confirm the payment first)
export async function topup(userId: string, amount: number) {
  const wallet = await getOrCreateWallet(userId);
  return prisma.$transaction(async (tx) => {
    const updated = await tx.wallet.update({
      where: { id: wallet.id },
      data: { balance: { increment: amount } },
    });
    await tx.walletTransaction.create({
      data: { walletId: wallet.id, type: 'TOPUP', amount },
    });
    return { balance: updated.balance, loyaltyPoints: updated.loyaltyPoints };
  });
}

export async function withdraw(userId: string, amount: number) {
  const wallet = await getOrCreateWallet(userId);
  return prisma.$transaction(async (tx) => {
    const result = await tx.wallet.updateMany({
      where: { id: wallet.id, balance: { gte: amount } },
      data: { balance: { decrement: amount } },
    });
    if (result.count === 0) {
      throw new AppError(400, 'Insufficient balance', 'INSUFFICIENT_BALANCE');
    }
    await tx.walletTransaction.create({
      data: { walletId: wallet.id, type: 'WITHDRAWAL', amount },
    });
    const updated = await tx.wallet.findUniqueOrThrow({ where: { id: wallet.id } });
    return { balance: updated.balance, loyaltyPoints: updated.loyaltyPoints };
  });
}

export async function redeemPoints(userId: string, points: number) {
  const wallet = await getOrCreateWallet(userId);
  const amount = Math.round((points / POINTS_PER_CURRENCY_UNIT) * 100) / 100;

  return prisma.$transaction(async (tx) => {
    const result = await tx.wallet.updateMany({
      where: { id: wallet.id, loyaltyPoints: { gte: points } },
      data: { loyaltyPoints: { decrement: points }, balance: { increment: amount } },
    });
    if (result.count === 0) {
      throw new AppError(400, 'Not enough loyalty points', 'INSUFFICIENT_POINTS');
    }
    await tx.walletTransaction.create({
      data: { walletId: wallet.id, type: 'TOPUP', amount },
    });
    const updated = await tx.wallet.findUniqueOrThrow({ where: { id: wallet.id } });
    return { balance: updated.balance, loyaltyPoints: updated.loyaltyPoints };
  });
}