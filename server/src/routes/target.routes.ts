import { Router } from 'express';
import { getSuggestedTargets, getUserTargets, overrideTarget, resetTargets } from '../controllers/target.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { manualTargetOverrideSchema } from '../schemas/profile.schema.js';

const router = Router();

router.use(authenticate);

router.get('/suggested', getSuggestedTargets);
router.get('/', getUserTargets);
router.put('/override', validate(manualTargetOverrideSchema), overrideTarget);
router.post('/reset', resetTargets);

export default router;
