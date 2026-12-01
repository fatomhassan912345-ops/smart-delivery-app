import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { parseOrThrow } from '../../lib/parse';
import { idParamSchema } from '../catalog/catalog.schemas';
import {
  createAddressSchema,
  restaurantParamSchema,
  updateAddressSchema,
} from './customer.schemas';
import * as service from './customer.service';

const router = Router();

router.use('/addresses', authenticate, authorize('CUSTOMER'));
router.use('/favorites', authenticate, authorize('CUSTOMER'));

// ---------- Addresses ----------
router.get('/addresses', async (req, res) => {
  const data = await service.listAddresses(req.user!.sub);
  res.json({ success: true, data, message: 'OK' });
});

router.post('/addresses', validate(createAddressSchema), async (req, res) => {
  const data = await service.createAddress(req.user!.sub, req.body);
  res.status(201).json({ success: true, data, message: 'Address added' });
});

router.patch('/addresses/:id', validate(updateAddressSchema), async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.updateAddress(req.user!.sub, id, req.body);
  res.json({ success: true, data, message: 'Address updated' });
});

router.delete('/addresses/:id', async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  await service.deleteAddress(req.user!.sub, id);
  res.json({ success: true, data: null, message: 'Address deleted' });
});

// ---------- Favorites ----------
router.get('/favorites', async (req, res) => {
  const data = await service.listFavorites(req.user!.sub);
  res.json({ success: true, data, message: 'OK' });
});

router.post('/favorites/:restaurantId', async (req, res) => {
  const { restaurantId } = parseOrThrow(restaurantParamSchema, req.params);
  await service.addFavorite(req.user!.sub, restaurantId);
  res.status(201).json({ success: true, data: null, message: 'Added to favorites' });
});

router.delete('/favorites/:restaurantId', async (req, res) => {
  const { restaurantId } = parseOrThrow(restaurantParamSchema, req.params);
  await service.removeFavorite(req.user!.sub, restaurantId);
  res.json({ success: true, data: null, message: 'Removed from favorites' });
});

export default router;