import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { parseOrThrow } from '../../lib/parse';
import { idParamSchema } from '../catalog/catalog.schemas';
import { createOrderSchema, listOrdersQuery, validateCouponSchema } from './orders.schemas';
import * as service from './orders.service';

const router = Router();

router.use('/orders', authenticate, authorize('CUSTOMER'));
router.use('/coupons', authenticate, authorize('CUSTOMER'));

router.post('/coupons/validate', validate(validateCouponSchema), async (req, res) => {
  const { code, restaurantId, subtotal } = req.body;
  const data = await service.validateCoupon(code, restaurantId, subtotal);
  res.json({ success: true, data, message: 'Coupon is valid' });
});

router.post('/orders', validate(createOrderSchema), async (req, res) => {
  const data = await service.createOrder(req.user!.sub, req.body);
  res.status(201).json({ success: true, data, message: 'Order placed successfully' });
});

router.get('/orders', async (req, res) => {
  const query = parseOrThrow(listOrdersQuery, req.query);
  const data = await service.listOrders(req.user!.sub, query);
  res.json({ success: true, data, message: 'OK' });
});

router.get('/orders/:id', async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.getOrder(req.user!.sub, id);
  res.json({ success: true, data, message: 'OK' });
});

router.post('/orders/:id/cancel', async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.cancelOrder(req.user!.sub, id);
  res.json({ success: true, data, message: 'Order cancelled' });
});

export default router;