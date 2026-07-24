import { Router } from 'express';
import nodemailer from 'nodemailer';
import { requireCsrf } from '../middleware/csrf.js';

export const meetingsRouter = Router();

// This handler validates and delivers corporate proposal requests without exposing mail credentials to the browser.
meetingsRouter.post('/', requireCsrf, async (req, res, next) => {
  const data = { companyName: String(req.body.companyName ?? '').trim(), contactPerson: String(req.body.contactPerson ?? '').trim(), email: String(req.body.email ?? '').trim().toLowerCase(), contactNumber: String(req.body.contactNumber ?? '').trim(), eventDate: String(req.body.eventDate ?? '').trim(), eventTime: String(req.body.eventTime ?? '').trim(), paxNum: Number(req.body.paxNum), otherReq: String(req.body.otherReq ?? '').trim() };
  if (!data.companyName || data.companyName.length > 150 || !data.contactPerson || data.contactPerson.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || !/^[+\d][\d\s()-]{6,24}$/.test(data.contactNumber) || !/^\d{4}-\d{2}-\d{2}$/.test(data.eventDate) || !/^\d{2}:\d{2}$/.test(data.eventTime) || !Number.isInteger(data.paxNum) || data.paxNum < 1 || data.paxNum > 10000 || !data.otherReq || data.otherReq.length > 2000) return res.status(400).json({ message: 'Please provide complete, valid proposal details.' });
  if (!process.env.INQUIRY_RECIPIENT || !process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD) return res.status(503).json({ message: 'Online proposal requests are temporarily unavailable. Please contact the team directly.' });
  try { const transport = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT ?? 587), secure: false, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } }); await transport.sendMail({ from: process.env.SMTP_USER, to: process.env.INQUIRY_RECIPIENT, replyTo: data.email, subject: `Las Casas QC meeting proposal: ${data.companyName}`, text: `Company: ${data.companyName}\nContact: ${data.contactPerson}\nEmail: ${data.email}\nPhone: ${data.contactNumber}\nDate: ${data.eventDate}\nTime: ${data.eventTime}\nGuests: ${data.paxNum}\nRequirements: ${data.otherReq}` }); return res.status(200).json({ message: 'Your proposal request has been sent.' }); } catch (error) { return next(error); }
});
