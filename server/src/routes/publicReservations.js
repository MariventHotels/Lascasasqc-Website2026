import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  getPublicExperiences,
  searchAvailability,
  PublicReservationError,
} from "../services/publicReservationService.js";
import { createGuestReservation } from "../services/guestReservationService.js";

import { supabaseAdmin } from "../config/supabase.js";

import { sendReservationReceivedEmail } from "../services/reservationEmailService.js";
import { requireCustomer } from "./customerAuth.js";
const router = Router();

const searchLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many requests. Please try again shortly.",
  },
});

router.use(searchLimiter);

router.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

function handleError(res, error) {
  if (error instanceof PublicReservationError) {
    return res.status(error.status).json({
      message: error.message,
    });
  }

  return res.status(500).json({
    message: "Unable to process your request.",
  });
}

router.get("/experiences", async (req, res) => {
  try {
    const experiences = await getPublicExperiences();

    return res.json({ experiences });
  } catch (error) {
    return handleError(res, error);
  }
});

router.get("/availability", async (req, res) => {
  try {
    const result = await searchAvailability(req.query);

    return res.json(result);
  } catch (error) {
    return handleError(res, error);
  }
});

const checkoutLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many reservation requests. Please try again later.",
  },
});
function optionalCustomer(req, res, next) {
  if (req.get("Authorization")) {
    return requireCustomer(req, res, next);
  }

  req.customer = null;
  next();
}

router.post(
  "/checkout",
  checkoutLimiter,
  optionalCustomer,
  async (req, res) => {
    try {
      const reservation = await createGuestReservation(req.body, req.customer);

      if (process.env.RESERVATION_EMAIL_ENABLED === "true") {
        try {
          const { data, error } = await supabaseAdmin
            .from("dining_reservations")
            .select("*")
            .eq("booking_reference", reservation.booking_reference)
            .single();

          if (error) throw error;

          if (data.customer_email) {
            await sendReservationReceivedEmail(data);
          }
       } catch (error) {
  console.error(
    "[Reservations] Receipt email failed:",
    String(error?.message || "Unknown error")
      .replace(/https?:\/\/\S+/gi, "[URL REDACTED]")
      .replace(/re_[a-zA-Z0-9_-]+/g, "[KEY REDACTED]")
      .slice(0, 500)
  );
}
      }

      return res.status(201).json({
        message: "Reservation request submitted.",
        reservation,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },
);

export default router;
