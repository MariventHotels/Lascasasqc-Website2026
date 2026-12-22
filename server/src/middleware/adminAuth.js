import { supabaseAdmin } from '../config/supabase.js';
import { env } from '../config/env.js';

import {
  ADMIN_SESSION_COOKIE,
  getAdminSession,
  verifyAdminCsrfToken,
  clearAdminSessionCookies,
} from '../services/adminSession.js';

// Verify the admin session and account
export async function requireAdmin(req, res, next) {
  res.set('Cache-Control', 'no-store');

  try {
    const sessionToken =
      req.cookies?.[ADMIN_SESSION_COOKIE];

    if (!sessionToken) {
      return res.status(401).json({
        message: 'Authentication required.',
      });
    }

    const session = await getAdminSession(sessionToken);

    if (!session) {
      clearAdminSessionCookies(res);

      return res.status(401).json({
        message: 'Invalid or expired session.',
      });
    }

    const { data: admin, error } = await supabaseAdmin
      .from('admin_users')
      .select(
        'id, auth_user_id, full_name, email, role, is_active'
      )
      .eq('id', session.admin_user_id)
      .maybeSingle();

    if (error) {
      return res.status(500).json({
        message: 'Unable to verify admin access.',
      });
    }

    if (
      !admin ||
      !admin.is_active ||
      !['super_admin', 'admin', 'staff', 'inquiry_staff'].includes(admin.role)
    ) {
      clearAdminSessionCookies(res);

      return res.status(403).json({
        message: 'Admin access denied.',
      });
    }

    req.admin = admin;
    req.adminSession = session;

    return next();

  } catch {
    return res.status(500).json({
      message: 'Authentication verification failed.',
    });
  }
}

// Verify trusted request origin
export function requireAdminOrigin(req, res, next) {
  const origin = req.get('origin');

  if (origin !== env.clientOrigin) {
    return res.status(403).json({
      message: 'Request origin not allowed.',
    });
  }

  return next();
}

// Verify session-bound CSRF token
export function requireAdminCsrf(req, res, next) {
  if (!req.adminSession) {
    return res.status(401).json({
      message: 'Authentication required.',
    });
  }

  if (req.get('origin') !== env.clientOrigin) {
    return res.status(403).json({
      message: 'Request origin not allowed.',
    });
  }

  const csrfToken = req.get('x-csrf-token');

  const isValid = verifyAdminCsrfToken(
    csrfToken,
    req.adminSession.csrf_token_hash
  );

  if (!isValid) {
    return res.status(403).json({
      message: 'Invalid request token.',
    });
  }

  return next();
}

// Enforce role-based permissions
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.admin) {
      return res.status(401).json({
        message: 'Authentication required.',
      });
    }

    if (!allowedRoles.includes(req.admin.role)) {
      return res.status(403).json({
        message: 'Insufficient permissions.',
      });
    }

    return next();
  };
}