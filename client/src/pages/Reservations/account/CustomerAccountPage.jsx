
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";

import {
  registerCustomer,
  loginCustomer,
  getCustomerProfile,
  getCustomerReservations,
  forgotCustomerPassword,
  consumeCustomerEmailLink,
  resetCustomerPassword,
  logoutCustomer,
} from "../../../services/customerAuthApi.js";

import "./CustomerAccount.css";

const BASE = "/reservations/account";

const STATUS = {
  pending_approval: "Pending Staff Approval",
  pending_payment: "Awaiting Payment",
  confirmed: "Confirmed",
  declined: "Declined",
  cancelled: "Cancelled",
  expired: "Expired",
  completed: "Completed",
  no_show: "No Show",
};

function formatReservationDate(value) {
  if (!value) return "Not specified";

  return new Date(`${value}T00:00:00+08:00`)
    .toLocaleDateString("en-PH", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "Asia/Manila",
    });
}

function formatReservationTime(value) {
  if (!value) return "";

  const [hour, minute] = value.split(":").map(Number);

  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}

function formatPaymentDeadline(value) {
  if (!value) return "Not specified";

  return new Date(value).toLocaleString("en-PH", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Manila",
  });
}

function reservationInstruction(item) {
  switch (item.reservation_status) {
    case "pending_approval":
      return "Our reservations team is reviewing your request. Please wait for our email update.";

    case "pending_payment":
      if (
        item.hold_expires_at &&
        new Date(item.hold_expires_at).getTime() <= Date.now()
      ) {
        return "Your payment deadline has passed. Please contact our reservations team for assistance.";
      }

      return "Your reservation has been approved. Please check your email for secure payment instructions.";

    case "confirmed":
      return "Your reservation is confirmed. We look forward to welcoming you to Las Casas.";

    case "completed":
      return "Thank you for visiting Las Casas Quezon City.";

    case "declined":
      return "We were unable to accommodate this reservation request.";

    case "cancelled":
      return "This reservation has been cancelled.";

    case "expired":
      return "This reservation has expired. You may submit a new reservation request.";

    case "no_show":
      return "This reservation has been marked as a no-show.";

    default:
      return "Please contact our reservations team for assistance.";
  }
}

export default function CustomerAccountPage({
  mode = "login",
}) {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    country: "Philippines",
    password: "",
    confirm_password: "",
    terms_accepted: false,
  });

  const [showPassword, setShowPassword] =
    useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [customer, setCustomer] = useState(null);
  const [reservations, setReservations] = useState([]);
  const [recoveryReady, setRecoveryReady] =
    useState(false);

  const linkTask = useRef(null);

  function change(key, value) {
    setForm(previous => ({
      ...previous,
      [key]: value,
    }));
  }

  useEffect(() => {
    let active = true;

    if (mode === "confirm" || mode === "reset") {
      setBusy(true);

      if (!linkTask.current) {
        linkTask.current = consumeCustomerEmailLink();
      }

      linkTask.current
        .then(async type => {
          if (mode === "reset") {
            if (type !== "recovery") {
              await logoutCustomer();
              throw new Error("Invalid password recovery link.");
            }

            if (active) setRecoveryReady(true);
          } else {
            if (type !== "signup" && type !== "email") {
              await logoutCustomer();
              throw new Error("Invalid confirmation link.");
            }

            await logoutCustomer();

            if (active) {
              setMessage(
                "Your email has been verified. You may now sign in."
              );
            }
          }
        })
        .catch(err => {
          if (active) setError(err.message);
        })
        .finally(() => {
          if (active) setBusy(false);
        });
    }

    if (mode === "dashboard") {
      setBusy(true);

      Promise.all([
        getCustomerProfile(),
        getCustomerReservations(),
      ])
        .then(([profile, bookings]) => {
          if (active) {
            setCustomer(profile);
            setReservations(bookings);
          }
        })
        .catch(err => {
          if (active) setError(err.message);
        })
        .finally(() => {
          if (active) setBusy(false);
        });
    }

    return () => {
      active = false;
    };
  }, [mode]);

  async function submit(event) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      if (mode === "login") {
        await loginCustomer(
          form.email,
          form.password
        );

        navigate(`${BASE}/dashboard`, {
          replace: true,
        });
      }

      if (mode === "register" || mode === "reset") {
        if (
          form.password.length < 12 ||
          !/[A-Z]/.test(form.password) ||
          !/[a-z]/.test(form.password) ||
          !/\d/.test(form.password)
        ) {
          throw new Error(
            "Use at least 12 characters with uppercase, lowercase and numbers."
          );
        }

        if (
          form.password !== form.confirm_password
        ) {
          throw new Error("Passwords do not match.");
        }
      }

      if (mode === "register") {
        const result = await registerCustomer({
          first_name: form.first_name,
          last_name: form.last_name,
          email: form.email,
          phone: form.phone,
          country: form.country,
          password: form.password,
          terms_accepted: form.terms_accepted,
        });

        setMessage(result.message);
      }

      if (mode === "forgot") {
        const result =
          await forgotCustomerPassword(form.email);

        setMessage(result.message);
      }

      if (mode === "reset") {
        if (!recoveryReady) {
          throw new Error(
            "Please request a new recovery link."
          );
        }

        await resetCustomerPassword(form.password);

        setRecoveryReady(false);

        setMessage(
          "Your password has been updated. You may now sign in."
        );
      }

      setForm(previous => ({
        ...previous,
        password: "",
        confirm_password: "",
      }));

    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function refreshReservations() {
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      const bookings = await getCustomerReservations();
      setReservations(bookings);
    } catch (err) {
      setReservations([]);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    try {
      await logoutCustomer();

      navigate(`${BASE}/login`, {
        replace: true,
      });
    } catch (err) {
      setError(err.message);
    }
  }

  const titles = {
    login: "Welcome to Las Casas",
    register: "Create Your Account",
    forgot: "Forgot Your Password?",
    reset: "Create a New Password",
    confirm: "Email Verification",
    dashboard: "My Reservations",
  };

  const passwordField =
    ["login", "register", "reset"].includes(mode);

  return (
    <main className="lcqc-customer-page">

      <Helmet>
        <title>
          {titles[mode]} | Las Casas Quezon City
        </title>
        <meta name="robots" content="noindex,nofollow" />
        <meta name="referrer" content="no-referrer" />
      </Helmet>

      <section className="lcqc-customer-brand">
        <img className="lcqc-header-logo" src="/logo/juico-logo3.png" alt="Las Casas Filipinas de Acuzar - Quezon City" />
        <h1>{titles[mode]}</h1>
        <p>Your heritage experience awaits.</p>
      </section>

      <section className={
        mode === "dashboard"
          ? "lcqc-customer-card dashboard"
          : "lcqc-customer-card"
      }>

        {error && (
          <p role="alert" className="customer-error">
            {error}
          </p>
        )}

        {message && (
          <p role="status" className="customer-message">
            {message}
          </p>
        )}

        {mode === "dashboard" ? (
          <>
            {busy && <p>Loading your reservations...</p>}

            {customer ? (
              <>
                <div className="customer-dashboard-header">
                  <div>
                    <h2>
                      Welcome, {customer.first_name}
                    </h2>
                    <p>{customer.email}</p>
                  </div>

                  <div className="customer-dashboard-actions">
                    <button
                      type="button"
                      onClick={refreshReservations}
                      disabled={busy}
                    >
                      {busy ? "Refreshing..." : "Refresh Reservations"}
                    </button>

                    <button
                      type="button"
                      onClick={signOut}
                      disabled={busy}
                    >
                      Sign Out
                    </button>
                  </div>
                </div>

                {reservations.length === 0 && (
                  <p>
                    You have no reservations linked
                    to this account yet.
                  </p>
                )}

                {reservations.map(item => (
                  <article
                    key={item.id}
                    className={`customer-reservation status-${item.reservation_status}`}
                  >
                    <div className="customer-reservation-top">
                      <small>{item.booking_reference}</small>

                      <strong>
                        {STATUS[item.reservation_status] ||
                          item.reservation_status}
                      </strong>
                    </div>

                    <h3>
                      {item.experience_name ||
                        item.dining_venues?.name ||
                        "Dining Reservation"}
                    </h3>

                    <div className="customer-reservation-details">

                      <div>
                        <span>Reservation Date</span>
                        <b>
                          {formatReservationDate(item.reservation_date)}
                        </b>
                      </div>

                      <div>
                        <span>Schedule</span>
                        <b>
                          {formatReservationTime(item.start_time)}
                          {" - "}
                          {formatReservationTime(item.end_time)}
                        </b>
                      </div>

                      <div>
                        <span>Number of Guests</span>
                        <b>
                          {item.guest_count}
                          {item.guest_count === 1 ? " Guest" : " Guests"}
                        </b>
                      </div>

                      <div>
                        <span>Venue</span>
                        <b>
                          {item.dining_venues?.name || "Las Casas Quezon City"}
                        </b>
                      </div>

                    </div>

                    <div className="customer-reservation-payment">
                      <div>
                        {item.booking_total_amount != null && (
                          <div style={{ marginBottom: "12px" }}>
                            <span>Total Reservation Amount</span>
                            <b>
                              {Number(item.booking_total_amount).toLocaleString("en-PH", {
                                style: "currency",
                                currency: item.currency || "PHP",
                              })}
                            </b>
                          </div>
                        )}

                        {item.remaining_balance != null && (
                          <div style={{ marginBottom: "12px" }}>
                            <span>Balance After Advance Payment</span>
                            <b>
                              {Number(item.remaining_balance).toLocaleString("en-PH", {
                                style: "currency",
                                currency: item.currency || "PHP",
                              })}
                            </b>
                          </div>
                        )}

                        <span>Required Advance Payment</span>
                        <b>
                          {Number(item.total_amount).toLocaleString("en-PH", {
                            style: "currency",
                            currency: item.currency || "PHP",
                          })}
                        </b>
                      </div>

                      {item.reservation_status === "pending_payment" &&
                        item.hold_expires_at && (
                          <div>
                            <span>Payment Deadline (Philippine Time)</span>
                            <b>
                              {formatPaymentDeadline(item.hold_expires_at)}
                            </b>
                          </div>
                        )}
                    </div>

                    <div className="customer-reservation-instruction">
                      {reservationInstruction(item)}
                    </div>
                  </article>
                ))}

                <Link
                  className="customer-primary"
                  to="/reservations"
                >
                  Make a Reservation
                </Link>
              </>
            ) : !busy && (
              <Link to={`${BASE}/login`}>
                Sign In
              </Link>
            )}
          </>
        ) : mode === "confirm" ? (
          <>
            {busy && <p>Verifying your email...</p>}

            <Link
              className="customer-primary"
              to={`${BASE}/login`}
            >
              Go to Sign In
            </Link>
          </>
        ) : (
          <>
            <form onSubmit={submit}>
              <fieldset disabled={
                busy ||
                (mode === "reset" && !recoveryReady)
              }>

                {mode === "register" && (
                  <>
                    <label>
                      First Name
                      <input
                        required
                        maxLength={120}
                        autoComplete="given-name"
                        value={form.first_name}
                        onChange={e => change(
                          "first_name", e.target.value
                        )}
                      />
                    </label>

                    <label>
                      Last Name
                      <input
                        required
                        maxLength={120}
                        autoComplete="family-name"
                        value={form.last_name}
                        onChange={e => change(
                          "last_name", e.target.value
                        )}
                      />
                    </label>
                  </>
                )}

                {mode !== "reset" && (
                  <label>
                    Email Address
                    <input
                      required
                      type="email"
                      autoComplete="email"
                      maxLength={254}
                      value={form.email}
                      onChange={e => change(
                        "email", e.target.value
                      )}
                    />
                  </label>
                )}

                {mode === "register" && (
                  <>
                    <label>
                      Mobile Number
                      <input
                        required
                        type="tel"
                        placeholder="+639XXXXXXXXX"
                        value={form.phone}
                        onChange={e => change(
                          "phone", e.target.value
                        )}
                      />
                    </label>

                    <label>
                      Country
                      <input
                        maxLength={100}
                        value={form.country}
                        onChange={e => change(
                          "country", e.target.value
                        )}
                      />
                    </label>
                  </>
                )}

                {passwordField && (
                  <label>
                    Password

                    <div className="customer-password">
                      <input
                        required
                        maxLength={128}
                        type={
                          showPassword
                            ? "text"
                            : "password"
                        }
                        autoComplete={
                          mode === "login"
                            ? "current-password"
                            : "new-password"
                        }
                        value={form.password}
                        onChange={e => change(
                          "password", e.target.value
                        )}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowPassword(value => !value)
                        }
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  </label>
                )}

                {["register", "reset"].includes(mode) && (
                  <>
                    <small>
                      Minimum 12 characters, including
                      uppercase, lowercase and numbers.
                    </small>

                    <label>
                      Confirm Password
                      <input
                        required
                        type="password"
                        autoComplete="new-password"
                        maxLength={128}
                        value={form.confirm_password}
                        onChange={e => change(
                          "confirm_password",
                          e.target.value
                        )}
                      />
                    </label>
                  </>
                )}

                {mode === "register" && (
                  <label className="customer-checkbox">
                    <input
                      required
                      type="checkbox"
                      checked={form.terms_accepted}
                      onChange={e => change(
                        "terms_accepted",
                        e.target.checked
                      )}
                    />

                    I agree to the use of my account
                    information for reservation management.
                  </label>
                )}

                <button
                  type="submit"
                  className="customer-primary"
                >
                  {busy
                    ? "Please wait..."
                    : {
                        login: "Sign In",
                        register: "Create Account",
                        forgot: "Send Recovery Email",
                        reset: "Update Password",
                      }[mode]}
                </button>

              </fieldset>
            </form>

            <div className="customer-links">

              {mode === "login" ? (
                <>
                  <Link to={`${BASE}/forgot-password`}>
                    Forgot Password?
                  </Link>

                  <p>
                    Don't have an account?{" "}
                    <Link to={`${BASE}/register`}>
                      Create Account
                    </Link>
                  </p>
                </>
              ) : (
                <Link to={`${BASE}/login`}>
                  Back to Sign In
                </Link>
              )}

              <Link to="/reservations">
                Continue as Guest
              </Link>

            </div>
          </>
        )}

      </section>
    </main>
  );
}

import "../ReservationTheme.css";
