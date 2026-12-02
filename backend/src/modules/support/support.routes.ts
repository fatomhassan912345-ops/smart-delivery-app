import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { parseOrThrow } from '../../lib/parse';
import { idParamSchema } from '../catalog/catalog.schemas';
import { listOrdersQuery } from '../orders/orders.schemas';
import { createTicketSchema, updateTicketSchema } from './support.schemas';
import * as service from './support.service';

const router = Router();

router.post('/support/tickets', authenticate, validate(createTicketSchema), async (req, res) => {
  const data = await service.createTicket(req.user!.sub, req.body.subject, req.body.message);
  res.status(201).json({ success: true, data, message: 'Ticket created' });
});

router.get('/support/tickets', authenticate, async (req, res) => {
  const data = await service.listMyTickets(req.user!.sub);
  res.json({ success: true, data, message: 'OK' });
});

const adminTicketsQuery = listOrdersQuery.extend({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'CLOSED']).optional(),
});

router.get('/admin/tickets', authenticate, authorize('ADMIN'), async (req, res) => {
  const query = parseOrThrow(adminTicketsQuery, req.query);
  const data = await service.adminListTickets(query.status, query.page, query.limit);
  res.json({ success: true, data, message: 'OK' });
});

router.patch(
  '/admin/tickets/:id',
  authenticate,
  authorize('ADMIN'),
  validate(updateTicketSchema),
  async (req, res) => {
    const { id } = parseOrThrow(idParamSchema, req.params);
    const data = await service.adminUpdateTicket(id, req.body.status);
    res.json({ success: true, data, message: 'Ticket updated' });
  },
);

export default router;