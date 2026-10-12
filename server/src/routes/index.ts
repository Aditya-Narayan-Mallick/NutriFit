import { Router } from 'express';
import authRoutes from './auth.routes.js';
import profileRoutes from './profile.routes.js';
import targetRoutes from './target.routes.js';
import foodRoutes from './food.routes.js';
import mealRoutes from './meal.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import workoutRoutes from './workout.routes.js';
import aiRoutes from './ai.routes.js';
import adminRoutes from './admin.routes.js';
import helpdeskRoutes from './helpdesk.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/targets', targetRoutes);
router.use('/foods', foodRoutes);
router.use('/meals', mealRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/workouts', workoutRoutes);
router.use('/ai', aiRoutes);
router.use('/admin', adminRoutes);
router.use('/helpdesk', helpdeskRoutes);

export default router;
