
import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";

import {
  verifyPaymentLink,
} from "../../services/publicPaymentsApi.js";

import "./PaymentPage.css";

function formatTime(value) {
  const [hour, minute] = value.split(":").map(Number);

  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${
    hour >= 12 ? "PM" : "AM"
  }`;
}

export default function PaymentPage() {
  const [token] = useState(
    () => window.location.hash.slice(1)
  );

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    if (!token) {
      setError("Invalid or missing payment link.");
      setLoading(false);
      return;
    }

    verifyPaymentLink(token, controller.signal)
      .then(result => {
        setData(result);
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [token]);

  const reservation = data?.reservation;

  return (
    <main className="lcqc-public-payment">

      <Helmet>
        <title>
          Secure Reservation Payment | Las Casas Quezon City
        </title>
        <meta
          name="robots"
          content="noindex, nofollow"
        />
        <meta
          name="referrer"
          content="no-referrer"
        />
      </Helmet>

      <div className="lcqc-public-payment-hero">
        <img className="lcqc-header-logo" src="/logo/juico-logo3.png" alt="Las Casas Filipinas de Acuzar - Quezon City" />
        <h1>Secure Reservation Payment</h1>
        <p>One step closer to your heritage experience.</p>
      </div>

      <div className="lcqc-public-payment-card">

        {loading && (
          <p>Verifying your payment link...</p>
        )}

        {error && (
          <div role="alert">
            <h2>Payment Link Unavailable</h2>
            <p>{error}</p>
            <p>
              Please contact our reservations team
              for assistance.
            </p>
          </div>
        )}

        {reservation && (
          <>
            <span className="lcqc-public-payment-status">
              Approved · Awaiting Payment
            </span>

            <h2>
              {reservation.experience_name ||
                reservation.dining_venues?.name}
            </h2>

            <p>
              Your reservation has been approved
              by our team.
            </p>

            <dl className="lcqc-public-payment-details">

              <dt>Reservation Reference</dt>
              <dd>{reservation.booking_reference}</dd>

              <dt>Venue</dt>
              <dd>{reservation.dining_venues?.name}</dd>

              <dt>Reservation Date</dt>
              <dd>
                {new Date(
                  `${reservation.reservation_date}T00:00:00`
                ).toLocaleDateString("en-PH", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </dd>

              <dt>Schedule</dt>
              <dd>
                {formatTime(reservation.start_time)}
                {" – "}
                {formatTime(reservation.end_time)}
              </dd>

              <dt>Number of Guests</dt>
              <dd>{reservation.guest_count}</dd>

              <dt>Payment Deadline (Philippine Time)</dt>
              <dd>
                {new Date(
                  data.expires_at
                ).toLocaleString("en-PH", {
                  timeZone: "Asia/Manila",
                })}
              </dd>

            </dl>

                        <section className="lcqc-payment-breakdown">
              <h3>Payment Summary</h3>

              {reservation.booking_total_amount != null && (
                <div className="lcqc-payment-breakdown-row">
                  <span>Total Reservation Amount</span>
                  <strong>
                    {new Intl.NumberFormat("en-PH", {
                      style: "currency",
                      currency: reservation.currency,
                    }).format(Number(reservation.booking_total_amount))}
                  </strong>
                </div>
              )}

              <div className="lcqc-payment-breakdown-row">
                <span>Required Advance Payment</span>
                <strong>
                  {new Intl.NumberFormat("en-PH", {
                    style: "currency",
                    currency: reservation.currency,
                  }).format(Number(reservation.total_amount))}
                </strong>
              </div>

              {reservation.remaining_balance != null && (
                <div className="lcqc-payment-breakdown-row">
                  <span>Balance After Advance Payment</span>
                  <strong>
                    {new Intl.NumberFormat("en-PH", {
                      style: "currency",
                      currency: reservation.currency,
                    }).format(Number(reservation.remaining_balance))}
                  </strong>
                </div>
              )}

              <p className="lcqc-payment-breakdown-note">
                Your reservation will be confirmed once the required
                advance payment has been successfully verified.
              </p>
            </section>
<div className="lcqc-public-payment-amount">
              <span>Required Advance Payment</span>

              <strong>
                {new Intl.NumberFormat("en-PH", {
                  style: "currency",
                  currency: reservation.currency,
                }).format(
                  Number(reservation.total_amount)
                )}
              </strong>
            </div>

            <button type="button" disabled>
              Proceed to Secure Payment
            </button>

            <p className="lcqc-public-payment-note">
              Online payment processing is not yet
              available. No payment has been collected.
            </p>
          </>
        )}

      </div>
    </main>
  );
}

import "./ReservationTheme.css";
