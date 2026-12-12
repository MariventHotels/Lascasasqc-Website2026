import { Router } from "express";

import { supabaseAdmin } from "../config/supabase.js";

import {
  requireAdmin,
  requireAdminCsrf,
  requireRole,
} from "../middleware/adminAuth.js";

import {
  uuidPattern,
  ReservationError,
  getReservationOptions,
  createManualReservation,
} from "../services/reservationService.js";

import {
  generatePaymentLink,
  PaymentLinkError,
} from "../services/paymentLinkService.js";

import {
  sendReservationApprovedEmail,
  sendReservationDeclinedEmail,
  sendReservationConfirmedEmail,
} from "../services/reservationEmailService.js";

const router = Router();

router.use(requireAdmin, requireRole("super_admin", "admin", "staff"));

async function recordActivity(req, action, record) {
  try {
    const { error } = await supabaseAdmin.from("activity_logs").insert({
      admin_user_id: req.admin.id,
      action,
      entity_type: "dining_reservations",
      entity_id: record.id,
      description: `${action} reservation ${record.booking_reference}`,
      new_values: {
        reservation_status: record.reservation_status,
        reservation_source: record.reservation_source,
      },
    });

    if (error) throw error;
  } catch {
    console.error("[Reservations] Activity logging failed.");
  }
}

async function notifyCustomer(req, reservation, send) {
  if (!reservation.customer_email) {
    return {
      sent: false,
      skipped: true,
      reason: "Customer email is missing.",
    };
  }

  if (process.env.RESERVATION_EMAIL_ENABLED !== "true") {
    return {
      sent: false,
      skipped: true,
      reason: "Email delivery is disabled.",
    };
  }

  try {
    const result = await send();

    await recordActivity(
      req,
      result.sent ? "EMAIL_SENT" : "EMAIL_SKIPPED",
      reservation,
    );

    return result;
  } catch (error) {
  console.error(
    "[Reservations] Customer notification failed:",
    String(error?.message || "Unknown error")
      .replace(/https?:\/\/\S+/gi, "[URL REDACTED]")
      .replace(/re_[a-zA-Z0-9_-]+/g, "[KEY REDACTED]")
      .slice(0, 500)
  );

    await recordActivity(req, "EMAIL_FAILED", reservation);

    return {
      sent: false,
      skipped: false,
      reason: "Unable to send customer notification.",
    };
  }
}

function handleError(res, error) {
  if (error instanceof ReservationError) {
    return res.status(error.status).json({
      message: error.message,
    });
  }

  console.error("[Reservations] Request failed.");

  return res.status(500).json({
    message: "Unable to complete reservation request.",
  });
}

// Retrieve reservation form options.
router.get("/options", async (req, res) => {
  try {
    return res.json(await getReservationOptions());
  } catch (error) {
    return handleError(res, error);
  }
});

// Retrieve reservations.
router.get("/", async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("dining_reservations")
      .select(
        `
        *,
        dining_venues(name,slug)
      `,
      )
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) throw error;

    return res.json({
      reservations: data,
    });
  } catch (error) {
    return handleError(res, error);
  }
});

// Retrieve admin dashboard statistics.
router.get("/dashboard", async (req, res) => {
  try {
    res.set("Cache-Control", "no-store");

    const [statisticsResult, recentResult] =
      await Promise.all([
        supabaseAdmin.rpc(
          "get_admin_dashboard_statistics"
        ),

        supabaseAdmin
          .from("dining_reservations")
          .select(`
            id,
            booking_reference,
            customer_first_name,
            customer_last_name,
            experience_name,
            reservation_date,
            guest_count,
            reservation_status,
            payment_status,
            created_at,
            dining_venues(name)
          `)
          .order("created_at", {
            ascending: false,
          })
          .limit(10),
      ]);

    if (statisticsResult.error) {
      throw statisticsResult.error;
    }

    if (recentResult.error) {
      throw recentResult.error;
    }

    return res.json({
      statistics: statisticsResult.data,
      recent_reservations: recentResult.data || [],
      updated_at: new Date().toISOString(),
    });

  } catch (error) {
    return handleError(res, error);
  }
});

// Retrieve an individual reservation.
router.get("/:id", async (req, res) => {
  try {
    if (!uuidPattern.test(req.params.id)) {
      throw new ReservationError("Invalid reservation ID.");
    }

    const { data, error } = await supabaseAdmin
      .from("dining_reservations")
      .select("*,dining_venues(name,slug)")
      .eq("id", req.params.id)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      throw new ReservationError("Reservation not found.", 404);
    }

    return res.json({ reservation: data });
  } catch (error) {
    return handleError(res, error);
  }
});

// Create a manual reservation.
router.post("/", requireAdminCsrf, async (req, res) => {
  try {
    const reservation = await createManualReservation(
      req.body,
      req.admin.id
    );

    await recordActivity(req, "CREATE", reservation);

    return res.status(201).json({
      message: "Reservation created successfully.",
      reservation,
    });
  } catch (error) {
    return handleError(res, error);
  }
});

// Decline a pending reservation.
// Decline a pending reservation.
router.patch("/:id/decline", requireAdminCsrf, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body ?? {};

    if (!uuidPattern.test(id)) {
      throw new ReservationError("Invalid reservation ID.");
    }

    if (
      typeof reason !== "string" ||
      !reason.trim() ||
      reason.length > 1000
    ) {
      throw new ReservationError(
        "Please provide a valid decline reason."
      );
    }

    const now = new Date().toISOString();

    const { data, error } = await supabaseAdmin
      .from("dining_reservations")
      .update({
        reservation_status: "declined",
        declined_by_admin_id: req.admin.id,
        declined_at: now,
        decline_reason: reason.trim(),
        updated_at: now,
      })
      .eq("id", id)
      .eq("reservation_status", "pending_approval")
      .select("*")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      throw new ReservationError(
        "Reservation is no longer pending approval.",
        409
      );
    }

    await recordActivity(req, "DECLINE", data);

    const notification = await notifyCustomer(
      req,
      data,
      () => sendReservationDeclinedEmail(data)
    );

    return res.json({
      message: "Reservation declined successfully.",
      reservation: data,
      notification,
    });
  } catch (error) {
    return handleError(res, error);
  }
});

// Approve a pending reservation.
// Approve a pending reservation.
router.patch("/:id/approve", requireAdminCsrf, async (req, res) => {
  try {
    const { id } = req.params;

    if (!uuidPattern.test(id)) {
      throw new ReservationError("Invalid reservation ID.");
    }

    const { data, error } = await supabaseAdmin.rpc(
      "approve_dining_reservation",
      {
        p_reservation_id: id,
        p_admin_id: req.admin.id,
      }
    );

    if (error) {
      if (error.code === "P0001") {
        throw new ReservationError(error.message, 409);
      }

      throw error;
    }

    let notification = null;

    if (data.reservation_status === "confirmed") {
      notification = await notifyCustomer(
        req,
        data,
        () => sendReservationConfirmedEmail(data)
      );
    }

    if (data.reservation_status === "pending_payment") {
      notification = await notifyCustomer(
        req,
        data,
        async () => {
          const paymentLink = await generatePaymentLink(
            data.id,
            req.admin.id
          );

          return sendReservationApprovedEmail(
            data,
            paymentLink.payment_url
          );
        }
      );
    }

    let message =
      data.reservation_status === "pending_payment"
        ? "Reservation approved. Awaiting customer payment."
        : "Reservation approved successfully.";

    if (notification?.sent) {
      message += " Customer email accepted for delivery.";
    } else if (notification) {
      message += " Customer email was not sent.";
    }

    return res.json({
      message,
      reservation: data,
      notification,
    });
  } catch (error) {
    return handleError(res, error);
  }
});

// Mark a confirmed reservation as completed.
router.patch("/:id/complete", requireAdminCsrf, async (req, res) => {
  try {
    const { id } = req.params;

    if (!uuidPattern.test(id)) {
      throw new ReservationError("Invalid reservation ID.");
    }

    const now = new Date().toISOString();

    const { data, error } = await supabaseAdmin
      .from("dining_reservations")
      .update({
        reservation_status: "completed",
        updated_at: now,
      })
      .eq("id", id)
      .eq("reservation_status", "confirmed")
      .in("payment_status", ["paid", "not_required"])
      .select("*")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      throw new ReservationError(
        "Only eligible confirmed reservations can be completed.",
        409,
      );
    }

    await recordActivity(req, "COMPLETE", data);

    return res.json({
      message: "Reservation marked as completed.",
      reservation: data,
    });
  } catch (error) {
    return handleError(res, error);
  }
});

router.post("/:id/payment-link", requireAdminCsrf, async (req, res) => {
  try {
    const reservationId = req.params.id;

    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        reservationId,
      )
    ) {
      return res.status(400).json({
        message: "Invalid reservation ID.",
      });
    }

    const paymentLink = await generatePaymentLink(reservationId, req.admin.id);

    res.set("Cache-Control", "no-store");

    return res.status(201).json({
      message: "Payment link generated successfully.",
      payment_link: paymentLink,
    });
  } catch (error) {
    if (error instanceof PaymentLinkError) {
      return res.status(error.status).json({
        message: error.message,
      });
    }

    return res.status(500).json({
      message: "Unable to generate payment link.",
    });
  }
});

router.post(
  '/:id/send-payment-email',
  requireAdminCsrf,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!uuidPattern.test(id)) {
        throw new ReservationError(
          'Invalid reservation ID.'
        );
      }

      if (
        process.env.RESERVATION_EMAIL_ENABLED !== 'true'
      ) {
        return res.status(503).json({
          message: 'Email delivery is currently disabled.',
        });
      }

      const { data, error } = await supabaseAdmin
        .from('dining_reservations')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        throw new ReservationError(
          'Reservation not found.',
          404
        );
      }

      if (data.reservation_status !== 'pending_payment') {
        throw new ReservationError(
          'Reservation is not awaiting payment.',
          409
        );
      }

      if (!data.customer_email) {
        throw new ReservationError(
          'Customer email is missing.'
        );
      }

      if (
        !data.hold_expires_at ||
        Date.parse(data.hold_expires_at) <= Date.now()
      ) {
        throw new ReservationError(
          'Payment deadline has expired.',
          409
        );
      }

      const notification = await notifyCustomer(
        req,
        data,
        async () => {
          const paymentLink = await generatePaymentLink(
            data.id,
            req.admin.id
          );

          return sendReservationApprovedEmail(
            data,
            paymentLink.payment_url
          );
        }
      );

      if (!notification.sent) {
        return res.status(502).json({
          message:
            'Payment email could not be sent. Please try again.',
        });
      }

      return res.json({
        message:
          'Payment email accepted for delivery.',
        notification,
      });

    } catch (error) {
      return handleError(res, error);
    }
  }
);

export default router;
