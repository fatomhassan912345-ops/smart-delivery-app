import type { Request, Response } from 'express';
import { parseOrThrow } from '../../lib/parse';
import { idParamSchema, listRestaurantsQuery } from './catalog.schemas';
import * as catalogService from './catalog.service';

export async function listCategories(_req: Request, res: Response) {
    const data = await catalogService.listCategories();
    res.json({ success: true, data, message: 'OK' });
}

export async function listBanners(_req: Request, res: Response) {
    const data = await catalogService.listBanners();
    res.json({ success: true, data, message: 'OK' });
}

export async function listRestaurants(req: Request, res: Response) {
    const query = parseOrThrow(listRestaurantsQuery, req.query);
    const data = await catalogService.listRestaurants(query);
    res.json({ success: true, data, message: 'OK' });
}

export async function getRestaurant(req: Request, res: Response) {
    const { id } = parseOrThrow(idParamSchema, req.params);
    const data = await catalogService.getRestaurant(id);
    res.json({ success: true, data, message: 'OK' });
}

export async function getRestaurantMenu(req: Request, res: Response) {
    const { id } = parseOrThrow(idParamSchema, req.params);
    const data = await catalogService.getRestaurantMenu(id);
    res.json({ success: true, data, message: 'OK' });
}

export async function getMenuItem(req: Request, res: Response) {
    const { id } = parseOrThrow(idParamSchema, req.params);
    const data = await catalogService.getMenuItem(id);
    res.json({ success: true, data, message: 'OK' });
}