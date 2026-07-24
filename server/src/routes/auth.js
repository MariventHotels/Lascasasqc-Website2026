import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { pool } from '../db/pool.js';
import { requireCsrf } from '../middleware/csrf.js';

export const authRouter = Router();

function sessionOptions(rememberMe) {
  return { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: rememberMe ? 30 * 24 * 60 * 60 * 1000 : undefined };
}

function hash(value) { return crypto.createHash('sha256').update(value).digest('hex'); }

function isTrustedMfaBrowser(req, userId) {
  const token = req.cookies.mfaTrusted;
  if (!token || !process.env.JWT_SECRET) return false;
  try { const payload = jwt.verify(token, process.env.JWT_SECRET); return payload.sub === userId && payload.purpose === 'mfa-trusted-browser'; } catch { return false; }
}

function sendMfaCookie(res, userId) {
  const token = jwt.sign({ sub: userId, purpose: 'mfa-trusted-browser' }, process.env.JWT_SECRET, { expiresIn: '30d' });
  res.cookie('mfaTrusted', token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 30 * 24 * 60 * 60 * 1000 });
}

function mailTransport() {
  return nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT ?? 587), secure: false, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } });
}

// This handler creates a PostgreSQL account after validating the submitted email and password server-side.
authRouter.post('/register', requireCsrf, async (req, res, next) => {
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const password = String(req.body.password ?? '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 128) return res.status(400).json({ message: 'Use a valid email address and a password with at least 12 characters.' });
  if (!process.env.DATABASE_URL || !process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD || !process.env.APP_BASE_URL) return res.status(503).json({ message: 'Account registration is temporarily unavailable.' });
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const { rows } = await pool.query('INSERT INTO users (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING RETURNING id, email', [email, passwordHash]);
    if (!rows[0]) return res.status(409).json({ message: 'An account with this email address already exists.' });
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    await pool.query("INSERT INTO email_verification_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '24 hours')", [rows[0].id, tokenHash]);
    const verifyUrl = `${process.env.APP_BASE_URL}/Account/ConfirmEmail?token=${rawToken}`;
    const transport = mailTransport();
    await transport.sendMail({ from: process.env.SMTP_USER, to: rows[0].email, subject: 'Confirm your Las Casas QC email address', text: `Confirm your account within 24 hours: ${verifyUrl}` });
    return res.status(201).json({ message: 'Your account has been created. Check your email to confirm it before logging in.' });
  } catch (error) { return next(error); }
});

// This handler creates a short-lived, hashed reset token and sends its raw value only to the account email address.
authRouter.post('/forgot-password', requireCsrf, async (req, res, next) => {
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const genericMessage = 'If an account exists for that email address, password reset instructions have been sent.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
  if (!process.env.DATABASE_URL || !process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD || !process.env.APP_BASE_URL) return res.status(503).json({ message: 'Password recovery is temporarily unavailable. Please contact support.' });
  try {
    const { rows } = await pool.query('SELECT id, email FROM users WHERE email = $1 LIMIT 1', [email]);
    const user = rows[0];
    if (!user) return res.status(200).json({ message: genericMessage });
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    await pool.query('DELETE FROM password_reset_tokens WHERE user_id = $1 OR expires_at < NOW()', [user.id]);
    await pool.query("INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '1 hour')", [user.id, tokenHash]);
    const resetUrl = `${process.env.APP_BASE_URL}/Account/ResetPassword?token=${rawToken}`;
    const transport = mailTransport();
    await transport.sendMail({ from: process.env.SMTP_USER, to: user.email, subject: 'Reset your Las Casas QC password', text: `Use this link within one hour to reset your password: ${resetUrl}` });
    return res.status(200).json({ message: genericMessage });
  } catch (error) { return next(error); }
});

// This handler accepts a valid one-time reset token, updates the stored password hash, and invalidates every reset token.
authRouter.post('/reset-password', requireCsrf, async (req, res, next) => {
  const token = String(req.body.token ?? '');
  const password = String(req.body.password ?? '');
  if (!/^[a-f0-9]{64}$/i.test(token) || password.length < 12 || password.length > 128) return res.status(400).json({ message: 'The reset link or password is invalid.' });
  if (!process.env.DATABASE_URL) return res.status(503).json({ message: 'Password recovery is temporarily unavailable.' });
  try {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const { rows } = await pool.query('SELECT user_id FROM password_reset_tokens WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW() LIMIT 1', [tokenHash]);
    if (!rows[0]) return res.status(400).json({ message: 'This reset link is invalid or has expired.' });
    const passwordHash = await bcrypt.hash(password, 12);
    await pool.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [passwordHash, rows[0].user_id]);
    await pool.query('UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL', [rows[0].user_id]);
    return res.status(200).json({ message: 'Your password has been reset. You can now log in.' });
  } catch (error) { return next(error); }
});

// This handler compares a submitted password with the PostgreSQL password hash and creates a signed session cookie.
authRouter.post('/login', requireCsrf, async (req, res, next) => {
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const password = String(req.body.password ?? '');
  const rememberMe = Boolean(req.body.rememberMe);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 128) return res.status(400).json({ message: 'Enter a valid email address and password.' });
  if (!process.env.DATABASE_URL || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) return res.status(503).json({ message: 'Account access is temporarily unavailable.' });
  try {
    const { rows } = await pool.query('SELECT id, email, password_hash, email_mfa_enabled FROM users WHERE email = $1 LIMIT 1', [email]);
    const user = rows[0];
    const validPassword = user ? await bcrypt.compare(password, user.password_hash) : false;
    if (!validPassword) return res.status(401).json({ message: 'Email or password is incorrect.' });
    const { rows: verificationRows } = await pool.query('SELECT email_verified_at FROM users WHERE id = $1', [user.id]);
    if (!verificationRows[0]?.email_verified_at) return res.status(403).json({ message: 'Confirm your email address before logging in.' });
    const mfaRequired = process.env.EMAIL_MFA_REQUIRED === 'true' || user.email_mfa_enabled;
    if (mfaRequired && !isTrustedMfaBrowser(req, user.id)) {
      if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD) return res.status(503).json({ message: 'Verification codes are temporarily unavailable.' });
      const challenge = crypto.randomBytes(32).toString('hex');
      await pool.query('DELETE FROM email_mfa_challenges WHERE user_id = $1 AND (used_at IS NOT NULL OR expires_at < NOW())', [user.id]);
      await pool.query("INSERT INTO email_mfa_challenges (user_id, challenge_hash, expires_at, remember_me) VALUES ($1, $2, NOW() + INTERVAL '10 minutes', $3)", [user.id, hash(challenge), rememberMe]);
      return res.status(200).json({ message: 'Choose how to receive your verification code.', requiresTwoFactor: true, challenge });
    }
    const token = jwt.sign({ sub: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: rememberMe ? '30d' : '8h' });
    res.cookie('session', token, sessionOptions(rememberMe));
    return res.status(200).json({ message: 'You are signed in.', user: { email: user.email } });
  } catch (error) { return next(error); }
});

// This handler sends a fresh six-digit code only for an unexpired, password-verified login challenge.
authRouter.post('/send-code', requireCsrf, async (req, res, next) => {
  const challenge = String(req.body.challenge ?? '');
  const provider = String(req.body.provider ?? '');
  if (!/^[a-f0-9]{64}$/i.test(challenge) || provider !== 'email') return res.status(400).json({ message: 'Choose email as the verification method.' });
  if (!process.env.DATABASE_URL || !process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD) return res.status(503).json({ message: 'Verification codes are temporarily unavailable.' });
  try {
    const { rows } = await pool.query('SELECT c.id, u.email FROM email_mfa_challenges c JOIN users u ON u.id = c.user_id WHERE c.challenge_hash = $1 AND c.used_at IS NULL AND c.expires_at > NOW() LIMIT 1', [hash(challenge)]);
    if (!rows[0]) return res.status(400).json({ message: 'This sign-in request has expired. Please log in again.' });
    const code = crypto.randomInt(100000, 1000000).toString();
    await pool.query('UPDATE email_mfa_challenges SET code_hash = $1, sent_at = NOW() WHERE id = $2', [hash(code), rows[0].id]);
    await mailTransport().sendMail({ from: process.env.SMTP_USER, to: rows[0].email, subject: 'Your Las Casas QC verification code', text: `Your verification code is ${code}. It expires in 10 minutes. If you did not sign in, you can safely ignore this email.` });
    return res.status(200).json({ message: 'A verification code has been sent to your email address.' });
  } catch (error) { return next(error); }
});

// This handler checks a one-time email code, creates the normal session, and can trust this browser for 30 days.
authRouter.post('/verify-code', requireCsrf, async (req, res, next) => {
  const challenge = String(req.body.challenge ?? '');
  const code = String(req.body.code ?? '').replace(/\s/g, '');
  const rememberBrowser = Boolean(req.body.rememberBrowser);
  if (!/^[a-f0-9]{64}$/i.test(challenge) || !/^\d{6}$/.test(code)) return res.status(400).json({ message: 'Enter the six-digit verification code.' });
  if (!process.env.DATABASE_URL || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) return res.status(503).json({ message: 'Account access is temporarily unavailable.' });
  try {
    const { rows } = await pool.query('SELECT c.id, c.user_id, c.code_hash, c.remember_me, c.attempts, u.email FROM email_mfa_challenges c JOIN users u ON u.id = c.user_id WHERE c.challenge_hash = $1 AND c.used_at IS NULL AND c.expires_at > NOW() LIMIT 1', [hash(challenge)]);
    const record = rows[0];
    if (!record || !record.code_hash || record.attempts >= 5) return res.status(400).json({ message: 'This verification request is invalid or has expired. Please log in again.' });
    if (!crypto.timingSafeEqual(Buffer.from(record.code_hash), Buffer.from(hash(code)))) {
      await pool.query('UPDATE email_mfa_challenges SET attempts = attempts + 1 WHERE id = $1', [record.id]);
      return res.status(401).json({ message: 'That verification code is incorrect.' });
    }
    await pool.query('UPDATE email_mfa_challenges SET used_at = NOW() WHERE id = $1', [record.id]);
    const token = jwt.sign({ sub: record.user_id, email: record.email }, process.env.JWT_SECRET, { expiresIn: record.remember_me ? '30d' : '8h' });
    res.cookie('session', token, sessionOptions(record.remember_me));
    if (rememberBrowser) sendMfaCookie(res, record.user_id);
    return res.status(200).json({ message: 'You are signed in.', user: { email: record.email } });
  } catch (error) { return next(error); }
});

// This handler validates a one-time email token and marks the matching PostgreSQL account as verified.
authRouter.post('/confirm-email', requireCsrf, async (req, res, next) => {
  const token = String(req.body.token ?? '');
  if (!/^[a-f0-9]{64}$/i.test(token)) return res.status(400).json({ message: 'This confirmation link is invalid.' });
  if (!process.env.DATABASE_URL) return res.status(503).json({ message: 'Email confirmation is temporarily unavailable.' });
  try {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const { rows } = await pool.query('SELECT user_id FROM email_verification_tokens WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW() LIMIT 1', [tokenHash]);
    if (!rows[0]) return res.status(400).json({ message: 'This confirmation link is invalid or has expired.' });
    await pool.query('UPDATE users SET email_verified_at = NOW(), updated_at = NOW() WHERE id = $1', [rows[0].user_id]);
    await pool.query('UPDATE email_verification_tokens SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL', [rows[0].user_id]);
    return res.status(200).json({ message: 'Your email has been confirmed. You can now log in.' });
  } catch (error) { return next(error); }
});

// This handler clears the signed session cookie when a visitor signs out.
authRouter.post('/logout', requireCsrf, (req, res) => { res.clearCookie('session', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' }); res.status(200).json({ message: 'You are signed out.' }); });
