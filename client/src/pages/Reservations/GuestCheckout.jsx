import { useEffect, useState } from "react";

import {
  getCustomerAccessToken,
  getCustomerProfile,
  loginCustomer,
  logoutCustomer,
} from "../../services/customerAuthApi.js";

import { submitGuestReservation } from "../../services/publicReservationsApi.js";

import "./GuestCheckout.css";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const INITIAL_FORM = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  country: "Philippines",
  birthday_month: "",
  birthday_day: "",
  occasion: "",
  special_requests: "",
  marketing_consent: false,
  terms_accepted: false,
};

function formatTime(value) {
  const [hour, minute] = value.split(":").map(Number);

  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${
    hour >= 12 ? "PM" : "AM"
  }`;
}

export default function GuestCheckout({
  experience,
  slot,
  date,
  guests,
  onBack,
  onClose,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const guestCount = Number(guests);
  const isOnRequest = experience.pricing_type === "on_request";

  const unitCents = Math.round(Number(experience.adult_price || 0) * 100);

  const bookingTotalCents = isOnRequest
    ? null
    : unitCents * (experience.pricing_type === "per_person" ? guestCount : 1);

  let advanceCents = 0;

  if (experience.payment_required) {
    if (experience.payment_type === "full") {
      advanceCents = bookingTotalCents;
    } else if (experience.deposit_type === "percentage") {
      advanceCents = Math.round(
        (bookingTotalCents * Number(experience.deposit_percentage)) / 100,
      );
    } else {
      advanceCents =
        Math.round(Number(experience.deposit_amount || 0) * 100) *
        (experience.deposit_type === "per_person" ? guestCount : 1);
    }
  }

  const remainingCents =
    bookingTotalCents === null ? null : bookingTotalCents - advanceCents;

  const money = (cents) =>
    new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: experience.currency || "PHP",
    }).format(cents / 100);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [reservation, setReservation] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [accountBusy, setAccountBusy] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  function applyCustomer(profile) {
    setCustomer(profile);

    setForm((previous) => ({
      ...previous,
      first_name: profile.first_name || "",
      last_name: profile.last_name || "",
      email: profile.email || "",
      phone: profile.phone || "",
      country: profile.country || "Philippines",
    }));
  }

  useEffect(() => {
    let active = true;

    async function loadCustomer() {
      try {
        const token = await getCustomerAccessToken();

        if (!token) return;

        const profile = await getCustomerProfile();

        if (active) applyCustomer(profile);
      } catch {
        if (active) {
          setError(
            "Unable to load your account. Please sign in again or continue as a guest.",
          );
        }
      } finally {
        if (active) setAccountBusy(false);
      }
    }

    loadCustomer();

    return () => {
      active = false;
    };
  }, []);

  async function signInDuringCheckout() {
    if (accountBusy || submitting) return;

    setAccountBusy(true);
    setError("");

    try {
      const profile = await loginCustomer(loginEmail, loginPassword);

      applyCustomer(profile);
      setShowLogin(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoginPassword("");
      setAccountBusy(false);
    }
  }

  async function continueAsGuest() {
    if (accountBusy || submitting) return;

    setAccountBusy(true);

    try {
      await logoutCustomer();

      setCustomer(null);
      setForm({ ...INITIAL_FORM });
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setAccountBusy(false);
    }
  }

  function change(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  async function submit(event) {
    event.preventDefault();

    if (submitting || accountBusy) return;

    setSubmitting(true);
    setError("");

    try {
      const result = await submitGuestReservation(
        {
          ...form,
          experience_id: experience.id,
          time_slot_id: slot.id,
          reservation_date: date,
          guest_count: Number(guests),
          birthday_month: form.birthday_month
            ? Number(form.birthday_month)
            : null,
          birthday_day: form.birthday_day ? Number(form.birthday_day) : null,
        },
        Boolean(customer),
      );

      setReservation(result.reservation);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (reservation) {
    return (
      <div className="lcqc-checkout-success">
        <div className="lcqc-checkout-success-icon">✓</div>

        <h2>Reservation Request Received!</h2>

        <p>
          Thank you for choosing Las Casas Quezon City. Our team will review
          your reservation request.
        </p>

        <div className="lcqc-checkout-reference">
          <span>Reservation Reference</span>
          <strong>{reservation.booking_reference}</strong>
        </div>

        <p>
          Status: <strong>Pending Staff Approval</strong>
        </p>

        <p>
          No payment has been collected. Payment instructions, when required,
          will follow after approval.
        </p>

        <button
          type="button"
          className="lcqc-booking-primary"
          onClick={onClose}
        >
          Done
        </button>
      </div>
    );
  }

  return (
    <div className="lcqc-checkout">
      <button
        type="button"
        className="lcqc-booking-text-button"
        disabled={submitting}
        onClick={onBack}
      >
        ← Back to reservation details
      </button>

      <h2>Complete Your Reservation</h2>

      <div className="lcqc-checkout-summary">
        <h3>{experience.name}</h3>

        <p>
          {new Date(`${date}T00:00:00`).toLocaleDateString("en-PH", {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </p>

        <p>
          {formatTime(slot.start_time)}
          {" – "}
          {formatTime(slot.end_time)}
        </p>

        <p>{guests} Guests</p>

        <div className="lcqc-price-breakdown">
          <h3>Payment Summary</h3>

          {isOnRequest ? (
            <div>
              <p>À la Carte / On Request</p>
              <p>Your final dining bill will depend on your menu selections.</p>
            </div>
          ) : (
            <>
              <div className="lcqc-price-row">
                <span>
                  {experience.pricing_type === "per_person"
                    ? `${money(unitCents)} × ${guestCount} Guests`
                    : "Package Rate"}
                </span>
                <strong>{money(bookingTotalCents)}</strong>
              </div>

              <div className="lcqc-price-row">
                <span>Total Booking Amount</span>
                <strong>{money(bookingTotalCents)}</strong>
              </div>
            </>
          )}

          <div className="lcqc-price-highlight">
            <span>
              {experience.deposit_type === "percentage"
                ? `Required Down Payment (${experience.deposit_percentage}%)`
                : "Required Advance Payment"}
            </span>

            <strong>{money(advanceCents)}</strong>
          </div>

          {!isOnRequest && (
            <div className="lcqc-price-row">
              <span>Remaining Balance</span>
              <strong>{money(remainingCents)}</strong>
            </div>
          )}

          <p className="lcqc-price-note">
            {experience.payment_required
              ? "Payment instructions will be sent after staff approval."
              : "No advance payment is required."}
          </p>
        </div>
      </div>

      {customer ? (
        <div className="lcqc-checkout-summary">
          <h3>Welcome, {customer.first_name}</h3>

          <p>This reservation will be saved to your account.</p>

          <button
            type="button"
            className="lcqc-booking-text-button"
            disabled={accountBusy || submitting}
            onClick={continueAsGuest}
          >
            Sign Out & Continue as Guest
          </button>
        </div>
      ) : (
        <div className="lcqc-checkout-summary">
          <h3>Already Have an Account?</h3>

          <button
            type="button"
            className="lcqc-booking-text-button"
            disabled={accountBusy || submitting}
            onClick={() => setShowLogin((value) => !value)}
          >
            {showLogin ? "Hide Sign In" : "Sign In"}
          </button>

          {showLogin && (
            <div className="lcqc-checkout-grid">
              <label className="wide">
                Email Address
                <input
                  type="email"
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                />
              </label>

              <label className="wide">
                Password
                <input
                  type="password"
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                />
              </label>

              <button
                type="button"
                className="lcqc-booking-primary"
                disabled={accountBusy || submitting}
                onClick={signInDuringCheckout}
              >
                {accountBusy ? "Signing In..." : "Sign In"}
              </button>
            </div>
          )}

          <p>
            New customer?{" "}
            <a
              href="/reservations/account/register"
              target="_blank"
              rel="noopener noreferrer"
            >
              Create an Account
            </a>
          </p>

          <h3>Continue as a Guest</h3>

          <p>An account is not required to submit a reservation.</p>
        </div>
      )}

      {error && (
        <div role="alert" className="lcqc-checkout-error">
          {error}
        </div>
      )}

      <form onSubmit={submit}>
        <fieldset disabled={submitting || accountBusy}>
          <div className="lcqc-checkout-grid">
            <label>
              First Name *
              <input
                required
                autoComplete="given-name"
                maxLength={120}
                value={form.first_name}
                onChange={(e) => change("first_name", e.target.value)}
              />
            </label>

            <label>
              Last Name *
              <input
                required
                autoComplete="family-name"
                maxLength={120}
                value={form.last_name}
                onChange={(e) => change("last_name", e.target.value)}
              />
            </label>

            <label className="wide">
              Email Address *
              <input
                required
                type="email"
                autoComplete="email"
                maxLength={254}
                value={form.email}
                readOnly={Boolean(customer)}
                onChange={(e) => change("email", e.target.value)}
              />
            </label>

            <label className="wide">
              Mobile Number *
              <input
                required
                type="tel"
                autoComplete="tel"
                placeholder="+639XXXXXXXXX"
                maxLength={30}
                value={form.phone}
                onChange={(e) => change("phone", e.target.value)}
              />
              <small>Include your international country code.</small>
            </label>

            <label className="wide">
              Country
              <input
                autoComplete="country-name"
                maxLength={100}
                value={form.country}
                onChange={(e) => change("country", e.target.value)}
              />
            </label>

            <label>
              Birthday Month (Optional)
              <select
                value={form.birthday_month}
                onChange={(e) => change("birthday_month", e.target.value)}
              >
                <option value="">Month</option>

                {MONTHS.map((month, index) => (
                  <option key={month} value={index + 1}>
                    {month}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Birthday Day (Optional)
              <select
                value={form.birthday_day}
                onChange={(e) => change("birthday_day", e.target.value)}
              >
                <option value="">Day</option>

                {Array.from({ length: 31 }, (_, index) => index + 1).map(
                  (day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ),
                )}
              </select>
            </label>

            <label className="wide">
              Occasion (Optional)
              <select
                value={form.occasion}
                onChange={(e) => change("occasion", e.target.value)}
              >
                <option value="">Select occasion</option>
                <option value="Birthday">Birthday</option>
                <option value="Anniversary">Anniversary</option>
                <option value="Family Gathering">Family Gathering</option>
                <option value="Business Dining">Business Dining</option>
                <option value="Other">Other</option>
              </select>
            </label>

            <label className="wide">
              Special Requests (Optional)
              <textarea
                rows="3"
                maxLength={2000}
                value={form.special_requests}
                onChange={(e) => change("special_requests", e.target.value)}
              />
            </label>
          </div>

          <div className="lcqc-checkout-terms">
            <h3>Reservation Conditions</h3>

            <p>
              {experience.terms_and_conditions ||
                "All reservations are subject to availability and staff approval."}
            </p>

            {experience.cancellation_policy && (
              <p>{experience.cancellation_policy}</p>
            )}

            <p>
              Advance payment, when required, will only be requested after
              approval.
            </p>
          </div>

          <label className="lcqc-checkout-checkbox">
            <input
              type="checkbox"
              checked={form.marketing_consent}
              onChange={(e) => change("marketing_consent", e.target.checked)}
            />
            Receive news and exclusive offers from Las Casas Quezon City.
          </label>

          <label className="lcqc-checkout-checkbox">
            <input
              required
              type="checkbox"
              checked={form.terms_accepted}
              onChange={(e) => change("terms_accepted", e.target.checked)}
            />
            I agree to the reservation terms and conditions.
          </label>

          <button
            type="submit"
            className="lcqc-booking-primary"
            disabled={submitting}
          >
            {submitting
              ? "Submitting Reservation..."
              : "Submit Reservation Request"}
          </button>
        </fieldset>
      </form>
    </div>
  );
}
