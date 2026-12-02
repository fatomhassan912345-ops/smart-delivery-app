import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { parseOrThrow } from '../../lib/parse';
import { listOrdersQuery } from '../orders/orders.schemas';
import { redeemSchema, topupSchema, withdrawSchema } from './wallet.schemas';
import * as service from './wallet.service';

const router = Router();

router.use(authenticate);

router.get('/', async (req, res) => {
  const data = await service.getWallet(req.user!.sub);
  res.json({ success: true, data, message: 'OK' });
});

router.get('/transactions', async (req, res) => {
  const query = parseOrThrow(listOrdersQuery, req.query);
  const data = await service.listTransactions(req.user!.sub, query.page, query.limit);
  res.json({ success: true, data, message: 'OK' });
});

router.post('/topup', authorize('CUSTOMER'), validate(topupSchema), async (req, res) => {
  const data = await service.topup(req.user!.sub, req.body.amount);
  res.json({ success: true, data, message: 'Wallet topped up' });
});

router.post('/redeem-points', authorize('CUSTOMER'), validate(redeemSchema), async (req, res) => {
  const data = await service.redeemPoints(req.user!.sub, req.body.points);
  res.json({ success: true, data, message: 'Points redeemed' });
});

router.post(
  '/withdraw',
  authorize('DRIVER', 'RESTAURANT'),
  validate(withdrawSchema),
  async (req, res) => {
    const data = await service.withdraw(req.user!.sub, req.body.amount);
    res.json({ success: true, data, message: 'Withdrawal requested' });
  },
);

export default router;