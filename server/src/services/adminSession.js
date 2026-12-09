import crypto from 'node:crypto';
import { supabaseAdmin } from '../config/supabase.js';
import { env } from '../config/env.js';

export const ADMIN_SESSION_COOKIE = env.isProduction
  ? '__Host-lcqc_admin_session'
  : 'lcqc_admin_session';

export const ADMIN_CSRF_COOKIE = env.isProduction
  ? '__Host-lcqc_admin_csrf'
  : 'lcqc_admin_csrf';

const tokenPattern = /^[a-f0-9]{64}$/;

export function hashToken(token) {
  return crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');
}

export function isValidToken(token) {
  return (
    typeof token === 'string' &&
    tokenPattern.test(token)
  );
}

function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

// Create a new admin session
export async function createAdminSession(adminUserId) {
  const sessionToken = generateToken();
  const csrfToken = generateToken();

  const expiresAt = new Date(
    Date.now() + env.adminSessionMaxAge
  ).toISOString();

  const { data, error } = await supabaseAdmin
    .from('admin_sessions')
    .insert({
      admin_user_id: adminUserId,
      session_token_hash: hashToken(sessionToken),
      csrf_token_hash: hashToken(csrfToken),
      expires_at: expiresAt,
    })
    .select('id, expires_at')
    .single();

  if (error) {
    throw new Error('Unable to create admin session.');
  }

  return {
    id: data.id,
    sessionToken,
    csrfToken,
    expiresAt: data.expires_at,
  };
}

// Find an active, unexpired session
export async function getAdminSession(sessionToken) {
  if (!isValidToken(sessionToken)) {
    return null;
  }

  const { data, error } = await supabaseAdmin
    .from('admin_sessions')
    .select(
      'id, admin_user_id, csrf_token_hash, expires_at'
    )
    .eq('session_token_hash', hashToken(sessionToken))
    .is('revoked_at', null)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();

  if (error) {
    throw new Error('Unable to verify admin session.');
  }

  return data;
}

// Revoke an existing session
export async function revokeAdminSession(sessionId) {
  const { error } = await supabaseAdmin
    .from('admin_sessions')
    .update({
      revoked_at: new Date().toISOString(),
    })
    .eq('id', sessionId)
    .is('revoked_at', null);

  if (error) {
    throw new Error('Unable to revoke admin session.');
  }
}

// Validate session-bound CSRF token
export function verifyAdminCsrfToken(
  csrfToken,
  expectedHash
) {
  if (
    !isValidToken(csrfToken) ||
    !isValidToken(expectedHash)
  ) {
    return false;
  }

  return crypto.timingSafeEqual(
    Buffer.from(hashToken(csrfToken), 'hex'),
    Buffer.from(expectedHash, 'hex')
  );
}

// Set browser session cookies
export function setAdminSessionCookies(res, session) {
  const maxAge = Math.max(
    0,
    new Date(session.expiresAt).getTime() - Date.now()
  );

  const cookieOptions = {
    secure: env.isProduction,
    sameSite: 'strict',
    path: '/',
    maxAge,
  };

  res.cookie(
    ADMIN_SESSION_COOKIE,
    session.sessionToken,
    {
      ...cookieOptions,
      httpOnly: true,
    }
  );

  res.cookie(
    ADMIN_CSRF_COOKIE,
    session.csrfToken,
    {
      ...cookieOptions,
      httpOnly: false,
    }
  );
}

// Remove browser session cookies
export function clearAdminSessionCookies(res) {
  const cookieOptions = {
    secure: env.isProduction,
    sameSite: 'strict',
    path: '/',
  };

  res.clearCookie(ADMIN_SESSION_COOKIE, {
    ...cookieOptions,
    httpOnly: true,
  });

  res.clearCookie(ADMIN_CSRF_COOKIE, {
    ...cookieOptions,
    httpOnly: false,
  });
}