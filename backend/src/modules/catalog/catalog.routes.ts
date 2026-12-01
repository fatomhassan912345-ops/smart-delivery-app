import { Router } from 'express';
import * as controller from './catalog.controller';

const router = Router();

router.get('/categories', controller.listCategories);
router.get('/banners', controller.listBanners);
router.get('/restaurants', controller.listRestaurants);
router.get('/restaurants/:id', controller.getRestaurant);
router.get('/restaurants/:id/menu', controller.getRestaurantMenu);
router.get('/menu-items/:id', controller.getMenuItem);

export default router;