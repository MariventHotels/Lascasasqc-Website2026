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
import websiteInquiriesRouter from './routes/websiteInquiries.js';
import adminWebsiteInquiriesRouter from './routes/adminWebsiteInquiries.js';
import { authRouter } from './routes/auth.js';
import adminAuthRouter from './routes/adminAuth.js';
import adminVenuesRouter from './routes/adminVenues.js';
import adminSettingsRouter from './routes/adminSettings.js';
import adminSchedulingRouter from './routes/adminScheduling.js';
import adminReservationsRouter from './routes/adminReservations.js';
import adminExperiencesRouter from "./routes/adminExperiences.js";
import publicReservationsRouter from "./routes/publicReservations.js";
import publicPaymentsRouter from "./routes/publicPayments.js";
import customerAuthRouter from "./routes/customerAuth.js";

export const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: env.clientOrigin, credentials: true }));
app.use(express.json({ limit: '20kb' }));
app.use(cookieParser());

// Existing form rate limiter
export const formLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false
});

// Existing website routes
app.use('/api', healthRouter);
app.get('/api/csrf-token', issueCsrfToken);
app.use('/api/inquiries', formLimiter, inquiriesRouter);
app.use('/api/meetings', formLimiter, meetingsRouter);
app.use('/api/website-inquiries', websiteInquiriesRouter);
app.use('/api/auth', formLimiter, authRouter);

// LCQC Admin Authentication
app.use('/api/admin/auth', adminAuthRouter);
app.use('/api/admin/website-inquiries', adminWebsiteInquiriesRouter);
app.use('/api/admin/venues', adminVenuesRouter);
app.use('/api/admin/settings', adminSettingsRouter);
app.use('/api/admin/reservations', adminReservationsRouter);
app.use('/api/admin', adminSchedulingRouter);
app.use("/api/admin/experiences", adminExperiencesRouter);
// Public reservation availability.
// Disabled by default until the payment gateway is ready.
function requirePublicReservationsEnabled(req, res, next) {
  if (process.env.RESERVATIONS_ENABLED !== "true") {
    res.set("Cache-Control", "no-store");

    return res.status(503).json({
      message: "Online reservations are temporarily unavailable.",
      code: "RESERVATIONS_DISABLED",
    });
  }

  return next();
}

app.use(
  "/api/reservations",
  requirePublicReservationsEnabled,
  publicReservationsRouter
);

app.use(
  "/api/payments",
  requirePublicReservationsEnabled,
  publicPaymentsRouter
);

app.use(
  "/api/customer/auth",
  requirePublicReservationsEnabled,
  customerAuthRouter
);

// Global error handler
app.use(errorHandler);
