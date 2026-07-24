import crypto from 'node:crypto';

// This issues a same-site double-submit token. Future POST routes must require the matching header.
export function issueCsrfToken(req, res) {
  const token = crypto.randomBytes(32).toString('hex');
  res.cookie('csrfToken', token, { httpOnly: false, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' });
  res.status(200).json({ csrfToken: token });
}

// This middleware blocks cross-site form submissions before their handlers receive any data.
export function requireCsrf(req, res, next) {
  const cookieToken = req.cookies.csrfToken;
  const headerToken = req.get('x-csrf-token');
  if (!cookieToken || !headerToken || cookieToken.length !== headerToken.length || !crypto.timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken))) {
    return res.status(403).json({ message: 'Invalid request token.' });
  }
  return next();
}
