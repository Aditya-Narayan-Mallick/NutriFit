import { Router } from 'express';
import { register, login, logout, getMe, refreshTokenHandler } from '../controllers/auth.controller.js';
import { deleteAccount, exportUserData } from '../controllers/profile.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authLimiter } from '../middlewares/rateLimiter.middleware.js';
import { registerSchema, loginSchema } from '../schemas/auth.schema.js';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/refresh', authLimiter, refreshTokenHandler);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);
router.get('/export-data', authenticate, exportUserData);
router.delete('/account', authenticate, deleteAccount);

export default router;
