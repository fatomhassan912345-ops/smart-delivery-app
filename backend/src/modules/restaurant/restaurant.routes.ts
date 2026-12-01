import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { parseOrThrow } from '../../lib/parse';
import { idParamSchema } from '../catalog/catalog.schemas';
import {
  createItemSchema,
  createSectionSchema,
  restaurantOrdersQuery,
  setOpenSchema,
  updateItemSchema,
  updateOrderStatusSchema,
} from './restaurant.schemas';
import * as service from './restaurant.service';

const router = Router();

router.use(authenticate, authorize('RESTAURANT'));

router.get('/restaurants', async (req, res) => {
  const data = await service.listMyRestaurants(req.user!.sub);
  res.json({ success: true, data, message: 'OK' });
});

router.patch('/restaurants/:id/open', validate(setOpenSchema), async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.setOpen(req.user!.sub, id, req.body.isOpen);
  res.json({ success: true, data, message: 'Restaurant status updated' });
});

router.get('/stats', async (req, res) => {
  const data = await service.getStats(req.user!.sub);
  res.json({ success: true, data, message: 'OK' });
});

router.get('/orders', async (req, res) => {
  const query = parseOrThrow(restaurantOrdersQuery, req.query);
  const data = await service.listOrders(req.user!.sub, query);
  res.json({ success: true, data, message: 'OK' });
});

router.get('/orders/:id', async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.getOrder(req.user!.sub, id);
  res.json({ success: true, data, message: 'OK' });
});

router.patch('/orders/:id/status', validate(updateOrderStatusSchema), async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.updateOrderStatus(req.user!.sub, id, req.body.status);
  res.json({ success: true, data, message: 'Order status updated' });
});

router.post(
  '/restaurants/:id/menu/sections',
  validate(createSectionSchema),
  async (req, res) => {
    const { id } = parseOrThrow(idParamSchema, req.params);
    const data = await service.createSection(req.user!.sub, id, req.body);
    res.status(201).json({ success: true, data, message: 'Section created' });
  },
);

router.post('/menu/items', validate(createItemSchema), async (req, res) => {
  const data = await service.createItem(req.user!.sub, req.body);
  res.status(201).json({ success: true, data, message: 'Item created' });
});

router.patch('/menu/items/:id', validate(updateItemSchema), async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.updateItem(req.user!.sub, id, req.body);
  res.json({ success: true, data, message: 'Item updated' });
});

router.delete('/menu/items/:id', async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.deleteItem(req.user!.sub, id);
  res.json({
    success: true,
    data,
    message: data.archived ? 'Item is used in past orders, so it was hidden' : 'Item deleted',
  });
});

export default router;