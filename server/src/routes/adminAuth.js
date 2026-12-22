import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import {
  supabaseAdmin,
  createSupabaseAuthClient,
} from '../config/supabase.js';

import {
  requireAdmin,
  requireAdminOrigin,
  requireAdminCsrf,
} from '../middleware/adminAuth.js';

import {
  ADMIN_SESSION_COOKIE,
  createAdminSession,
  getAdminSession,
  revokeAdminSession,
  setAdminSessionCookies,
  clearAdminSessionCookies,
} from '../services/adminSession.js';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many login attempts. Please try again later.',
  },
});

// Prevent authentication responses from being cached
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// Record admin activity
async function recordActivity(adminId, action, description) {
  const { error } = await supabaseAdmin
    .from('activity_logs')
    .insert({
      admin_user_id: adminId,
      action,
      entity_type: 'admin_users',
      entity_id: adminId,
      description,
    });

  if (error) {
    console.error('[Admin] Unable to record activity.');
  }
}

// Return safe admin account information
function publicAdmin(admin) {
  return {
    id: admin.id,
    full_name: admin.full_name,
    email: admin.email,
    role: admin.role,
  };
}

// ADMIN LOGIN
router.post(
  '/login',
  requireAdminOrigin,
  loginLimiter,
  async (req, res) => {
    let newSession;

    try {
      const { email, password } = req.body ?? {};

      if (
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        !email.trim() ||
        !password ||
        email.length > 254 ||
        password.length > 1024
      ) {
        return res.status(400).json({
          message: 'Valid email and password are required.',
        });
      }

      const supabaseAuth = createSupabaseAuthClient();

      const { data, error } =
        await supabaseAuth.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

      if (error || !data.user || !data.session) {
        return res.status(401).json({
          message: 'Invalid email or password.',
        });
      }

      const authUserId = data.user.id;

      // Supabase is used for credential verification only.
      // Its access and refresh tokens are not sent to the browser.
      const { error: signOutError } =
        await supabaseAuth.auth.signOut({
          scope: 'local',
        });

      if (signOutError) {
        return res.status(503).json({
          message: 'Unable to initialize secure login.',
        });
      }

      const { data: admin, error: adminError } =
        await supabaseAdmin
          .from('admin_users')
          .select('id, full_name, email, role, is_active')
          .eq('auth_user_id', authUserId)
          .maybeSingle();

      if (adminError) {
        return res.status(500).json({
          message: 'Unable to verify admin account.',
        });
      }

      if (
        !admin ||
        !admin.is_active ||
        !['super_admin', 'admin', 'staff', 'inquiry_staff'].includes(admin.role)
      ) {
        return res.status(403).json({
          message: 'Admin access denied.',
        });
      }

      // Revoke the previous session in this browser
      const previousToken =
        req.cookies?.[ADMIN_SESSION_COOKIE];

      if (previousToken) {
        const previousSession =
          await getAdminSession(previousToken);

        if (previousSession) {
          await revokeAdminSession(previousSession.id);
        }
      }

      // Create a new secure session
      newSession = await createAdminSession(admin.id);

      const { error: updateError } = await supabaseAdmin
        .from('admin_users')
        .update({
          last_login_at: new Date().toISOString(),
        })
        .eq('id', admin.id);

      if (updateError) {
        console.error(
          '[Admin] Unable to update login timestamp.'
        );
      }

      await recordActivity(
        admin.id,
        'LOGIN',
        'Admin signed in successfully.'
      );

      setAdminSessionCookies(res, newSession);

      return res.status(200).json({
        message: 'Login successful.',
        admin: publicAdmin(admin),
        session: {
          expires_at: newSession.expiresAt,
        },
      });

    } catch {
      if (newSession?.id) {
        try {
          await revokeAdminSession(newSession.id);
        } catch {
          console.error(
            '[Admin] Session cleanup failed.'
          );
        }
      }

      clearAdminSessionCookies(res);

      return res.status(500).json({
        message: 'Unable to process login.',
      });
    }
  }
);

// GET CURRENT ADMIN
router.get('/me', requireAdmin, (req, res) => {
  return res.status(200).json({
    admin: publicAdmin(req.admin),
    session: {
      expires_at: req.adminSession.expires_at,
    },
  });
});

// ADMIN LOGOUT
router.post(
  '/logout',
  requireAdmin,
  requireAdminCsrf,
  async (req, res) => {
    try {
      await revokeAdminSession(req.adminSession.id);

      clearAdminSessionCookies(res);

      await recordActivity(
        req.admin.id,
        'LOGOUT',
        'Admin signed out successfully.'
      );

      return res.status(200).json({
        message: 'Logout successful.',
      });

    } catch {
      return res.status(500).json({
        message: 'Unable to process logout.',
      });
    }
  }
);

export default router;