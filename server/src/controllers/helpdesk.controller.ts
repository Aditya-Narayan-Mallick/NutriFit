import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware.js';
import { HelpDeskService } from '../services/helpdesk.service.js';
import { z } from 'zod';

const createTicketSchema = z.object({
  subject: z.string().min(3, 'Subject must be at least 3 characters').max(150),
  category: z.enum(['NUTRITION', 'WORKOUT', 'ACCOUNT_PRIVACY', 'BUG_REPORT', 'OTHER']).default('OTHER'),
  message: z.string().min(10, 'Message must be at least 10 characters').max(2000),
  allowTelemetryShare: z.boolean().default(false),
});

export async function createTicket(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const userEmail = (req as any).user?.email || (req as any).userEmail || 'user@nutrifit.io';

  const data = createTicketSchema.parse(req.body);

  const ticket = await HelpDeskService.createTicket({
    userId,
    userEmail,
    subject: data.subject,
    category: data.category,
    message: data.message,
    allowTelemetryShare: data.allowTelemetryShare,
  });

  res.status(201).json({
    message: 'Help Desk inquiry submitted successfully.',
    ticket,
  });
}

export async function getMyTickets(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const tickets = HelpDeskService.getUserTickets(userId);

  res.status(200).json({ tickets });
}
