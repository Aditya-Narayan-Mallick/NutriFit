import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { createTicket, getMyTickets } from '../controllers/helpdesk.controller.js';

const router = Router();

router.use(requireAuth);

router.post('/tickets', createTicket);
router.get('/my-tickets', getMyTickets);

export default router;
