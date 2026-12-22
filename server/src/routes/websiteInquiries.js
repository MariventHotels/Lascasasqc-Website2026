import { sendWebsiteInquiryNotification } from '../services/websiteInquiryEmailService.js';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import { supabaseAdmin } from '../config/supabase.js';
import { env } from '../config/env.js';
import { requireCsrf } from '../middleware/csrf.js';

import {
  validateWebsiteInquiry,
} from '../validators/websiteInquiryValidators.js';

const router = Router();

const inquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many inquiries. Please try again later.',
  },
});

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

router.post(
  '/',
  inquiryLimiter,
  requireCsrf,
  async (req, res) => {
    if (req.get('origin') !== env.clientOrigin) {
      return res.status(403).json({
        message: 'Request origin not allowed.',
      });
    }

    if (!req.is('application/json')) {
      return res.status(415).json({
        message: 'Invalid request format.',
      });
    }

    const validation = validateWebsiteInquiry(req.body);

    if (Object.keys(validation.errors).length) {
      return res.status(400).json({
        message: 'Please provide complete and valid inquiry details.',
        errors: validation.errors,
      });
    }

    try {
      const { data, error } = await supabaseAdmin
        .from('website_inquiries')
        .insert(validation.data)
        .select('reference_number, created_at')
        .single();

      if (error) {
        throw error;
      }

      try {
        const notification = await sendWebsiteInquiryNotification({
          reference_number: data.reference_number,
          category: validation.data.inquiry_type,
        });

        if (notification.sent) {
          console.info("[Website Inquiries] Notification accepted.");
        }
      } catch (emailError) {
        console.warn(
          "[Website Inquiries] Notification failed:",
          emailError.message
        );
      }

      return res.status(201).json({
        message: 'Your inquiry has been received. Our team will contact you.',
        reference_number: data.reference_number,
        created_at: data.created_at,
      });
    } catch {
      console.error('[Website Inquiries] Submission failed.');

      return res.status(503).json({
        message: 'Unable to save your inquiry right now. Please try again later or contact our team directly.',
      });
    }
  }
);

export default router;
