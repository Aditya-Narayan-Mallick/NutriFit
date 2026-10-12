import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { 
  searchFoods, 
  getFoodById, 
  createCustomFood, 
  createRecipe, 
  getSavedFoods, 
  saveCatalogFoodToUser, 
  deleteSavedFood 
} from '../controllers/food.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', searchFoods);
router.get('/saved', getSavedFoods);
router.get('/:id', getFoodById);
router.post('/custom', createCustomFood);
router.post('/recipe', createRecipe);
router.post('/save-from-catalog/:id', saveCatalogFoodToUser);
router.delete('/saved/:id', deleteSavedFood);

export default router;

