import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireAdmin } from '../middlewares/role.middleware.js';
import {
  getSystemStats,
  bulkImportFoods,
  getNutrientReferences,
  upsertNutrientReference,
  deleteCatalogFood,
  getUsersOverview,
  getHelpDeskTickets,
  replyHelpDeskTicket,
} from '../controllers/admin.controller.js';

const router = Router();

router.use(requireAuth);
router.use(requireAdmin);

router.get('/stats', getSystemStats);
router.get('/users', getUsersOverview);
router.get('/helpdesk/tickets', getHelpDeskTickets);
router.patch('/helpdesk/tickets/:id', replyHelpDeskTicket);

router.post('/foods/bulk-import', bulkImportFoods);
router.get('/references', getNutrientReferences);
router.post('/references', upsertNutrientReference);
router.delete('/foods/:id', deleteCatalogFood);

export default router;
