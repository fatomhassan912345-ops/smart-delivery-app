import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { parseOrThrow } from '../../lib/parse';
import { idParamSchema } from '../catalog/catalog.schemas';
import {
  ownerCouponSchema,
  ownerCouponUpdateSchema,
  workingHoursSchema,
} from './restaurant-tools.schemas';
import * as service from './restaurant-tools.service';

const router = Router();

router.use(authenticate, authorize('RESTAURANT'));

router.put('/restaurants/:id/working-hours', validate(workingHoursSchema), async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.setWorkingHours(req.user!.sub, id, req.body);
  res.json({ success: true, data, message: 'Working hours updated' });
});

router.get('/coupons', async (req, res) => {
  const data = await service.listCoupons(req.user!.sub);
  res.json({ success: true, data, message: 'OK' });
});

router.post('/coupons', validate(ownerCouponSchema), async (req, res) => {
  const data = await service.createCoupon(req.user!.sub, req.body);
  res.status(201).json({ success: true, data, message: 'Coupon created' });
});

router.patch('/coupons/:id', validate(ownerCouponUpdateSchema), async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.updateCoupon(req.user!.sub, id, req.body);
  res.json({ success: true, data, message: 'Coupon updated' });
});

export default router;