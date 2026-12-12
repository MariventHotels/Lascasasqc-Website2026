import { useAdminNotifications } from "../services/useAdminNotifications.js";
import { confirmAction, promptAction } from "../services/adminNotifications.js";
import { useEffect, useState } from "react";

import {
  getReservations,
  getReservationOptions,
  createManualReservation,
  approveReservation,
  declineReservation,
  completeReservation,
} from "../services/reservationsApi.js";

import "../styles/adminSettings.css";
import "../styles/adminReservations.css";
import ReservationPaymentPanel from "../components/ReservationPaymentPanel.jsx";

const statuses = {
  pending_approval: "Pending Approval",
  pending_payment: "Awaiting Payment",
  confirmed: "Confirmed",
  declined: "Declined",
  completed: "Completed",
  cancelled: "Cancelled",
  expired: "Expired",
  no_show: "No Show",
};

const sources = {
  website: "Website",
  facebook: "Facebook / Messenger",
  walk_in: "Walk-in",
  telephone: "Telephone",
  email: "Email",
  other: "Other",
};

const emptyForm = {
  venue_id: "",
  time_slot_id: "",
  reservation_date: "",
  guest_count: 1,
  reservation_source: "facebook",
  customer_first_name: "",
  customer_last_name: "",
  customer_email: "",
  customer_phone: "",
  occasion: "",
  special_requests: "",
  admin_notes: "",
};

function money(value) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number(value ?? 0));
}

function formatTime(value) {
  if (!value) return "—";

  const [hours, minutes] = value.split(":").map(Number);

  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;
}

function manilaToday() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}

export default function AdminReservationsPage() {
  const [reservations, setReservations] = useState([]);
  const [venues, setVenues] = useState([]);
  const [slots, setSlots] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [venueFilter, setVenueFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useAdminNotifications(success, error);

  async function loadData(signal) {
    const [list, options] = await Promise.all([
      getReservations(signal),
      getReservationOptions(signal),
    ]);

    if (signal?.aborted) return;

    setReservations(list.reservations ?? []);
    setVenues(options.venues ?? []);
    setSlots(options.time_slots ?? []);
  }

  useEffect(() => {
    const controller = new AbortController();

    loadData(controller.signal)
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
  }, []);

  async function refresh() {
    setLoading(true);
    setError("");

    try {
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function change(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(["venue_id", "reservation_date"].includes(name)
        ? { time_slot_id: "" }
        : {}),
    }));
  }

  const weekday = form.reservation_date
    ? new Date(`${form.reservation_date}T00:00:00Z`).getUTCDay()
    : -1;

  const availableSlots = slots.filter(
    (slot) =>
      slot.venue_id === form.venue_id &&
      slot.day_of_week === weekday &&
      slot.is_active,
  );

  const query = search.trim().toLowerCase();

  const filtered = reservations.filter((record) => {
    const searchable = [
      record.booking_reference,
      record.customer_first_name,
      record.customer_last_name,
      record.customer_email,
      record.customer_phone,
      record.dining_venues?.name,
      record.experience_name,
    ]
      .join(" ")
      .toLowerCase();

    return (
      (!query || searchable.includes(query)) &&
      (!statusFilter || record.reservation_status === statusFilter) &&
      (!sourceFilter || record.reservation_source === sourceFilter) &&
      (!venueFilter || record.venue_id === venueFilter) &&
      (!dateFilter || record.reservation_date === dateFilter)
    );
  });

  const filterVenues = Array.from(
    new Map([
      ...venues.map((venue) => [venue.id, venue]),
      ...reservations
        .filter((record) => record.dining_venues)
        .map((record) => [
          record.venue_id,
          {
            id: record.venue_id,
            ...record.dining_venues,
          },
        ]),
    ]).values(),
  );

  function openForm() {
    setForm({
      ...emptyForm,
      venue_id: venues[0]?.id ?? "",
    });

    setSelected(null);
    setFormOpen(true);
    setError("");
    setSuccess("");
  }

  async function saveReservation(event) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const result = await createManualReservation({
        ...form,
        guest_count: Number(form.guest_count),
      });

      setFormOpen(false);
      setForm(emptyForm);
      setSuccess(result.message);

      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function performAction(record, action) {
    if (busy) return;

    let reason = "";

    if (action === "decline") {
      reason = await promptAction(
        "Enter the reason for declining this reservation:",
      );

      if (!reason?.trim()) return;
    } else {
      const confirmed = await confirmAction(
        `Do you want to ${action} reservation ${record.booking_reference}?`,
      );

      if (!confirmed) return;
    }

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      let result;

      if (action === "approve") {
        result = await approveReservation(record.id);
      } else if (action === "decline") {
        result = await declineReservation(record.id, reason.trim());
      } else if (action === "complete") {
        result = await completeReservation(record.id);
      }

      const updatedReservation = result.reservation;

      setSelected((previous) =>
        previous?.id === record.id
          ? { ...previous, ...updatedReservation }
          : previous,
      );

      setReservations((previous) =>
        previous.map((item) =>
          item.id === record.id ? { ...item, ...updatedReservation } : item,
        ),
      );

      setSuccess(result.message);

      try {
        await loadData();
      } catch {
        setSuccess(
          `${result.message} Please refresh to retrieve the latest records.`,
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const metrics = [
    ["Total Reservations", reservations.length],
    [
      "Pending Approval",
      reservations.filter((r) => r.reservation_status === "pending_approval")
        .length,
    ],
    [
      "Awaiting Payment",
      reservations.filter((r) => r.reservation_status === "pending_payment")
        .length,
    ],
    [
      "Confirmed",
      reservations.filter((r) => r.reservation_status === "confirmed").length,
    ],
  ];

  return (
    <div className="lcqc-reservations-page">
      <div className="lcqc-dashboard-heading">
        <div>
          <h1>Reservations</h1>
          <p>Manage dining reservations from all booking channels.</p>
        </div>

        <div className="lcqc-reservation-actions">
          <button
            className="lcqc-settings-secondary"
            disabled={loading || busy}
            onClick={refresh}
          >
            Refresh
          </button>

          <button
            className="lcqc-settings-primary"
            disabled={loading || busy || !venues.length}
            onClick={openForm}
          >
            + Manual Reservation
          </button>
        </div>
      </div>

      {error && (
        <div className="lcqc-reservation-message error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="lcqc-reservation-message success" role="status">
          {success}
        </div>
      )}

      <div className="lcqc-reservation-metrics">
        {metrics.map(([label, value]) => (
          <div className="lcqc-reservation-metric" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      {!loading && !venues.length && (
        <section className="lcqc-settings-panel">
          Activate a dining venue and configure its time slots before creating
          reservations.
        </section>
      )}

      {formOpen && (
        <form className="lcqc-settings-panel" onSubmit={saveReservation}>
          <fieldset className="lcqc-settings-fieldset" disabled={busy}>
            <h2>New Manual Reservation</h2>

            <p className="lcqc-reservation-description">
              Record bookings received outside the website. All requests require
              staff approval.
            </p>

            <h3>Reservation Information</h3>

            <div className="lcqc-settings-grid">
              <label className="lcqc-settings-field">
                <span>Booking Source *</span>

                <select
                  value={form.reservation_source}
                  onChange={(e) => change("reservation_source", e.target.value)}
                >
                  {Object.entries(sources)
                    .filter(([key]) => key !== "website")
                    .map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                </select>
              </label>

              <label className="lcqc-settings-field">
                <span>Dining Venue *</span>

                <select
                  required
                  value={form.venue_id}
                  onChange={(e) => change("venue_id", e.target.value)}
                >
                  <option value="">Select venue</option>

                  {venues.map((venue) => (
                    <option key={venue.id} value={venue.id}>
                      {venue.name} ({venue.slug})
                    </option>
                  ))}
                </select>
              </label>

              <label className="lcqc-settings-field">
                <span>Reservation Date *</span>

                <input
                  type="date"
                  min={manilaToday()}
                  required
                  value={form.reservation_date}
                  onChange={(e) => change("reservation_date", e.target.value)}
                />
              </label>

              <label className="lcqc-settings-field">
                <span>Time Slot *</span>

                <select
                  required
                  value={form.time_slot_id}
                  onChange={(e) => change("time_slot_id", e.target.value)}
                >
                  <option value="">
                    {availableSlots.length
                      ? "Select time slot"
                      : "No matching active time slots"}
                  </option>

                  {availableSlots.map((slot) => (
                    <option key={slot.id} value={slot.id}>
                      {formatTime(slot.start_time)}
                      {" – "}
                      {formatTime(slot.end_time)}
                      {" (Capacity: "}
                      {slot.max_capacity}
                      {")"}
                    </option>
                  ))}
                </select>
              </label>

              <label className="lcqc-settings-field">
                <span>Number of Guests *</span>

                <input
                  type="number"
                  min="1"
                  max="10000"
                  required
                  value={form.guest_count}
                  onChange={(e) => change("guest_count", e.target.value)}
                />
              </label>

              <label className="lcqc-settings-field">
                <span>Occasion</span>

                <input
                  maxLength={120}
                  placeholder="Birthday, anniversary, etc."
                  value={form.occasion}
                  onChange={(e) => change("occasion", e.target.value)}
                />
              </label>
            </div>

            <h3>Customer Information</h3>

            <div className="lcqc-settings-grid">
              {[
                ["customer_first_name", "First Name *", "text", 120, true],
                ["customer_last_name", "Last Name *", "text", 120, true],
                ["customer_email", "Email Address", "email", 254, false],
                ["customer_phone", "Contact Number", "tel", 50, false],
              ].map(([name, label, type, max, required]) => (
                <label className="lcqc-settings-field" key={name}>
                  <span>{label}</span>

                  <input
                    type={type}
                    maxLength={max}
                    required={required}
                    value={form[name]}
                    onChange={(e) => change(name, e.target.value)}
                  />
                </label>
              ))}
            </div>

            <label className="lcqc-settings-field">
              <span>Special Requests</span>

              <textarea
                rows={3}
                maxLength={2000}
                value={form.special_requests}
                onChange={(e) => change("special_requests", e.target.value)}
              />
            </label>

            <label className="lcqc-settings-field">
              <span>Internal Staff Notes</span>

              <textarea
                rows={3}
                maxLength={2000}
                value={form.admin_notes}
                onChange={(e) => change("admin_notes", e.target.value)}
              />
            </label>

            <div className="lcqc-settings-actions">
              <button
                type="button"
                className="lcqc-settings-secondary"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="lcqc-settings-primary"
                disabled={!form.time_slot_id || busy}
              >
                {busy ? "Saving..." : "Create Reservation"}
              </button>
            </div>
          </fieldset>
        </form>
      )}

      {selected && (
        <section className="lcqc-settings-panel">
          <div className="lcqc-reservation-detail-heading">
            <div>
              <h2>Reservation Details</h2>
              <p>{selected.booking_reference}</p>
            </div>

            <button
              className="lcqc-settings-secondary"
              onClick={() => setSelected(null)}
            >
              Close
            </button>
          </div>

          <div className="lcqc-reservation-details">
            {[
              [
                "Customer",
                `${selected.customer_first_name} ${selected.customer_last_name}`,
              ],
              ["Email", selected.customer_email],
              ["Contact Number", selected.customer_phone],
              ["Venue", selected.dining_venues?.name],
              ["Experience", selected.experience_name || "Regular Dining"],
              ["Date", selected.reservation_date],
              [
                "Schedule",
                `${formatTime(selected.start_time)} – ${formatTime(selected.end_time)}`,
              ],
              ["Guests", selected.guest_count],
              ["Source", sources[selected.reservation_source]],
              ["Occasion", selected.occasion],
              ...(selected.booking_total_amount != null
                ? [["Total Reservation Amount", money(selected.booking_total_amount)]]
                : []),
              ["Required Advance Payment", money(selected.total_amount)],
              ...(selected.remaining_balance != null
                ? [["Balance After Advance Payment", money(selected.remaining_balance)]]
                : []),
              ["Reservation Status", statuses[selected.reservation_status]],
              ["Payment Status", selected.payment_status?.replaceAll("_", " ")],
              [
                "Payment Deadline",
                selected.hold_expires_at
                  ? new Date(selected.hold_expires_at).toLocaleString("en-PH", {
                      timeZone: "Asia/Manila",
                    })
                  : "—",
              ],
              ["Special Requests", selected.special_requests],
              ["Staff Notes", selected.admin_notes],
              ["Decline Reason", selected.decline_reason],
            ].map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <strong>{value ?? "—"}</strong>
              </div>
            ))}
          </div>

          <div className="lcqc-reservation-actions">
            {selected.reservation_status === "pending_approval" && (
              <>
                <button
                  className="lcqc-settings-primary"
                  disabled={busy}
                  onClick={() => performAction(selected, "approve")}
                >
                  {busy ? 'Processing...' : 'Approve Reservation'}
                </button>

                <button
                  className="lcqc-reservation-danger"
                  disabled={busy}
                  onClick={() => performAction(selected, "decline")}
                >
                  {busy ? 'Processing...' : 'Decline Reservation'}
                </button>
              </>
            )}

            {selected.reservation_status === "confirmed" &&
              ["paid", "not_required"].includes(selected.payment_status) && (
                <button
                  className="lcqc-settings-primary"
                  disabled={busy}
                  onClick={() => performAction(selected, "complete")}
                >
                  Mark as Completed
                </button>
              )}

            {selected.reservation_status === "pending_payment" && (
              <ReservationPaymentPanel
                key={selected.id}
                reservation={selected}
              />
            )}
          </div>
        </section>
      )}

      <section className="lcqc-settings-panel">
        <h2>Reservation Records</h2>

        <div className="lcqc-reservation-filters">
          <input
            placeholder="Search name, reference or contact..."
            aria-label="Search reservations"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>

            {Object.entries(statuses).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
          >
            <option value="">All Sources</option>

            {Object.entries(sources).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by venue"
            value={venueFilter}
            onChange={(e) => setVenueFilter(e.target.value)}
          >
            <option value="">All Venues</option>

            {filterVenues.map((venue) => (
              <option key={venue.id} value={venue.id}>
                {venue.name} ({venue.slug})
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="Filter by date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />

          <button
            className="lcqc-settings-secondary"
            onClick={() => {
              setSearch("");
              setStatusFilter("");
              setSourceFilter("");
              setVenueFilter("");
              setDateFilter("");
            }}
          >
            Clear Filters
          </button>
        </div>

        <p className="lcqc-reservation-description">
          Showing {filtered.length} of {reservations.length}
          {" loaded reservations (latest 200 maximum)."}
        </p>

        <div className="lcqc-table-wrapper">
          <table className="lcqc-admin-table">
            <thead>
              <tr>
                <th>Customer / Reference</th>
                <th>Venue / Experience / Schedule</th>
                <th>Source</th>
                <th>Guests</th>
                <th>Advance Payment</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7}>Loading reservations...</td>
                </tr>
              ) : !filtered.length ? (
                <tr>
                  <td colSpan={7}>No reservations found.</td>
                </tr>
              ) : (
                filtered.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <strong>
                        {record.customer_first_name} {record.customer_last_name}
                      </strong>

                      <small className="lcqc-reservation-reference">
                        {record.booking_reference}
                      </small>
                    </td>

                    <td>
                      {record.dining_venues?.name ?? "—"}
                      {record.experience_name && (
                        <small className="lcqc-reservation-reference">
                          {record.experience_name}
                        </small>
                      )}

                      <small className="lcqc-reservation-reference">
                        {record.reservation_date}
                        {" · "}
                        {formatTime(record.start_time)}
                      </small>
                    </td>

                    <td>{sources[record.reservation_source]}</td>

                    <td>{record.guest_count}</td>

                    <td>{money(record.total_amount)}</td>

                    <td>
                      <span
                        className={`lcqc-reservation-status ${record.reservation_status}`}
                      >
                        {statuses[record.reservation_status]}
                      </span>
                    </td>

                    <td>
                      <button
                        className="lcqc-settings-secondary"
                        disabled={busy}
                        onClick={() => {
                          setSelected(record);
                          setFormOpen(false);
                          setError("");
                          setSuccess("");
                        }}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
