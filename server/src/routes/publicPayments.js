
import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  supabaseAdmin,
} from "../config/supabase.js";

import {
  hashPaymentToken,
} from "../services/paymentLinkService.js";

const router = Router();

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many requests. Please try again later.",
  },
});

router.post(
  "/verify-link",
  paymentLimiter,
  async (req, res) => {
    res.set("Cache-Control", "no-store");

    try {
      const token = req.body?.token;

      if (
        typeof token !== "string" ||
        !/^[0-9a-f]{64}$/.test(token)
      ) {
        return res.status(404).json({
          message: "Invalid or expired payment link.",
        });
      }

      const tokenHash = hashPaymentToken(token);

      const { data: link, error: linkError } =
        await supabaseAdmin
          .from("dining_payment_links")
          .select(`
            reservation_id,
            expires_at,
            used_at,
            revoked_at
          `)
          .eq("token_hash", tokenHash)
          .maybeSingle();

      if (linkError) {
        return res.status(500).json({
          message: "Unable to verify payment link.",
        });
      }

      if (
        !link ||
        link.used_at ||
        link.revoked_at ||
        new Date(link.expires_at).getTime() <= Date.now()
      ) {
        return res.status(404).json({
          message: "Invalid or expired payment link.",
        });
      }

      const { data: reservation, error } =
        await supabaseAdmin
          .from("dining_reservations")
          .select(`
            booking_reference,
            experience_name,
            reservation_date,
            start_time,
            end_time,
            guest_count,
            total_amount,
            booking_total_amount,
            remaining_balance,
            currency,
            reservation_status,
            payment_status,
            approved_at,
            hold_expires_at,
            dining_venues(name)
          `)
          .eq("id", link.reservation_id)
          .maybeSingle();

      if (error) {
        return res.status(500).json({
          message: "Unable to retrieve reservation.",
        });
      }

      if (
        !reservation ||
        !reservation.approved_at ||
        reservation.reservation_status !== "pending_payment" ||
        reservation.payment_status !== "unpaid" ||
        !reservation.hold_expires_at ||
        new Date(reservation.hold_expires_at).getTime()
          <= Date.now() ||
        Number(reservation.total_amount) <= 0
      ) {
        return res.status(409).json({
          message: "This reservation is no longer eligible for payment.",
        });
      }

      return res.json({
        reservation,
        expires_at: link.expires_at,
        gateway_available: false,
      });

    } catch {
      return res.status(500).json({
        message: "Unable to verify payment link.",
      });
    }
  }
);

export default router;
