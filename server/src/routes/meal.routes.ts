import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
  getMealSections,
  createMealSection,
  getMealLogsByDate,
  logMealItem,
  updateMealItem,
  deleteMealItem,
  copyMealLogs,
  deleteMealSection,
} from '../controllers/meal.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/sections', getMealSections);
router.post('/sections', createMealSection);
router.delete('/sections/:sectionId', deleteMealSection);
router.get('/logs/:date', getMealLogsByDate);
router.post('/logs/:date/items', logMealItem);
router.patch('/items/:itemId', updateMealItem);
router.delete('/items/:itemId', deleteMealItem);
router.post('/copy', copyMealLogs);

export default router;
