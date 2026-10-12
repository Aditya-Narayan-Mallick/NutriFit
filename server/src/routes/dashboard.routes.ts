import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { getDailyDashboard, getWeeklyDashboard } from '../controllers/dashboard.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/daily', getDailyDashboard);
router.get('/weekly', getWeeklyDashboard);

export default router;
