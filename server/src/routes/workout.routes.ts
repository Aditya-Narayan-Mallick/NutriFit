import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import {
  getBodyParts,
  getExercises,
  getExerciseById,
  generateGuideForExercise,
  getExerciseAlternatives,
  createCustomExercise,
  generateWorkoutPlan,
  getActivePlan,
  swapSessionExercise,
  addExerciseToSession,
  removeExerciseFromSession,
  updateSessionItem,
  addSessionDay,
  removeSessionDay,
  updateSession,
  logWorkoutSession,
  getProgressSummary,
} from '../controllers/workout.controller.js';

const router = Router();

router.use(requireAuth);

// Taxonomy & Exercises
router.get('/body-parts', getBodyParts);
router.get('/exercises', getExercises);
router.get('/exercises/:id', getExerciseById);
router.post('/exercises/:id/generate-guide', generateGuideForExercise);
router.get('/exercises/:id/alternatives', getExerciseAlternatives);
router.post('/exercises/custom', createCustomExercise);

// ACSM Plan Generation & Customizations
router.post('/plans/generate', generateWorkoutPlan);
router.get('/plan/active', getActivePlan);
router.post('/plans/swap-exercise', swapSessionExercise);

// Custom Workout Split Builder & Exercise Management
router.post('/sessions/items', addExerciseToSession);
router.delete('/sessions/items/:itemId', removeExerciseFromSession);
router.patch('/sessions/items/:itemId', updateSessionItem);

router.post('/plans/days', addSessionDay);
router.delete('/sessions/:sessionId', removeSessionDay);
router.patch('/sessions/:sessionId', updateSession);

// Session Logging & Overload
router.post('/sessions/log', logWorkoutSession);

// Progress Analytics & Muscle Balance
router.get('/progress/summary', getProgressSummary);

export default router;

