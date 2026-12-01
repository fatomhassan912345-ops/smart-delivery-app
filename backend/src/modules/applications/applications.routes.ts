import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { driverApplySchema, restaurantApplySchema } from './applications.schemas';
import * as service from './applications.service';

const router = Router();

router.post(
  '/restaurant/apply',
  authenticate,
  authorize('RESTAURANT'),
  validate(restaurantApplySchema),
  async (req, res) => {
    const data = await service.applyRestaurant(req.user!.sub, req.body);
    res.status(201).json({
      success: true,
      data,
      message: 'Application submitted, waiting for admin approval',
    });
  },
);

router.post(
  '/driver/apply',
  authenticate,
  authorize('DRIVER'),
  validate(driverApplySchema),
  async (req, res) => {
    const data = await service.applyDriver(req.user!.sub, req.body);
    res.status(201).json({
      success: true,
      data,
      message: 'Application submitted, waiting for admin approval',
    });
  },
);

export default router;