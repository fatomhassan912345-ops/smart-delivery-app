import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import type { UpdateProfileInput } from './users.schemas';

const publicUserSelect = {
    id: true,
    role: true,
    fullName: true,
    email: true,
    phone: true,
    avatarUrl: true,
    language: true,
    referralCode: true,
    createdAt: true,
} as const;

export async function getMe(userId: string) {
    const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
        ...publicUserSelect,
        wallet: { select: { balance: true, loyaltyPoints: true } },
    },
    });
    if (!user) {
    throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
    }
    return user;
}

export async function updateMe(userId: string, input: UpdateProfileInput) {
    if (input.phone) {
    const taken = await prisma.user.findFirst({
        where: { phone: input.phone, NOT: { id: userId } },
    });
    if (taken) {
        throw new AppError(409, 'Phone is already used by another account', 'PHONE_EXISTS');
    }
    }

    return prisma.user.update({
    where: { id: userId },
    data: input,
    select: publicUserSelect,
    });
}