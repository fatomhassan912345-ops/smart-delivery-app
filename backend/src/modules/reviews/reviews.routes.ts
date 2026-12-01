import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { parseOrThrow } from '../../lib/parse';
import { idParamSchema } from '../catalog/catalog.schemas';
import { listOrdersQuery } from '../orders/orders.schemas';
import { createReviewSchema } from './reviews.schemas';
import * as service from './reviews.service';

const router = Router();

router.post(
  '/orders/:id/review',
  authenticate,
  authorize('CUSTOMER'),
  validate(createReviewSchema),
  async (req, res) => {
    const { id } = parseOrThrow(idParamSchema, req.params);
    const data = await service.createReview(req.user!.sub, id, req.body);
    res.status(201).json({ success: true, data, message: 'Thanks for your review!' });
  },
);

router.get('/restaurants/:id/reviews', async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const query = parseOrThrow(listOrdersQuery, req.query);
  const data = await service.listRestaurantReviews(id, query.page, query.limit);
  res.json({ success: true, data, message: 'OK' });
});

router.get('/restaurant/reviews', authenticate, authorize('RESTAURANT'), async (req, res) => {
  const query = parseOrThrow(listOrdersQuery, req.query);
  const data = await service.listOwnerReviews(req.user!.sub, query.page, query.limit);
  res.json({ success: true, data, message: 'OK' });
});

export default router;