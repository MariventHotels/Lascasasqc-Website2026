import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  useAdminAuth,
} from "../context/AdminAuthContext.jsx";

import {
  adminRequest,
} from "../services/adminApi.js";

const statusLabels = {
  pending_approval: "Pending Approval",
  pending_payment: "Awaiting Payment",
  confirmed: "Confirmed",
  completed: "Completed",
  declined: "Declined",
  cancelled: "Cancelled",
  expired: "Expired",
  no_show: "No Show",
};

const currencyFormatter = new Intl.NumberFormat(
  "en-PH",
  {
    style: "currency",
    currency: "PHP",
  }
);

function formatDate(value) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Manila",
  }).format(new Date(`${value}T00:00:00+08:00`));
}

function formatTime(value) {
  if (!value) return "";

  return new Intl.DateTimeFormat("en-PH", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "Asia/Manila",
  }).format(new Date(value));
}

export default function AdminDashboardPage() {
  const { admin } = useAdminAuth();

  const [statistics, setStatistics] = useState(null);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);

  const requestRef = useRef(null);

  const loadDashboard = useCallback(async () => {
    if (requestRef.current) return;

    const controller = new AbortController();
    requestRef.current = controller;

    setLoading(true);
    setError("");

    try {
      const result = await adminRequest(
        "/reservations/dashboard",
        {
          signal: controller.signal,
        }
      );

      if (controller.signal.aborted) return;

      setStatistics(result.statistics);
      setReservations(
        result.recent_reservations || []
      );
      setUpdatedAt(result.updated_at);

    } catch (err) {
      if (!controller.signal.aborted) {
        setError(
          err.message ||
          "Unable to load dashboard statistics."
        );
      }
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;

        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }
  }, []);

  useEffect(() => {
    loadDashboard();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadDashboard();
      }
    }, 30000);

    return () => {
      window.clearInterval(interval);
      requestRef.current?.abort();
      requestRef.current = null;
    };
  }, [loadDashboard]);

  const today = new Intl.DateTimeFormat("en-PH", {
    dateStyle: "full",
    timeZone: "Asia/Manila",
  }).format(new Date());

  const cards = [
    {
      label: "Today's Bookings",
      value: statistics?.todays_bookings,
      description: "Reservations scheduled today",
      icon: "01",
      type: "default",
    },
    {
      label: "Pending Approval",
      value: statistics?.pending_approval,
      description: "Requires staff action",
      icon: "02",
      type: "pending",
    },
    {
      label: "Awaiting Payment",
      value: statistics?.awaiting_payment,
      description: "Approved, awaiting payment",
      icon: "03",
      type: "payment",
    },
    {
      label: "Confirmed Reservations",
      value: statistics?.confirmed_reservations,
      description: "Successfully confirmed",
      icon: "04",
      type: "confirmed",
    },
    {
      label: "Confirmed Guests Today",
      value: statistics?.confirmed_guests_today,
      description: "Expected and completed visits",
      icon: "05",
      type: "default",
    },
    {
      label: "Collected Payments",
      value: statistics
        ? currencyFormatter.format(
            Number(statistics.collected_payments)
          )
        : null,
      description: "Verified payments, net of refunds",
      icon: "06",
      type: "confirmed",
    },
  ];

  return (
    <section className="lcqc-dashboard">

      <div className="lcqc-dashboard-heading">
        <div>
          <h1>Dashboard</h1>

          <p>
            Welcome back, {admin?.full_name || "Admin"}.
          </p>
        </div>

        <div className="lcqc-dashboard-controls">
          <span>{today}</span>

          <button
            type="button"
            className="lcqc-dashboard-refresh"
            onClick={loadDashboard}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh Data"}
          </button>
        </div>
      </div>

      {error && (
        <div
          className="lcqc-dashboard-error"
          role="alert"
        >
          {error}

          {statistics && (
            <p>
              Showing previously loaded information.
            </p>
          )}

          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
          >
            Try Again
          </button>
        </div>
      )}

      <div className="lcqc-dashboard-stats">
        {cards.map((item) => (
          <article
            className={
              `lcqc-stat-card lcqc-stat-${item.type}`
            }
            key={item.label}
          >
            <div className="lcqc-stat-heading">
              <span>{item.label}</span>

              <span className="lcqc-stat-index">
                {item.icon}
              </span>
            </div>

            <strong>
              {item.value ?? "—"}
            </strong>

            <small>{item.description}</small>
          </article>
        ))}
      </div>

      <section className="lcqc-dashboard-panel">

        <div className="lcqc-dashboard-panel-heading">
          <div>
            <h2>Recent Reservations</h2>

            <p>
              {statistics
                ? `${statistics.total_reservations} total reservation records`
                : "Latest reservation activity"}
            </p>
          </div>

          {updatedAt && (
            <small>
              Updated at {formatTime(updatedAt)}
            </small>
          )}
        </div>

        <div className="lcqc-table-wrapper">
          <table className="lcqc-admin-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Guest Name</th>
                <th>Experience / Venue</th>
                <th>Date</th>
                <th>Pax</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {reservations.map((item) => (
                <tr key={item.id}>

                  <td>
                    <span
                      className="lcqc-dashboard-reference"
                      title={item.booking_reference}
                    >
                      {item.booking_reference}
                    </span>
                  </td>

                  <td>
                    {[
                      item.customer_first_name,
                      item.customer_last_name,
                    ].filter(Boolean).join(" ") || "—"}
                  </td>

                  <td>
                    <strong>
                      {item.experience_name ||
                        item.dining_venues?.name ||
                        "—"}
                    </strong>

                    {item.experience_name &&
                      item.dining_venues?.name && (
                        <small className="lcqc-dashboard-venue">
                          {item.dining_venues.name}
                        </small>
                    )}
                  </td>

                  <td>
                    {formatDate(item.reservation_date)}
                  </td>

                  <td>{item.guest_count}</td>

                  <td>
                    <span
                      className={
                        `lcqc-dashboard-status ${item.reservation_status}`
                      }
                    >
                      {statusLabels[item.reservation_status] ||
                        item.reservation_status}
                    </span>
                  </td>

                </tr>
              ))}

              {reservations.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <div className="lcqc-empty-state">
                      <strong>
                        {loading
                          ? "Loading reservations..."
                          : error
                            ? "Reservations unavailable"
                            : "No reservations yet"}
                      </strong>

                      <p>
                        {loading
                          ? "Retrieving the latest records."
                          : error
                            ? "Please refresh the dashboard."
                            : "New reservations will appear here."}
                      </p>
                    </div>
                  </td>
                </tr>
              )}

            </tbody>
          </table>
        </div>

        <div className="lcqc-dashboard-footer">
          Showing the latest {reservations.length} reservations.
          Automatically refreshes every 30 seconds.
        </div>

      </section>

    </section>
  );
}