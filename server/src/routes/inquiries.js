import { Router } from 'express';
import nodemailer from 'nodemailer';
import { requireCsrf } from '../middleware/csrf.js';
import { validateInquiry } from '../validators/inquiryValidators.js';

export const inquiriesRouter = Router();

function mailTransport() {
  return nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT ?? 587), secure: false, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } });
}

// This handler validates an event inquiry and delivers it only to the configured destination mailbox.
inquiriesRouter.post('/', requireCsrf, async (req, res, next) => {
  const { errors, cleaned } = validateInquiry(req.body);
  if (Object.keys(errors).length) return res.status(400).json({ message: 'Please correct the highlighted fields.', errors });
  if (!process.env.INQUIRY_RECIPIENT || !process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD) return res.status(503).json({ message: 'Online inquiries are temporarily unavailable. Please use the contact details on this page.' });
  try {
    await mailTransport().sendMail({ from: process.env.SMTP_USER, to: process.env.INQUIRY_RECIPIENT, replyTo: cleaned.email, subject: `Las Casas QC inquiry: ${cleaned.eventType}`, text: `Name: ${cleaned.name}\nAge: ${cleaned.age}\nAddress: ${cleaned.address}\nEmail: ${cleaned.email}\nContact: ${cleaned.contactNumber}\nEvent: ${cleaned.eventType}\nGuests: ${cleaned.guestCount}\nTarget date: ${cleaned.eventDate}` });
    return res.status(200).json({ message: 'Your inquiry has been sent.' });
  } catch (error) {
    return next(error);
  }
});
