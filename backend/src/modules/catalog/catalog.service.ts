import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import type { ListRestaurantsQuery } from './catalog.schemas';

const restaurantCardSelect = {
    id: true,
    name: true,
    description: true,
    logoUrl: true,
    coverUrl: true,
    isOpen: true,
    ratingAvg: true,
    deliveryFee: true,
    category: { select: { id: true, nameAr: true, nameEn: true } },
} as const;

export function listCategories() {
    return prisma.category.findMany({ orderBy: { nameEn: 'asc' } });
}

export function listBanners() {
    return prisma.banner.findMany({ where: { isActive: true } });
}

export async function listRestaurants(query: ListRestaurantsQuery) {
    const where = {
    approvalStatus: 'APPROVED' as const,
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.search
        ? {
            OR: [
            { name: { contains: query.search, mode: 'insensitive' as const } },
            { description: { contains: query.search, mode: 'insensitive' as const } },
            ],
        }
        : {}),
    };

    const orderBy =
    query.sort === 'newest'
        ? { createdAt: 'desc' as const }
        : query.sort === 'delivery_fee'
        ? { deliveryFee: 'asc' as const }
        : { ratingAvg: 'desc' as const };

    const [items, total] = await Promise.all([
    prisma.restaurant.findMany({
        where,
        orderBy,
      skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: restaurantCardSelect,
    }),
    prisma.restaurant.count({ where }),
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

export async function getRestaurant(id: string) {
    const restaurant = await prisma.restaurant.findFirst({
    where: { id, approvalStatus: 'APPROVED' },
    select: {
        ...restaurantCardSelect,
        lat: true,
        lng: true,
        workingHours: { orderBy: { dayOfWeek: 'asc' } },
    },
    });
    if (!restaurant) {
    throw new AppError(404, 'Restaurant not found', 'RESTAURANT_NOT_FOUND');
    }
    return restaurant;
}

export async function getRestaurantMenu(id: string) {
    const restaurant = await prisma.restaurant.findFirst({
    where: { id, approvalStatus: 'APPROVED' },
    select: { id: true },
    });
    if (!restaurant) {
    throw new AppError(404, 'Restaurant not found', 'RESTAURANT_NOT_FOUND');
    }

    return prisma.menuSection.findMany({
    where: { restaurantId: id },
    orderBy: { sortOrder: 'asc' },
    include: {
        items: {
        orderBy: { name: 'asc' },
        include: { extras: true },
        },
    },
    });
}

export async function getMenuItem(id: string) {
    const item = await prisma.menuItem.findFirst({
    where: { id, restaurant: { approvalStatus: 'APPROVED' } },
    include: {
        extras: true,
        restaurant: { select: { id: true, name: true } },
    },
    });
    if (!item) {
    throw new AppError(404, 'Menu item not found', 'ITEM_NOT_FOUND');
    }
    return item;
}