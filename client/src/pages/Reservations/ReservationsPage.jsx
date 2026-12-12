import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";

import { getAvailability } from "../../services/publicReservationsApi.js";

import "./ReservationsPage.css";
import GuestCheckout from "./GuestCheckout.jsx";

function manilaToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function formatTime(value) {
  const [hour, minute] = value.split(":").map(Number);

  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${
    hour >= 12 ? "PM" : "AM"
  }`;
}

function formatPrice(item) {
  if (item.pricing_type === "on_request") {
    return "À la Carte / On Request";
  }

  if (item.adult_price == null) {
    return "Rate to be announced";
  }

  const amount = Number(item.adult_price).toLocaleString("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 2,
  });

  return `${amount}${
    item.pricing_type === "per_person" ? " / person" : " / booking"
  }`;
}

export default function ReservationsPage() {
  const [tab, setTab] = useState("reservations");
  const [date, setDate] = useState(manilaToday);
  const [guests, setGuests] = useState("2");
  const [time, setTime] = useState("all");

  const [experiences, setExperiences] = useState([]);
  const [selected, setSelected] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");
    setExperiences([]);
    setSelected(null);
    setCheckoutOpen(false);

    getAvailability({ date, guests, time }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setExperiences(data.experiences || []);
        }
      })
      .catch((err) => {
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
  }, [date, guests, time, refreshKey]);

  const visible = experiences.filter((item) =>
    tab === "reservations"
      ? item.category === "dining"
      : item.category !== "dining",
  );

  return (
    <main className="lcqc-booking-page">
      <Helmet>
        <title>Reservations & Experiences | Las Casas Quezon City</title>
        <meta
          name="description"
          content="Discover dining and heritage experiences at Las Casas Quezon City."
        />
      </Helmet>

      <section className="lcqc-booking-hero">
        <img
          className="lcqc-header-logo"
          src="/logo/juico-logo3.png"
          alt="Las Casas Filipinas de Acuzar - Quezon City"
        />
        <h1>Reserve Your Experience</h1>
        <span>
          Timeless heritage. Exceptional dining. Unforgettable moments.
        </span>
      </section>

      <div className="lcqc-booking-container">
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "20px",
            padding: "16px 0",
            flexWrap: "wrap",
          }}
        >
          <Link
            className="lcqc-booking-text-button"
            to="/reservations/account/login"
          >
            Sign In / Register
          </Link>

          <Link
            className="lcqc-booking-text-button"
            to="/reservations/account/dashboard"
          >
            My Reservations
          </Link>
        </div>
        <nav className="lcqc-booking-tabs" aria-label="Reservation category">
          <button
            type="button"
            className={tab === "reservations" ? "active" : ""}
            aria-pressed={tab === "reservations"}
            onClick={() => {
              setTab("reservations");
              setSelected(null);
            }}
          >
            Reservations
          </button>

          <button
            type="button"
            className={tab === "experiences" ? "active" : ""}
            aria-pressed={tab === "experiences"}
            onClick={() => {
              setTab("experiences");
              setSelected(null);
            }}
          >
            Experiences
          </button>
        </nav>

        <section className="lcqc-booking-search">
          <label>
            Number of Guests
            <select value={guests} onChange={(e) => setGuests(e.target.value)}>
              {Array.from({ length: 30 }, (_, index) => index + 1).map(
                (number) => (
                  <option key={number} value={number}>
                    {number} {number === 1 ? "Guest" : "Guests"}
                  </option>
                ),
              )}
            </select>
          </label>

          <label>
            Reservation Date
            <input
              type="date"
              min={manilaToday()}
              value={date}
              onChange={(e) => {
                if (e.target.value) {
                  setDate(e.target.value);
                }
              }}
            />
          </label>

          <label>
            Preferred Time
            <select value={time} onChange={(e) => setTime(e.target.value)}>
              <option value="all">All Times</option>
              <option value="lunch">Lunch</option>
              <option value="dinner">Dinner</option>
            </select>
          </label>

          <button
            type="button"
            className="lcqc-booking-primary"
            disabled={loading}
            onClick={() => setRefreshKey((key) => key + 1)}
          >
            {loading ? "Searching..." : "Find Availability"}
          </button>
        </section>

        {tab === "reservations" && (
          <div className="lcqc-booking-notice">
            Free entrance for diners with a minimum food bill of ₱1,000 per
            person. Terms and conditions apply.
          </div>
        )}

        <div className="lcqc-booking-results-heading">
          <h2>
            {tab === "reservations"
              ? "Dining Reservations"
              : "Discover Our Experiences"}
          </h2>
          <p>
            {guests} {Number(guests) === 1 ? "guest" : "guests"}
            {" · "}
            {new Date(`${date}T00:00:00`).toLocaleDateString("en-PH", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>

        {error && (
          <div role="alert" className="lcqc-booking-empty">
            <h3>Unable to load availability</h3>
            <p>{error}</p>
            <button onClick={() => setRefreshKey((key) => key + 1)}>
              Try Again
            </button>
          </div>
        )}

        {loading && (
          <div className="lcqc-booking-empty">Checking availability...</div>
        )}

        {!loading && !error && visible.length === 0 && (
          <div className="lcqc-booking-empty">
            <h3>Reservations Coming Soon</h3>
            <p>
              We are preparing our online reservation experience. Please check
              back soon.
            </p>
          </div>
        )}

        {!loading &&
          !error &&
          visible.map((item) => (
            <article className="lcqc-booking-card" key={item.id}>
              <div className="lcqc-booking-image">
                {item.image_url ? (
                  <img src={item.image_url} alt={item.name} loading="lazy" />
                ) : (
                  <img
                    className="lcqc-placeholder-logo"
                    src="/logo/juico-logo3.png"
                    alt="Las Casas Quezon City"
                  />
                )}
              </div>

              <div className="lcqc-booking-card-content">
                {item.is_featured && (
                  <span className="lcqc-booking-featured">
                    Featured Experience
                  </span>
                )}

                <h3>{item.name}</h3>

                <p>{item.short_description}</p>

                <strong>{formatPrice(item)}</strong>

                <p className="lcqc-card-payment-policy">
                  {!item.payment_required
                    ? "No advance payment required"
                    : item.deposit_type === "percentage"
                      ? `${item.deposit_percentage}% down payment required`
                      : item.payment_type === "full"
                        ? "Full advance payment required"
                        : "Advance payment required"}
                </p>

                <button
                  type="button"
                  className="lcqc-booking-text-button"
                  onClick={() =>
                    setSelected({
                      experience: item,
                      slot: null,
                    })
                  }
                >
                  More Details
                </button>

                {item.available_slots?.length > 0 ? (
                  <div className="lcqc-booking-slots">
                    {item.available_slots.map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() =>
                          setSelected({
                            experience: item,
                            slot,
                          })
                        }
                      >
                        {formatTime(slot.start_time)}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="lcqc-booking-unavailable">
                    {item.booking_enabled
                      ? "No availability for the selected date."
                      : "Online reservations coming soon."}
                  </p>
                )}
              </div>
            </article>
          ))}

        <p className="lcqc-booking-policy">
          All reservation requests are subject to availability and staff
          approval. Advance payment, when required, will only be requested after
          approval.
        </p>
      </div>

      {selected && (
        <div className="lcqc-booking-overlay">
          <section
            className="lcqc-booking-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Reservation details"
          >
            {!checkoutOpen && (
              <button
                type="button"
                className="lcqc-booking-close"
                aria-label="Close details"
                onClick={() => setSelected(null)}
              >
                ×
              </button>
            )}

            {checkoutOpen && selected.slot ? (
              <GuestCheckout
                experience={selected.experience}
                slot={selected.slot}
                date={date}
                guests={guests}
                onBack={() => setCheckoutOpen(false)}
                onClose={() => {
                  setCheckoutOpen(false);
                  setSelected(null);
                  setRefreshKey((key) => key + 1);
                }}
              />
            ) : (
              <>
                <h2>{selected.experience.name}</h2>

                <p>{selected.experience.description}</p>

                <strong>{formatPrice(selected.experience)}</strong>

                {selected.experience.inclusions && (
                  <>
                    <h3>Inclusions</h3>
                    <p>{selected.experience.inclusions}</p>
                  </>
                )}

                {selected.slot && (
                  <>
                    <h3>Selected Reservation</h3>
                    <p>
                      {date} · {guests} guests
                    </p>

                    <p>
                      {formatTime(selected.slot.start_time)}
                      {" – "}
                      {formatTime(selected.slot.end_time)}
                    </p>
                  </>
                )}

                {selected.experience.terms_and_conditions && (
                  <>
                    <h3>Terms & Conditions</h3>
                    <p>{selected.experience.terms_and_conditions}</p>
                  </>
                )}

                {selected.experience.cancellation_policy && (
                  <>
                    <h3>Cancellation Policy</h3>
                    <p>{selected.experience.cancellation_policy}</p>
                  </>
                )}

                <button
                  type="button"
                  className="lcqc-booking-primary"
                  disabled={!selected.slot}
                  onClick={() => setCheckoutOpen(true)}
                >
                  {selected.slot
                    ? "Select & Continue"
                    : "Select an Available Schedule First"}
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

import "./ReservationTheme.css";
