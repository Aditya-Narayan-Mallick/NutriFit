import { Router } from 'express';
import { 
  getProfile, 
  upsertProfile, 
  getWeightHistory, 
  logWeight, 
  getNutrientSelections, 
  updateNutrientSelections,
  exportUserData,
  deleteAccount 
} from '../controllers/profile.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { profileSchema } from '../schemas/profile.schema.js';

const router = Router();

router.use(authenticate);

router.get('/', getProfile);
router.put('/', validate(profileSchema), upsertProfile);

// Weight History (FR-1.3)
router.get('/weight', getWeightHistory);
router.post('/weight', logWeight);

// Nutrient selections & order (FR-3.8)
router.get('/nutrient-selections', getNutrientSelections);
router.put('/nutrient-selections', updateNutrientSelections);

// GDPR Export & Deletion (FR-1.4, NFR-4)
router.get('/export', exportUserData);
router.delete('/account', deleteAccount);

export default router;
