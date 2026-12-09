import crypto from 'node:crypto';

const csrfTokenPattern = /^[a-f0-9]{64}$/;

// Issue a CSRF token
export function issueCsrfToken(req, res) {
  const token = crypto.randomBytes(32).toString('hex');

  res.set('Cache-Control', 'no-store');

  res.cookie('csrfToken', token, {
    httpOnly: false,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });

  return res.status(200).json({
    csrfToken: token,
  });
}

// Validate CSRF token
export function requireCsrf(req, res, next) {
  const cookieToken = req.cookies?.csrfToken;
  const headerToken = req.get('x-csrf-token');

  if (
    typeof cookieToken !== 'string' ||
    typeof headerToken !== 'string' ||
    !csrfTokenPattern.test(cookieToken) ||
    !csrfTokenPattern.test(headerToken)
  ) {
    return res.status(403).json({
      message: 'Invalid request token.',
    });
  }

  const cookieBuffer = Buffer.from(cookieToken, 'hex');
  const headerBuffer = Buffer.from(headerToken, 'hex');

  if (!crypto.timingSafeEqual(cookieBuffer, headerBuffer)) {
    return res.status(403).json({
      message: 'Invalid request token.',
    });
  }

  return next();
}