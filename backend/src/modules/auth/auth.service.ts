import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import {
    signAccessToken,
    signRefreshToken,
    verifyRefreshToken,
} from '../../lib/jwt';
import type { Role, TokenPayload } from '../../lib/jwt';
import type { LoginInput, RegisterInput } from './auth.schemas';

function generateReferralCode(): string {
    return randomBytes(4).toString('hex').toUpperCase();
}

function issueTokens(userId: string, role: Role) {
    const payload: TokenPayload = { sub: userId, role };
    return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
    };
}

function toPublicUser(user: {
    id: string;
    role: Role;
    fullName: string;
    email: string;
    phone: string;
    avatarUrl: string | null;
    language: string;
    referralCode: string;
    createdAt: Date;
}) {
    const { id, role, fullName, email, phone, avatarUrl, language, referralCode, createdAt } = user;
    return { id, role, fullName, email, phone, avatarUrl, language, referralCode, createdAt };
}

export async function register(input: RegisterInput) {
    const existing = await prisma.user.findFirst({
    where: { OR: [{ email: input.email }, { phone: input.phone }] },
    });
    if (existing) {
    throw new AppError(409, 'Email or phone is already registered', 'USER_EXISTS');
    }

    let referredById: string | undefined;
    if (input.referralCode) {
    const referrer = await prisma.user.findUnique({
        where: { referralCode: input.referralCode.toUpperCase() },
    });
    if (!referrer) {
        throw new AppError(400, 'Invalid referral code', 'INVALID_REFERRAL');
    }
    referredById = referrer.id;
    }

    const passwordHash = await bcrypt.hash(input.password, 12);

    const user = await prisma.user.create({
    data: {
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        passwordHash,
        role: input.role,
        referralCode: generateReferralCode(),
        referredById,
        wallet: { create: {} },
    },
    });

    return { user: toPublicUser(user), ...issueTokens(user.id, user.role) };
}

export async function login(input: LoginInput) {
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    const passwordMatches = user
    ? await bcrypt.compare(input.password, user.passwordHash)
    : false;

    if (!user || !passwordMatches) {
    throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }
    if (!user.isActive) {
    throw new AppError(403, 'This account is suspended', 'ACCOUNT_SUSPENDED');
    }

    return { user: toPublicUser(user), ...issueTokens(user.id, user.role) };
}

export async function refresh(refreshToken: string) {
    let payload: TokenPayload;
    try {
    payload = verifyRefreshToken(refreshToken);
    } catch {
    throw new AppError(401, 'Invalid or expired refresh token', 'INVALID_TOKEN');
    }

    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || !user.isActive) {
    throw new AppError(401, 'Invalid or expired refresh token', 'INVALID_TOKEN');
    }

    return issueTokens(user.id, user.role);
}