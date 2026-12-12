import { useAdminNotifications } from "../services/useAdminNotifications.js";
import { confirmAction, promptAction } from "../services/adminNotifications.js";
import { useEffect, useState } from "react";

import {
  getExperiences,
  getExperienceOptions,
  getExperience,
  createExperience,
  updateExperience,
  updateExperienceStatus,
  saveExperienceSchedules,
} from "../services/experiencesApi";

import "../styles/adminExperiences.css";

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const CATEGORIES = {
  dining: "Dining",
  buffet: "Buffet",
  afternoon_tea: "Afternoon Tea",
  heritage_tour: "Heritage Tour",
  costume_rental: "Costume Rental",
  special_event: "Special Event",
  other: "Other",
};

const EMPTY = {
  venue_id: "",
  name: "",
  category: "dining",
  short_description: "",
  description: "",
  inclusions: "",
  image_url: "",
  adult_price: "",
  child_price: "",
  pricing_type: "per_person",
  duration_minutes: "",
  min_guests: 1,
  max_guests: "",
  payment_required: true,
  payment_type: "deposit",
  deposit_amount: "",
  deposit_type: "per_person",
  deposit_percentage: "",
  terms_and_conditions: "",
  cancellation_policy: "",
  is_featured: false,
  sort_order: 0,
};

const peso = (value) =>
  value == null || value === ""
    ? "Not configured"
    : Number(value).toLocaleString("en-PH", {
        style: "currency",
        currency: "PHP",
      });

function Field({ label, children, wide = false }) {
  return (
    <label className={`lcqc-exp-field ${wide ? "wide" : ""}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export default function AdminExperiencesPage() {
  const [experiences, setExperiences] = useState([]);
  const [venues, setVenues] = useState([]);
  const [slots, setSlots] = useState([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [selectedSlots, setSelectedSlots] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useAdminNotifications(success, error);

  async function load() {
    setLoading(true);
    setError("");

    try {
      const [list, options] = await Promise.all([
        getExperiences(),
        getExperienceOptions(),
      ]);

      setExperiences(list.experiences || []);
      setVenues(options.venues || []);
      setSlots(options.time_slots || []);
    } catch (err) {
      setError(err.message || "Unable to load experiences.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function change(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function openNew() {
    setEditingId(null);
    setForm({
      ...EMPTY,
      venue_id: venues[0]?.id || "",
    });
    setSelectedSlots([]);
    setError("");
    setSuccess("");
    setEditorOpen(true);
  }

  async function openEdit(id) {
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const { experience } = await getExperience(id);

      const values = Object.fromEntries(
        Object.keys(EMPTY).map((key) => [key, experience[key] ?? EMPTY[key]]),
      );

      setForm(values);
      setEditingId(id);
      setSelectedSlots(
        (experience.dining_experience_time_slots || []).map(
          (slot) => slot.time_slot_id,
        ),
      );
      setEditorOpen(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function toggleSlot(id) {
    setSelectedSlots((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    );
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    let savedId = editingId;

    try {
      const result = editingId
        ? await updateExperience(editingId, form)
        : await createExperience(form);

      savedId = result.experience.id;

      // Preserve the ID if schedule assignment fails.
      setEditingId(savedId);

      await saveExperienceSchedules(savedId, selectedSlots);

      setEditorOpen(false);
      await load();
      setSuccess("Experience saved successfully.");
    } catch (err) {
      setError(
        savedId
          ? `${err.message} Review the saved experience and retry if necessary.`
          : err.message,
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(experience) {
    const action = experience.is_active ? "Deactivate" : "Activate";

    if (!await confirmAction(`${action} ${experience.name}?`)) {
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await updateExperienceStatus(experience.id, !experience.is_active);

      await load();
      setSuccess(`Experience ${action.toLowerCase()}d.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const visible = experiences.filter((item) => {
    const matchesSearch = [item.name, item.dining_venues?.name, item.category]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchesSearch && (category === "all" || item.category === category);
  });

  const venueSlots = slots.filter((slot) => slot.venue_id === form.venue_id);

  return (
    <div className="lcqc-exp-page">
      <header className="lcqc-exp-heading">
        <div>
          <p className="lcqc-exp-eyebrow">RESERVATION MANAGEMENT</p>
          <h1>Dining & Experiences</h1>
          <p>Manage dining offers, packages, tours, rates and availability.</p>
        </div>

        <button
          className="lcqc-exp-primary"
          onClick={openNew}
          disabled={saving || loading || !venues.length}
        >
          + Add Experience
        </button>
      </header>

      {error && (
        <div role="alert" className="lcqc-exp-error">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="lcqc-exp-success">
          {success}
        </div>
      )}

      <div className="lcqc-exp-metrics">
        {[
          ["Total Experiences", experiences.length],
          ["Active", experiences.filter((x) => x.is_active).length],
          ["Featured", experiences.filter((x) => x.is_featured).length],
          [
            "Online Booking",
            experiences.filter((x) => x.booking_enabled).length,
          ],
        ].map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      {editorOpen && (
        <form className="lcqc-exp-editor" onSubmit={save}>
          <div className="lcqc-exp-section-heading">
            <h2>{editingId ? "Edit Experience" : "New Experience"}</h2>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              disabled={saving}
            >
              Close
            </button>
          </div>

          <fieldset disabled={saving}>
            <h3>General Information</h3>

            <div className="lcqc-exp-form-grid">
              <Field label="Experience Name *">
                <input
                  required
                  maxLength={150}
                  value={form.name}
                  onChange={(e) => change("name", e.target.value)}
                />
              </Field>

              <Field label="Physical Venue *">
                <select
                  required
                  disabled={Boolean(editingId)}
                  value={form.venue_id}
                  onChange={(e) => {
                    change("venue_id", e.target.value);
                    setSelectedSlots([]);
                  }}
                >
                  <option value="">Select venue</option>
                  {venues.map((venue) => (
                    <option key={venue.id} value={venue.id}>
                      {venue.name} ({venue.slug})
                      {!venue.is_active ? " — Inactive" : ""}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Category">
                <select
                  value={form.category}
                  onChange={(e) => change("category", e.target.value)}
                >
                  {Object.entries(CATEGORIES).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Duration (minutes)">
                <input
                  type="number"
                  min="1"
                  max="1440"
                  value={form.duration_minutes}
                  onChange={(e) => change("duration_minutes", e.target.value)}
                />
              </Field>

              <Field label="Image URL (HTTPS)" wide>
                <input
                  type="url"
                  value={form.image_url}
                  onChange={(e) => change("image_url", e.target.value)}
                />
              </Field>

              <Field label="Short Description" wide>
                <textarea
                  rows="2"
                  maxLength={500}
                  value={form.short_description}
                  onChange={(e) => change("short_description", e.target.value)}
                />
              </Field>

              <Field label="Full Description" wide>
                <textarea
                  rows="4"
                  value={form.description}
                  onChange={(e) => change("description", e.target.value)}
                />
              </Field>

              <Field label="Inclusions" wide>
                <textarea
                  rows="3"
                  value={form.inclusions}
                  onChange={(e) => change("inclusions", e.target.value)}
                />
              </Field>
            </div>

            <h3>Pricing & Guest Requirements</h3>

            <div className="lcqc-exp-form-grid">
              <Field label="Pricing Type">
                <select
                  value={form.pricing_type}
                  onChange={(e) => change("pricing_type", e.target.value)}
                >
                  <option value="per_person">Per Person</option>
                  <option value="per_booking">Per Booking</option>
                  <option value="on_request">On Request / À la Carte</option>
                </select>
              </Field>

              <Field label="Adult / Base Price (PHP)">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.adult_price}
                  onChange={(e) => change("adult_price", e.target.value)}
                />
              </Field>

              <Field label="Child Price (PHP)">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.child_price}
                  onChange={(e) => change("child_price", e.target.value)}
                />
              </Field>

              <Field label="Minimum Guests">
                <input
                  type="number"
                  min="1"
                  required
                  value={form.min_guests}
                  onChange={(e) => change("min_guests", e.target.value)}
                />
              </Field>

              <Field label="Maximum Guests">
                <input
                  type="number"
                  min={form.min_guests}
                  value={form.max_guests}
                  onChange={(e) => change("max_guests", e.target.value)}
                />
              </Field>
            </div>

            <h3>Payment Settings</h3>

            <label className="lcqc-exp-check">
              <input
                type="checkbox"
                checked={form.payment_required}
                onChange={(e) =>
                  setForm((previous) => ({
                    ...previous,
                    payment_required: e.target.checked,
                    payment_type: e.target.checked ? "deposit" : "none",
                    deposit_type: "per_person",
                    deposit_amount: "",
                    deposit_percentage: "",
                  }))
                }
              />
              Advance payment required after approval
            </label>

            {form.payment_required && (
              <div className="lcqc-exp-form-grid">
                <Field label="Payment Type">
                  <select
                    value={form.payment_type}
                    onChange={(e) =>
                      setForm((previous) => ({
                        ...previous,
                        payment_type: e.target.value,
                        deposit_type: "per_person",
                        deposit_amount: "",
                        deposit_percentage: "",
                      }))
                    }
                  >
                    <option value="deposit">Deposit / Down Payment</option>
                    <option value="full">Full Payment</option>
                  </select>
                </Field>

                {form.payment_type === "deposit" && (
                  <>
                    <Field label="Deposit Basis">
                      <select
                        value={form.deposit_type}
                        onChange={(e) =>
                          setForm((previous) => ({
                            ...previous,
                            deposit_type: e.target.value,
                            deposit_amount: "",
                            deposit_percentage: "",
                          }))
                        }
                      >
                        <option value="per_person">
                          Fixed Amount Per Person
                        </option>

                        <option value="per_booking">
                          Fixed Amount Per Booking
                        </option>

                        <option value="percentage">
                          Percentage of Total Booking
                        </option>
                      </select>
                    </Field>

                    {form.deposit_type === "percentage" ? (
                      <>
                        <Field label="Down Payment Percentage (%)">
                          <input
                            type="number"
                            min="0.01"
                            max="100"
                            step="0.01"
                            required
                            placeholder="50"
                            value={form.deposit_percentage}
                            onChange={(e) =>
                              change("deposit_percentage", e.target.value)
                            }
                          />
                        </Field>

                        <Field label="Remaining Balance (%)">
                          <input
                            type="text"
                            readOnly
                            value={
                              form.deposit_percentage !== "" &&
                              Number(form.deposit_percentage) > 0 &&
                              Number(form.deposit_percentage) <= 100
                                ? `${(
                                    100 - Number(form.deposit_percentage)
                                  ).toFixed(2)}%`
                                : "Not configured"
                            }
                          />
                        </Field>

                        <div className="lcqc-exp-muted">
                          The required advance payment will be calculated
                          automatically based on the total booking value.
                        </div>

                        {(form.pricing_type === "on_request" ||
                          !form.adult_price ||
                          Number(form.adult_price) <= 0) && (
                          <p className="lcqc-exp-muted">
                            A valid fixed booking price must be configured
                            before this experience can accept percentage-based
                            bookings.
                          </p>
                        )}
                      </>
                    ) : (
                      <Field label="Deposit Amount (PHP)">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={form.deposit_amount}
                          onChange={(e) =>
                            change("deposit_amount", e.target.value)
                          }
                        />
                      </Field>
                    )}
                  </>
                )}

                {form.payment_type === "full" && (
                  <p className="lcqc-exp-muted">
                    Guests must settle the full booking value after staff
                    approval.
                  </p>
                )}
              </div>
            )}

            {!form.payment_required && (
              <p className="lcqc-exp-muted">
                No advance payment is required. Reservations will be confirmed
                upon staff approval.
              </p>
            )}

            <h3>Operating Schedules</h3>
            <p className="lcqc-exp-muted">
              Assign existing time slots from the selected venue. Capacity is
              shared with other reservations at that venue.
            </p>

            <div className="lcqc-exp-schedules">
              {venueSlots.length === 0 && (
                <p>No time slots configured for this venue.</p>
              )}

              {DAYS.map((day, index) => {
                const daily = venueSlots.filter(
                  (slot) => Number(slot.day_of_week) === index,
                );

                if (!daily.length) return null;

                return (
                  <div key={day} className="lcqc-exp-day">
                    <strong>{day}</strong>
                    {daily.map((slot) => (
                      <label className="lcqc-exp-check" key={slot.id}>
                        <input
                          type="checkbox"
                          checked={selectedSlots.includes(slot.id)}
                          onChange={() => toggleSlot(slot.id)}
                        />
                        <span>
                          {slot.start_time.slice(0, 5)}
                          {" – "}
                          {slot.end_time.slice(0, 5)}
                          {" · "}
                          {slot.max_capacity} guests
                          {!slot.is_active ? " · Inactive" : ""}
                        </span>
                      </label>
                    ))}
                  </div>
                );
              })}
            </div>

            <h3>Policies & Conditions</h3>

            <div className="lcqc-exp-form-grid">
              <Field label="Terms and Conditions" wide>
                <textarea
                  rows="4"
                  value={form.terms_and_conditions}
                  onChange={(e) =>
                    change("terms_and_conditions", e.target.value)
                  }
                />
              </Field>

              <Field label="Cancellation Policy" wide>
                <textarea
                  rows="3"
                  value={form.cancellation_policy}
                  onChange={(e) =>
                    change("cancellation_policy", e.target.value)
                  }
                />
              </Field>

              <Field label="Display Order">
                <input
                  type="number"
                  min="0"
                  max="9999"
                  value={form.sort_order}
                  onChange={(e) => change("sort_order", e.target.value)}
                />
              </Field>
            </div>

            <label className="lcqc-exp-check">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => change("is_featured", e.target.checked)}
              />
              Feature this experience on the booking page
            </label>

            <div className="lcqc-exp-actions">
              <button type="button" onClick={() => setEditorOpen(false)}>
                Cancel
              </button>

              <button type="submit" className="lcqc-exp-primary">
                {saving ? "Saving..." : "Save Experience"}
              </button>
            </div>
          </fieldset>
        </form>
      )}

      <section className="lcqc-exp-list">
        <div className="lcqc-exp-filters">
          <input
            placeholder="Search experiences..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="all">All Categories</option>
            {Object.entries(CATEGORIES).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <button onClick={load} disabled={loading || saving}>
            Refresh
          </button>
        </div>

        {loading ? (
          <p>Loading experiences...</p>
        ) : visible.length === 0 ? (
          <div className="lcqc-exp-empty">
            <h3>No experiences found</h3>
            <p>Create an experience to get started.</p>
          </div>
        ) : (
          <div className="lcqc-exp-cards">
            {visible.map((item) => (
              <article className="lcqc-exp-card" key={item.id}>
                {item.image_url ? (
                  <img src={item.image_url} alt={item.name} loading="lazy" />
                ) : (
                  <div className="lcqc-exp-placeholder">
                    LAS CASAS QUEZON CITY
                  </div>
                )}

                <div className="lcqc-exp-card-body">
                  <div className="lcqc-exp-tags">
                    <span>{CATEGORIES[item.category]}</span>
                    <span>{item.is_active ? "Active" : "Inactive"}</span>
                    {item.is_featured && <span>Featured</span>}
                  </div>

                  <h3>{item.name}</h3>

                  <p className="lcqc-exp-muted">{item.dining_venues?.name}</p>

                  <p>{item.short_description || "No description yet."}</p>

                  <strong>
                    {item.pricing_type === "on_request"
                      ? "On Request / À la Carte"
                      : peso(item.adult_price)}
                  </strong>

                  <p className="lcqc-exp-muted">
                    Online booking:{" "}
                    {item.booking_enabled ? "Enabled" : "Disabled"}
                  </p>

                  <div className="lcqc-exp-actions">
                    <button onClick={() => openEdit(item.id)} disabled={saving}>
                      Edit
                    </button>

                    <button
                      onClick={() => toggleStatus(item)}
                      disabled={saving}
                    >
                      {item.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
