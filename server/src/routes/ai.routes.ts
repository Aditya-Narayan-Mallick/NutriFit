import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
  parseMealText,
  analyzePlatePhoto,
  getNutrientGapAdvice,
  getWorkoutAdvice,
  chatWithAdvisor,
} from '../controllers/ai.controller.js';

const router = Router();

router.use(requireAuth);

router.post('/chat', chatWithAdvisor);
router.post('/parse-meal', parseMealText);
router.post('/vision-nutrition', analyzePlatePhoto);
router.post('/nutrient-advisor', getNutrientGapAdvice);
router.post('/workout-advisor', getWorkoutAdvice);

export default router;
