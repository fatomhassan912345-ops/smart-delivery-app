import { Router } from 'express';
import { authenticate } from '../../middlewares/auth';
import { parseOrThrow } from '../../lib/parse';
import { idParamSchema } from '../catalog/catalog.schemas';
import { listOrdersQuery } from '../orders/orders.schemas';
import * as service from './notifications.service';

const router = Router();

router.use(authenticate);

router.get('/', async (req, res) => {
  const query = parseOrThrow(listOrdersQuery, req.query);
  const data = await service.listNotifications(req.user!.sub, query.page, query.limit);
  res.json({ success: true, data, message: 'OK' });
});

router.patch('/read-all', async (req, res) => {
  await service.markAllRead(req.user!.sub);
  res.json({ success: true, data: null, message: 'All notifications marked as read' });
});

router.patch('/:id/read', async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  await service.markRead(req.user!.sub, id);
  res.json({ success: true, data: null, message: 'Notification marked as read' });
});

export default router;