
import {
  randomBytes,
  createHash,
} from "node:crypto";

import {
  supabaseAdmin,
} from "../config/supabase.js";

export class PaymentLinkError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export function hashPaymentToken(token) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

export async function generatePaymentLink(
  reservationId,
  adminId
) {
  const origin = process.env.CLIENT_ORIGIN;

  if (!origin) {
    throw new PaymentLinkError(
      "Payment website is not configured.",
      500
    );
  }

  const paymentUrl = new URL(
    "/reservations/payment",
    origin
  );

  if (
    process.env.NODE_ENV === "production" &&
    paymentUrl.protocol !== "https:"
  ) {
    throw new PaymentLinkError(
      "Secure payment website is required.",
      500
    );
  }

  const token = randomBytes(32).toString("hex");

  const tokenHash = hashPaymentToken(token);

  const { data, error } = await supabaseAdmin.rpc(
    "create_dining_payment_link",
    {
      p_reservation_id: reservationId,
      p_admin_id: adminId,
      p_token_hash: tokenHash,
    }
  );

  if (error) {
    throw new PaymentLinkError(
      error.code === "P0001"
        ? error.message
        : "Unable to generate payment link.",
      error.code === "P0001" ? 409 : 500
    );
  }

  paymentUrl.hash = token;

  return {
    ...data,
    payment_url: paymentUrl.toString(),
  };
}
