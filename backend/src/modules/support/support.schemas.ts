import { z } from 'zod';

export const createTicketSchema = z.object({
  subject: z.string().trim().min(3).max(100),
  message: z.string().trim().min(5).max(1000),
});

export const updateTicketSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'CLOSED']),
});