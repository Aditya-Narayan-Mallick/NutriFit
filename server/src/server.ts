import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { env } from './config/env.js';
import routes from './routes/index.js';

const app = express();

// Security Middlewares - allow cross-origin media loading
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginEmbedderPolicy: false,
  })
);
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

// Static Media Demonstration Endpoints
import fs from 'fs';
const muscleDataPath = fs.existsSync(path.resolve(process.cwd(), 'muscle_data'))
  ? path.resolve(process.cwd(), 'muscle_data')
  : path.resolve(process.cwd(), '../muscle_data');
app.use('/media/gymgifs', express.static(path.join(muscleDataPath, 'ExerciseGymGifsDB-main', 'ExerciseGymGifsDB-main')));
app.use('/media/exercises', express.static(path.join(muscleDataPath, 'exercises-gifs-main', 'exercises-gifs-main', 'assets')));
app.use('/media/images', express.static(path.join(muscleDataPath, 'exercises-dataset-main', 'exercises-dataset-main', 'images')));

// Rate Limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // limit each IP to 300 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many requests, please try again later.',
  },
});
app.use('/api', apiLimiter);

// Mount API Routes
app.use('/api', routes);

// Health Check Endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    app: 'NutriFit API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Centralized Error Handling Middleware (per SRS Section 5: { code, message, details })
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled Server Error:', err);
  const status = err.status || 500;
  res.status(status).json({
    code: err.code || 'INTERNAL_SERVER_ERROR',
    message: err.message || 'An unexpected error occurred.',
    details: env.NODE_ENV === 'development' ? err.stack : undefined,
  });
});

// Process Crash Prevention Guards
process.on('unhandledRejection', (reason: any) => {
  console.error('⚠️ [Server Process] Unhandled Rejection intercepted:', reason?.message || reason);
});

process.on('uncaughtException', (err: any) => {
  console.error('⚠️ [Server Process] Uncaught Exception intercepted:', err?.message || err);
});

// Start Server
if (process.env.NODE_ENV !== 'test') {
  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`🚀 NutriFit Server running on http://localhost:${env.PORT}`);
    console.log(`📊 Mode: ${env.NODE_ENV} | Client URL: ${env.CLIENT_URL}`);
  });
}

export default app;
