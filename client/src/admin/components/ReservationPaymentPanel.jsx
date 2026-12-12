import { useAdminNotifications } from "../services/useAdminNotifications.js";
import { confirmAction, promptAction } from "../services/adminNotifications.js";

import { useState } from "react";

import {
  createReservationPaymentLink,
  sendReservationPaymentEmail,
} from "../services/reservationsApi.js";

import "../styles/reservationPaymentPanel.css";

export default function ReservationPaymentPanel({
  reservation,
}) {
  const [paymentLink, setPaymentLink] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useAdminNotifications(message, error);

  const busy = loading || sendingEmail;

  const deadline = reservation.hold_expires_at;

  const expired =
    !deadline ||
    new Date(deadline).getTime() <= Date.now();

  const eligible =
    reservation.reservation_status === "pending_payment" &&
    reservation.payment_status === "unpaid" &&
    Number(reservation.total_amount) > 0 &&
    !expired;

  const amount = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number(reservation.total_amount));

  async function generateLink() {
    if (!eligible || busy) return;

    if (
      !await confirmAction(
        "Generate a payment link? Any previous unused payment link, including emailed links, will be invalidated."
      )
    ) {
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");
    setPaymentLink(null);

    try {
      const result =
        await createReservationPaymentLink(
          reservation.id
        );

      setPaymentLink(result.payment_link);

      setMessage(
        "Secure payment link generated successfully."
      );
    } catch (err) {
      setError(
        err.message || "Unable to generate payment link."
      );
    } finally {
      setLoading(false);
    }
  }

  async function sendPaymentEmail() {
    if (
      !eligible ||
      busy ||
      !reservation.customer_email
    ) {
      return;
    }

    if (
      !await confirmAction(
        `Send payment instructions to ${reservation.customer_email}?\n\nA new payment link will be generated and previous unused links will be invalidated.`
      )
    ) {
      return;
    }

    setSendingEmail(true);
    setError("");
    setMessage("");
    setPaymentLink(null);

    try {
      const result =
        await sendReservationPaymentEmail(
          reservation.id
        );

      setEmailSent(true);

      setMessage(
        result.message ||
        "Payment email accepted for delivery."
      );

    } catch (err) {
      setError(
        err.message ||
        "Unable to send payment email."
      );
    } finally {
      setSendingEmail(false);
    }
  }

  async function copyLink() {
    if (!paymentLink || busy) return;

    try {
      await navigator.clipboard.writeText(
        paymentLink.payment_url
      );

      setError("");
      setMessage("Payment link copied.");
    } catch {
      setError(
        "Unable to copy automatically. Please copy the link manually."
      );
    }
  }

  return (
    <section className="lcqc-payment-panel">

      <div className="lcqc-payment-panel-heading">
        <div>
          <h3>Reservation Payment</h3>
          <p>Secure advance payment collection</p>
        </div>

        <span className="lcqc-payment-panel-status">
          {expired
            ? "Deadline Expired"
            : "Awaiting Payment"}
        </span>
      </div>

      <div className="lcqc-payment-panel-summary">

        {reservation.booking_total_amount != null && (
          <div style={{ marginBottom: "12px" }}>
            <span>Total Reservation Amount</span>
            <strong style={{ fontSize: "18px" }}>
              {Number(reservation.booking_total_amount).toLocaleString("en-PH", {
                style: "currency",
                currency: reservation.currency || "PHP",
              })}
            </strong>
          </div>
        )}

        {reservation.remaining_balance != null && (
          <div style={{ marginBottom: "16px" }}>
            <span>Balance After Advance Payment</span>
            <strong style={{ fontSize: "18px" }}>
              {Number(reservation.remaining_balance).toLocaleString("en-PH", {
                style: "currency",
                currency: reservation.currency || "PHP",
              })}
            </strong>
          </div>
        )}

        <span>Required Advance Payment</span>

        <strong>{amount}</strong>

        {deadline && (
          <small>
            Payment deadline:{" "}
            {new Date(deadline).toLocaleString(
              "en-PH",
              { timeZone: "Asia/Manila" }
            )}
          </small>
        )}

        <small>
          Customer email:{" "}
          {reservation.customer_email ||
            "No email address provided"}
        </small>

      </div>

      {error && (
        <p
          role="alert"
          className="lcqc-payment-panel-error"
        >
          {error}
        </p>
      )}

      {message && (
        <p
          role="status"
          className="lcqc-payment-panel-message"
        >
          {message}
        </p>
      )}

      {expired && (
        <p className="lcqc-payment-panel-error">
          The payment deadline has expired.
          Review this reservation before proceeding.
        </p>
      )}

      <div className="lcqc-payment-panel-actions">

        <button
          type="button"
          className="lcqc-payment-panel-primary"
          disabled={!eligible || busy}
          onClick={generateLink}
        >
          {loading
            ? "Generating..."
            : paymentLink
              ? "Generate New Payment Link"
              : "Generate Payment Link"}
        </button>

        <button
          type="button"
          disabled={
            !eligible ||
            busy ||
            !reservation.customer_email
          }
          onClick={sendPaymentEmail}
        >
          {sendingEmail
            ? "Sending Email..."
            : emailSent
              ? "Resend Payment Email"
              : "Send Payment Email"}
        </button>

        {paymentLink && eligible && (
          <>
            <input
              aria-label="Secure payment link"
              readOnly
              value={paymentLink.payment_url}
              onFocus={event =>
                event.target.select()
              }
            />

            <button
              type="button"
              disabled={busy}
              onClick={copyLink}
            >
              Copy Link
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                window.open(
                  paymentLink.payment_url,
                  "_blank",
                  "noopener,noreferrer"
                )
              }
            >
              Open Payment Page
            </button>
          </>
        )}

      </div>

      <p className="lcqc-payment-panel-note">
        Payment links expire automatically.
        Generating a new link or sending a payment
        email invalidates previous unused links.
        Only share links with the intended customer.
      </p>

    </section>
  );
}
