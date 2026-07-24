import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { issueCsrfToken } from './middleware/csrf.js';
import { healthRouter } from './routes/health.js';
import { inquiriesRouter } from './routes/inquiries.js';
import { meetingsRouter } from './routes/meetings.js';
import { authRouter } from './routes/auth.js';

export const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: env.clientOrigin, credentials: true }));
app.use(express.json({ limit: '20kb' }));
app.use(cookieParser());

// This limiter is reserved for form endpoints added in later migration phases.
export const formLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false });

app.use('/api', healthRouter);
app.get('/api/csrf-token', issueCsrfToken);
app.use('/api/inquiries', formLimiter, inquiriesRouter);
app.use('/api/meetings', formLimiter, meetingsRouter);
app.use('/api/auth', formLimiter, authRouter);
app.use(errorHandler);
