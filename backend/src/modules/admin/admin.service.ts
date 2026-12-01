import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { notify } from '../notifications/notifications.service';
import type {
  AdminOrdersQuery,
  AdminUsersQuery,
  BannerInput,
  CategoryInput,
  CouponInput,
  UpdateBannerInput,
  UpdateCategoryInput,
  UpdateCouponInput,
} from './admin.schemas';

function paginated<T>(items: T[], total: number, page: number, limit: number) {
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

function handlePrismaError(e: unknown, notFoundMessage: string): never {
  const code = (e as { code?: string }).code;
  if (code === 'P2025') throw new AppError(404, notFoundMessage, 'NOT_FOUND');
  if (code === 'P2002') throw new AppError(409, 'This record already exists', 'ALREADY_EXISTS');
  if (code === 'P2003') throw new AppError(409, 'This record is in use', 'IN_USE');
  throw e;
}

const userSelect = {
  id: true,
  role: true,
  fullName: true,
  email: true,
  phone: true,
  isActive: true,
  createdAt: true,
} as const;

// ---------- Stats ----------
export async function getStats() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const [usersByRole, ordersToday, ordersTotal, delivered, pendingRestaurants, pendingDrivers] =
    await Promise.all([
      prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
      prisma.order.count({ where: { createdAt: { gte: start } } }),
      prisma.order.count(),
      prisma.order.aggregate({
        where: { status: 'DELIVERED' },
        _sum: { total: true },
        _count: { _all: true },
      }),
      prisma.restaurant.count({ where: { approvalStatus: 'PENDING' } }),
      prisma.driverProfile.count({ where: { approvalStatus: 'PENDING' } }),
    ]);

  return {
    users: usersByRole.map((u) => ({ role: u.role, count: u._count._all })),
    orders: {
      today: ordersToday,
      total: ordersTotal,
      delivered: delivered._count._all,
      revenue: delivered._sum.total ?? 0,
    },
    pendingApplications: { restaurants: pendingRestaurants, drivers: pendingDrivers },
  };
}

// ---------- Users ----------
export async function listUsers(query: AdminUsersQuery) {
  const where = {
    ...(query.role ? { role: query.role } : {}),
    ...(query.search
      ? {
          OR: [
            { fullName: { contains: query.search, mode: 'insensitive' as const } },
            { email: { contains: query.search, mode: 'insensitive' as const } },
            { phone: { contains: query.search } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: userSelect,
    }),
    prisma.user.count({ where }),
  ]);
  return paginated(items, total, query.page, query.limit);
}

export async function setUserStatus(adminId: string, id: string, isActive: boolean) {
  if (id === adminId) {
    throw new AppError(400, 'You cannot change your own status', 'SELF_UPDATE');
  }
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
  }
  if (user.role === 'ADMIN') {
    throw new AppError(403, 'You cannot change another admin', 'FORBIDDEN');
  }
  return prisma.user.update({ where: { id }, data: { isActive }, select: userSelect });
}

// ---------- Applications ----------
export function listApplications(type: 'restaurant' | 'driver', status: 'PENDING' | 'APPROVED' | 'REJECTED') {
  if (type === 'restaurant') {
    return prisma.restaurant.findMany({
      where: { approvalStatus: status },
      orderBy: { createdAt: 'desc' },
      include: {
        owner: { select: { fullName: true, email: true, phone: true } },
        category: { select: { nameEn: true, nameAr: true } },
      },
    });
  }
  return prisma.driverProfile.findMany({
    where: { approvalStatus: status },
    include: { user: { select: { fullName: true, email: true, phone: true } } },
  });
}

export async function decideApplication(
  type: 'restaurant' | 'driver',
  id: string,
  status: 'APPROVED' | 'REJECTED',
) {
  if (type === 'restaurant') {
    const restaurant = await prisma.restaurant.findUnique({ where: { id } });
    if (!restaurant) {
      throw new AppError(404, 'Application not found', 'APPLICATION_NOT_FOUND');
    }
    if (restaurant.approvalStatus !== 'PENDING') {
      throw new AppError(409, 'This application was already reviewed', 'ALREADY_REVIEWED');
    }
    const updated = await prisma.restaurant.update({
      where: { id },
      data: { approvalStatus: status },
      select: { id: true, name: true, approvalStatus: true },
    });
    await notify(
      restaurant.ownerId,
      'Restaurant application',
      status === 'APPROVED'
        ? `Your restaurant "${restaurant.name}" was approved. You can start receiving orders!`
        : `Your restaurant "${restaurant.name}" application was rejected.`,
    );
    return updated;
  }

  const profile = await prisma.driverProfile.findUnique({ where: { id } });
  if (!profile) {
    throw new AppError(404, 'Application not found', 'APPLICATION_NOT_FOUND');
  }
  if (profile.approvalStatus !== 'PENDING') {
    throw new AppError(409, 'This application was already reviewed', 'ALREADY_REVIEWED');
  }
  const updated = await prisma.driverProfile.update({
    where: { id },
    data: { approvalStatus: status },
    select: { id: true, approvalStatus: true },
  });
  await notify(
    profile.userId,
    'Driver application',
    status === 'APPROVED'
      ? 'Your driver application was approved. Go online to start delivering!'
      : 'Your driver application was rejected.',
  );
  return updated;
}

// ---------- Orders ----------
export async function listOrders(query: AdminOrdersQuery) {
  const where = query.status ? { status: query.status } : {};
  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      include: {
        customer: { select: { fullName: true } },
        restaurant: { select: { name: true } },
        driver: { select: { fullName: true } },
      },
    }),
    prisma.order.count({ where }),
  ]);
  return paginated(items, total, query.page, query.limit);
}

// ---------- Categories ----------
export function createCategory(input: CategoryInput) {
  return prisma.category.create({ data: input });
}

export function updateCategory(id: string, input: UpdateCategoryInput) {
  return prisma.category
    .update({ where: { id }, data: input })
    .catch((e) => handlePrismaError(e, 'Category not found'));
}

export async function deleteCategory(id: string) {
  await prisma.category
    .delete({ where: { id } })
    .catch((e) => handlePrismaError(e, 'Category not found'));
}

// ---------- Coupons ----------
export function listCoupons() {
  return prisma.coupon.findMany({ orderBy: { code: 'asc' } });
}

export async function createCoupon(input: CouponInput) {
  if (input.restaurantId) {
    const restaurant = await prisma.restaurant.findUnique({ where: { id: input.restaurantId } });
    if (!restaurant) {
      throw new AppError(404, 'Restaurant not found', 'RESTAURANT_NOT_FOUND');
    }
  }
  return prisma.coupon.create({ data: input }).catch((e) => handlePrismaError(e, 'Not found'));
}

export function updateCoupon(id: string, input: UpdateCouponInput) {
  return prisma.coupon
    .update({ where: { id }, data: input })
    .catch((e) => handlePrismaError(e, 'Coupon not found'));
}

// ---------- Banners ----------
export function listBanners() {
  return prisma.banner.findMany();
}

export function createBanner(input: BannerInput) {
  return prisma.banner.create({ data: input });
}

export function updateBanner(id: string, input: UpdateBannerInput) {
  return prisma.banner
    .update({ where: { id }, data: input })
    .catch((e) => handlePrismaError(e, 'Banner not found'));
}

export async function deleteBanner(id: string) {
  await prisma.banner
    .delete({ where: { id } })
    .catch((e) => handlePrismaError(e, 'Banner not found'));
}