import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { parseOrThrow } from '../../lib/parse';
import { idParamSchema } from '../catalog/catalog.schemas';
import { listOrdersQuery } from '../orders/orders.schemas';
import { availabilitySchema, driverStatusSchema, locationSchema } from './driver.schemas';
import * as service from './driver.service';

const router = Router();

router.use(authenticate, authorize('DRIVER'));

router.get('/me', async (req, res) => {
  const data = await service.getMe(req.user!.sub);
  res.json({ success: true, data, message: 'OK' });
});

router.patch('/availability', validate(availabilitySchema), async (req, res) => {
  const data = await service.setAvailability(req.user!.sub, req.body.isOnline);
  res.json({ success: true, data, message: 'Availability updated' });
});

router.patch('/location', validate(locationSchema), async (req, res) => {
  await service.updateLocation(req.user!.sub, req.body.lat, req.body.lng);
  res.json({ success: true, data: null, message: 'Location updated' });
});

router.get('/orders/available', async (req, res) => {
  const data = await service.listAvailableOrders(req.user!.sub);
  res.json({ success: true, data, message: 'OK' });
});

router.get('/orders/current', async (req, res) => {
  const data = await service.getCurrentOrder(req.user!.sub);
  res.json({ success: true, data, message: 'OK' });
});

router.get('/orders/history', async (req, res) => {
  const query = parseOrThrow(listOrdersQuery, req.query);
  const data = await service.listHistory(req.user!.sub, query.page, query.limit);
  res.json({ success: true, data, message: 'OK' });
});

router.post('/orders/:id/accept', async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.acceptOrder(req.user!.sub, id);
  res.json({ success: true, data, message: 'Order accepted' });
});

router.patch('/orders/:id/status', validate(driverStatusSchema), async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.updateStatus(req.user!.sub, id, req.body.status);
  res.json({ success: true, data, message: 'Order status updated' });
});

router.get('/earnings', async (req, res) => {
  const data = await service.getEarnings(req.user!.sub);
  res.json({ success: true, data, message: 'OK' });
});

export default router;