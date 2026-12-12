
import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  supabaseAdmin,
  createSupabaseAuthClient,
} from "../config/supabase.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many requests. Please try again later.",
  },
});

router.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+[1-9]\d{7,14}$/;

function clean(value) {
  return typeof value === "string"
    ? value.trim()
    : "";
}

function validPassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 12 &&
    password.length <= 128 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password)
  );
}

function allowedTestEmail(email) {
  if (
    process.env.CUSTOMER_AUTH_TEST_ONLY !== "true"
  ) {
    return true;
  }

  return (
    email.toLowerCase() ===
    clean(
      process.env.CUSTOMER_AUTH_TEST_RECIPIENT
    ).toLowerCase()
  );
}

function redirectUrl(path) {
  return new URL(
    path,
    process.env.CLIENT_ORIGIN
  ).toString();
}

function sessionResponse(session) {
  return {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_at: session.expires_at,
  };
}

// Verify the customer's access token.
async function requireCustomer(req, res, next) {
  try {
    const header = req.get("Authorization") || "";

    if (!header.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Please log in to your account.",
      });
    }

    const token = header.slice(7);

    const auth = createSupabaseAuthClient();

    const { data, error } =
      await auth.auth.getUser(token);

    if (
      error ||
      !data.user ||
      !data.user.email_confirmed_at
    ) {
      return res.status(401).json({
        message: "Your session is invalid or expired.",
      });
    }

    const { data: admin, error: adminError } =
      await supabaseAdmin
        .from("admin_users")
        .select("id")
        .eq("auth_user_id", data.user.id)
        .maybeSingle();

    if (adminError) throw adminError;

    if (admin) {
      return res.status(403).json({
        message: "Please use the administrator portal.",
      });
    }

    req.customer = data.user;

    next();

  } catch {
    return res.status(500).json({
      message: "Unable to verify your account.",
    });
  }
}

// Register a new customer.
router.post("/register", authLimiter, async (req, res) => {
  try {
    const body = req.body ?? {};

    const firstName = clean(body.first_name);
    const lastName = clean(body.last_name);
    const email = clean(body.email).toLowerCase();
    const phone = clean(body.phone);
    const country = clean(body.country);
    const password = body.password;

    if (
      !firstName ||
      !lastName ||
      firstName.length > 120 ||
      lastName.length > 120 ||
      email.length > 254 ||
      !emailPattern.test(email) ||
      !phonePattern.test(phone) ||
      country.length > 100
    ) {
      return res.status(400).json({
        message: "Please enter valid customer information.",
      });
    }

    if (!validPassword(password)) {
      return res.status(400).json({
        message:
          "Use at least 12 characters with uppercase, lowercase and numbers.",
      });
    }

    if (body.terms_accepted !== true) {
      return res.status(400).json({
        message: "Please accept the account terms.",
      });
    }

    if (!allowedTestEmail(email)) {
      return res.status(403).json({
        message: "Registration is restricted during testing.",
      });
    }

    const auth = createSupabaseAuthClient();

    const { error } = await auth.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl(
          "/reservations/account/confirm"
        ),
        data: {
          first_name: firstName,
          last_name: lastName,
          phone,
          country,
        },
      },
    });

    if (error) {
      return res.status(400).json({
        message:
          "Unable to register. Please check your details or try again later.",
      });
    }

    return res.status(200).json({
      message:
        "Check your email for account verification instructions.",
    });

  } catch {
    return res.status(500).json({
      message: "Unable to create your account.",
    });
  }
});

// Log in using a verified customer account.
router.post("/login", authLimiter, async (req, res) => {
  try {
    const email = clean(
      req.body?.email
    ).toLowerCase();

    const password = req.body?.password;

    if (
      !emailPattern.test(email) ||
      typeof password !== "string" ||
      password.length > 128
    ) {
      return res.status(400).json({
        message: "Enter a valid email and password.",
      });
    }

    if (!allowedTestEmail(email)) {
      return res.status(403).json({
        message: "Customer login is restricted during testing.",
      });
    }

    const auth = createSupabaseAuthClient();

    const { data, error } =
      await auth.auth.signInWithPassword({
        email,
        password,
      });

    if (
      error ||
      !data.session ||
      !data.user?.email_confirmed_at
    ) {
      return res.status(401).json({
        message:
          "Invalid credentials or unverified email address.",
      });
    }

    const { data: admin, error: adminError } =
      await supabaseAdmin
        .from("admin_users")
        .select("id")
        .eq("auth_user_id", data.user.id)
        .maybeSingle();

    if (adminError) throw adminError;

    if (admin) {
      await auth.auth.signOut({ scope: "local" });

      return res.status(403).json({
        message: "Please use the administrator portal.",
      });
    }

    return res.json({
      message: "Login successful.",
      session: sessionResponse(data.session),
      user: {
        id: data.user.id,
        email: data.user.email,
      },
    });

  } catch {
    return res.status(500).json({
      message: "Unable to log in.",
    });
  }
});

// Retrieve or initialize the customer profile.
router.get("/me", requireCustomer, async (req, res) => {
  try {
    const user = req.customer;

    let { data: profile, error } =
      await supabaseAdmin
        .from("customer_profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

    if (error) throw error;

    if (!profile) {
      const metadata = user.user_metadata || {};

      const firstName = clean(metadata.first_name);
      const lastName = clean(metadata.last_name);
      const phone = clean(metadata.phone);
      const country = clean(metadata.country);

      if (
        !firstName ||
        !lastName ||
        firstName.length > 120 ||
        lastName.length > 120 ||
        country.length > 100 ||
        (phone && !phonePattern.test(phone))
      ) {
        return res.status(409).json({
          message: "Customer profile is incomplete.",
        });
      }

      const { error: insertError } =
        await supabaseAdmin
          .from("customer_profiles")
          .upsert({
            id: user.id,
            first_name: firstName,
            last_name: lastName,
            phone: phone || null,
            country: country || null,
          }, {
            onConflict: "id",
            ignoreDuplicates: true,
          });

      if (insertError) throw insertError;

      const result = await supabaseAdmin
        .from("customer_profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (result.error) throw result.error;

      profile = result.data;
    }

    return res.json({
      customer: {
        ...profile,
        email: user.email,
      },
    });

  } catch {
    return res.status(500).json({
      message: "Unable to retrieve your profile.",
    });
  }
});

// Retrieve only reservations owned by this account.
router.get(
  "/reservations",
  requireCustomer,
  async (req, res) => {
    try {
      const { data, error } =
        await supabaseAdmin
          .from("dining_reservations")
          .select(`
            id,
            booking_reference,
            experience_name,
            reservation_date,
            start_time,
            end_time,
            guest_count,
            reservation_status,
            payment_status,
            total_amount,
            booking_total_amount,
            remaining_balance,
            currency,
            hold_expires_at,
            created_at,
            dining_venues(name)
          `)
          .eq("customer_user_id", req.customer.id)
          .order("created_at", { ascending: false })
          .limit(100);

      if (error) throw error;

      return res.json({
        reservations: data,
      });

    } catch {
      return res.status(500).json({
        message: "Unable to retrieve reservations.",
      });
    }
  }
);

// Request a password recovery email.
router.post(
  "/forgot-password",
  authLimiter,
  async (req, res) => {
    const email = clean(
      req.body?.email
    ).toLowerCase();

    if (!emailPattern.test(email)) {
      return res.status(400).json({
        message: "Enter a valid email address.",
      });
    }

    const message =
      "If an eligible account exists, password recovery instructions will be sent.";

    if (!allowedTestEmail(email)) {
      return res.json({ message });
    }

    try {
      const auth = createSupabaseAuthClient();

      const { error } =
        await auth.auth.resetPasswordForEmail(
          email,
          {
            redirectTo: redirectUrl(
              "/reservations/account/reset-password"
            ),
          }
        );

      if (error) {
        console.error(
          "[Customer Auth] Recovery request failed."
        );
      }

      return res.json({ message });

    } catch {
      return res.json({ message });
    }
  }
);

export { requireCustomer };

export default router;
