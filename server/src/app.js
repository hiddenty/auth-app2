import cookieParser from 'cookie-parser';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { config } from './config.js';
import { createMailer } from './lib/mailer.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { authRoutes } from './routes/auth.js';
import { userRoutes } from './routes/users.js';

// Builds the Express app without listening, so tests can drive it with supertest.
export function createApp({ mailer = createMailer() } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // behind nginx: take the client IP from X-Forwarded-For
  app.use(helmet());
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    const db = mongoose.connection.readyState === 1 ? 'up' : 'down';
    res.status(db === 'up' ? 200 : 503).json({ status: db === 'up' ? 'ok' : 'degraded', db });
  });

  // Slows down password guessing and reset-email spam from one address.
  const authLimiter = rateLimit({
    windowMs: 15 * 60_000,
    limit: config.authRateLimit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: (req) => req.method === 'GET' || req.path === '/logout',
    message: { error: 'Too many attempts. Wait a few minutes and try again.' },
  });

  app.use('/api/auth', authLimiter, authRoutes({ mailer }));
  app.use('/api/users', userRoutes());
  app.use('/api', notFound);
  app.use(errorHandler);
  return app;
}
