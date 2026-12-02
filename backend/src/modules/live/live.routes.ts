import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { parseOrThrow } from '../../lib/parse';
import { idParamSchema } from '../catalog/catalog.schemas';
import { sendMessageSchema } from './live.schemas';
import * as service from './live.service';

const router = Router();

router.get('/orders/:id/messages', authenticate, authorize('CUSTOMER', 'DRIVER'), async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.listMessages(req.user!.sub, id);
  res.json({ success: true, data, message: 'OK' });
});

router.post(
  '/orders/:id/messages',
  authenticate,
  authorize('CUSTOMER', 'DRIVER'),
  validate(sendMessageSchema),
  async (req, res) => {
    const { id } = parseOrThrow(idParamSchema, req.params);
    const data = await service.sendMessage(req.user!.sub, id, req.body.body);
    res.status(201).json({ success: true, data, message: 'Message sent' });
  },
);

router.get('/orders/:id/tracking', authenticate, authorize('CUSTOMER'), async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const data = await service.getTracking(req.user!.sub, id);
  res.json({ success: true, data, message: 'OK' });
});

export default router;