import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { parseOrThrow } from '../../lib/parse';
import { idParamSchema } from '../catalog/catalog.schemas';
import {
  adminOrdersQuery,
  adminUsersQuery,
  applicationParams,
  applicationsQuery,
  bannerSchema,
  categorySchema,
  couponSchema,
  decisionSchema,
  updateBannerSchema,
  updateCategorySchema,
  updateCouponSchema,
  userStatusSchema,
} from './admin.schemas';
import * as service from './admin.service';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/stats', async (_req, res) => {
  const data = await service.getStats();
  res.json({ success: true, data, message: 'OK' });
});

// Users
router.get('/users', async (req, res) => {
  const query = parseOrThrow(adminUsersQuery, req.query);
  const data = await service.listUsers(query);
  res.json({ success: true, data, message: 'OK' });
});

router.patch('/users/:id/status', validate(userStatusSchema), async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.setUserStatus(req.user!.sub, id, req.body.isActive);
  res.json({ success: true, data, message: 'User status updated' });
});

// Applications (restaurants and drivers)
router.get('/applications', async (req, res) => {
  const { type, status } = parseOrThrow(applicationsQuery, req.query);
  const data = await service.listApplications(type, status);
  res.json({ success: true, data, message: 'OK' });
});

router.patch('/applications/:type/:id', validate(decisionSchema), async (req, res) => {
  const { type, id } = parseOrThrow(applicationParams, req.params);
  const data = await service.decideApplication(type, id, req.body.status);
  res.json({ success: true, data, message: 'Application reviewed' });
});

// Orders
router.get('/orders', async (req, res) => {
  const query = parseOrThrow(adminOrdersQuery, req.query);
  const data = await service.listOrders(query);
  res.json({ success: true, data, message: 'OK' });
});

// Categories
router.post('/categories', validate(categorySchema), async (req, res) => {
  const data = await service.createCategory(req.body);
  res.status(201).json({ success: true, data, message: 'Category created' });
});

router.patch('/categories/:id', validate(updateCategorySchema), async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.updateCategory(id, req.body);
  res.json({ success: true, data, message: 'Category updated' });
});

router.delete('/categories/:id', async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  await service.deleteCategory(id);
  res.json({ success: true, data: null, message: 'Category deleted' });
});

// Coupons
router.get('/coupons', async (_req, res) => {
  const data = await service.listCoupons();
  res.json({ success: true, data, message: 'OK' });
});

router.post('/coupons', validate(couponSchema), async (req, res) => {
  const data = await service.createCoupon(req.body);
  res.status(201).json({ success: true, data, message: 'Coupon created' });
});

router.patch('/coupons/:id', validate(updateCouponSchema), async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.updateCoupon(id, req.body);
  res.json({ success: true, data, message: 'Coupon updated' });
});

// Banners
router.get('/banners', async (_req, res) => {
  const data = await service.listBanners();
  res.json({ success: true, data, message: 'OK' });
});

router.post('/banners', validate(bannerSchema), async (req, res) => {
  const data = await service.createBanner(req.body);
  res.status(201).json({ success: true, data, message: 'Banner created' });
});

router.patch('/banners/:id', validate(updateBannerSchema), async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.updateBanner(id, req.body);
  res.json({ success: true, data, message: 'Banner updated' });
});

router.delete('/banners/:id', async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  await service.deleteBanner(id);
  res.json({ success: true, data: null, message: 'Banner deleted' });
});

export default router;