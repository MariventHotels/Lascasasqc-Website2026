import { useAdminNotifications } from "../services/useAdminNotifications.js";

import { useEffect, useState } from 'react';

import {
  getBookingSettings,
  saveVenueSettings,
} from '../services/settingsApi.js';

import '../styles/adminSettings.css';

const numericFields = [
  'min_guests',
  'max_guests',
  'advance_booking_days',
  'minimum_notice_hours',
  'payment_timeout_minutes',
  'payment_deadline_minutes',
];

function prepareForm(settings) {
  const result = { ...settings };

  for (const key of numericFields) {
    result[key] = settings[key] ?? '';
  }

  result.reservation_fee = settings.reservation_fee ?? '';
  result.cancellation_policy = settings.cancellation_policy ?? '';
  result.terms_and_conditions = settings.terms_and_conditions ?? '';

  return result;
}

export default function AdminSettingsPage() {
  const [venues, setVenues] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useAdminNotifications(success, error);

  const selectedVenue = venues.find(
    venue => venue.id === selectedId
  );

  useEffect(() => {
    const controller = new AbortController();

    async function loadSettings() {
      try {
        const result = await getBookingSettings(
          controller.signal
        );

        setVenues(result.venues);

        if (result.venues.length > 0) {
          const first = result.venues[0];

          setSelectedId(first.id);
          setForm(prepareForm(first.settings));
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadSettings();

    return () => controller.abort();
  }, []);

  function selectVenue(id) {
    const venue = venues.find(item => item.id === id);

    setSelectedId(id);
    setForm(venue ? prepareForm(venue.settings) : null);
    setError('');
    setSuccess('');
  }

  function changeField(name, value) {
    setForm(previous => ({
      ...previous,
      [name]: value,
    }));

    setSuccess('');
  }

  function changePaymentRequirement(required) {
    setForm(previous => ({
      ...previous,
      payment_required: required,
      payment_type: required ? 'deposit' : 'none',
      reservation_fee: required ? '' : '0',
    }));

    setSuccess('');
  }

  async function handleSave(event) {
    event.preventDefault();

    if (!selectedId || !form || saving) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const payload = {
        ...form,
        booking_enabled: false,
        approval_required: true,
        reservation_fee:
          form.reservation_fee === ''
            ? null
            : String(form.reservation_fee),
      };

      for (const key of numericFields) {
        payload[key] =
          form[key] === '' ? null : Number(form[key]);
      }

      const result = await saveVenueSettings(
        selectedId,
        payload
      );

      setVenues(previous =>
        previous.map(venue =>
          venue.id === selectedId
            ? {
                ...venue,
                is_configured: true,
                settings: result.settings,
              }
            : venue
        )
      );

      setForm(prepareForm(result.settings));
      setSuccess('Booking settings saved successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function numberField(
    label,
    name,
    min,
    max,
    required = false
  ) {
    return (
      <label className="lcqc-settings-field">
        <span>{label}</span>

        <input
          type="number"
          min={min}
          max={max}
          step="1"
          required={required}
          value={form[name]}
          onChange={event =>
            changeField(name, event.target.value)
          }
        />
      </label>
    );
  }

  return (
    <div className="lcqc-settings-page">
      <div className="lcqc-dashboard-heading">
        <div>
          <h1>Booking Settings</h1>
          <p>
            Manage dining reservation policies,
            fees and booking requirements.
          </p>
        </div>
      </div>

      {error && (
        <div className="lcqc-settings-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="lcqc-settings-success" role="status">
          {success}
        </div>
      )}

      {loading ? (
        <div className="lcqc-settings-panel">
          Loading booking settings...
        </div>
      ) : venues.length === 0 ? (
        <div className="lcqc-settings-panel">
          No dining venues available. Create a dining
          venue first.
        </div>
      ) : (
        <>
          <section className="lcqc-settings-panel">
            <label className="lcqc-settings-field">
              <span>Select Dining Venue</span>

              <select
                value={selectedId}
                disabled={saving}
                onChange={event =>
                  selectVenue(event.target.value)
                }
              >
                {venues.map(venue => (
                  <option key={venue.id} value={venue.id}>
                    {venue.name}
                    {!venue.is_active ? ' (Inactive)' : ''}
                  </option>
                ))}
              </select>
            </label>

            <div className="lcqc-settings-meta">
              <span>
                {selectedVenue?.is_configured
                  ? 'Settings configured'
                  : 'Not yet configured'}
              </span>

              <span>
                {selectedVenue?.is_active
                  ? 'Active venue'
                  : 'Inactive venue'}
              </span>
            </div>
          </section>

          {form && (
            <form onSubmit={handleSave}>
              <fieldset
                disabled={saving}
                className="lcqc-settings-fieldset"
              >
                <section className="lcqc-settings-panel">
                  <h2>Reservation Availability</h2>

                  <p className="lcqc-settings-description">
                    Control how dining reservations
                    are received and approved.
                  </p>

                  <div className="lcqc-settings-switch-row">
                    <div>
                      <strong>Online Bookings</strong>
                      <p>
                        Activation is locked until
                        the reservation system is ready.
                      </p>
                    </div>

                    <span className="lcqc-settings-disabled">
                      Disabled
                    </span>
                  </div>

                  <div className="lcqc-settings-switch-row">
                    <div>
                      <strong>Staff Approval</strong>
                      <p>
                        Reservations must be approved
                        before payment.
                      </p>
                    </div>

                    <span className="lcqc-settings-required">
                      Required
                    </span>
                  </div>
                </section>

                <section className="lcqc-settings-panel">
                  <h2>Payment Configuration</h2>

                  <div className="lcqc-settings-switch-row">
                    <div>
                      <strong>Require Advance Payment</strong>
                      <p>
                        Collect payment after staff approval.
                      </p>
                    </div>

                    <input
                      type="checkbox"
                      aria-label="Require advance payment"
                      checked={form.payment_required}
                      onChange={event =>
                        changePaymentRequirement(
                          event.target.checked
                        )
                      }
                    />
                  </div>

                  <div className="lcqc-settings-grid">
                    <label className="lcqc-settings-field">
                      <span>Payment Type</span>

                      <select
                        disabled={!form.payment_required}
                        value={form.payment_type}
                        onChange={event =>
                          changeField(
                            'payment_type',
                            event.target.value
                          )
                        }
                      >
                        {form.payment_required ? (
                          <>
                            <option value="deposit">
                              Reservation Deposit
                            </option>

                            <option value="full">
                              Full Payment
                            </option>
                          </>
                        ) : (
                          <option value="none">
                            No Advance Payment
                          </option>
                        )}
                      </select>
                    </label>

                    <label className="lcqc-settings-field">
                      <span>Fee Calculation</span>

                      <select
                        disabled={!form.payment_required}
                        value={form.fee_type}
                        onChange={event =>
                          changeField(
                            'fee_type',
                            event.target.value
                          )
                        }
                      >
                        <option value="per_person">
                          Per Person
                        </option>

                        <option value="per_booking">
                          Per Booking
                        </option>
                      </select>
                    </label>

                    <label className="lcqc-settings-field">
                      <span>Reservation Fee (PHP)</span>

                      <input
                        type="number"
                        min="0"
                        max="9999999999.99"
                        step="0.01"
                        disabled={!form.payment_required}
                        value={form.reservation_fee}
                        placeholder="Not configured"
                        onChange={event =>
                          changeField(
                            'reservation_fee',
                            event.target.value
                          )
                        }
                      />
                    </label>

                    <label className="lcqc-settings-field">
                      <span>Currency</span>
                      <input value="PHP" disabled />
                    </label>

                    {numberField(
                      'Payment Deadline After Approval (Minutes)',
                      'payment_deadline_minutes',
                      15,
                      10080,
                      true
                    )}

                    {numberField(
                      'Checkout Timeout (Minutes)',
                      'payment_timeout_minutes',
                      1,
                      120,
                      true
                    )}
                  </div>
                </section>

                <section className="lcqc-settings-panel">
                  <h2>Booking Rules</h2>

                  <div className="lcqc-settings-grid">
                    {numberField(
                      'Minimum Guests',
                      'min_guests',
                      1,
                      10000,
                      true
                    )}

                    {numberField(
                      'Maximum Guests',
                      'max_guests',
                      1,
                      10000
                    )}

                    {numberField(
                      'Advance Booking Days',
                      'advance_booking_days',
                      1,
                      730
                    )}

                    {numberField(
                      'Minimum Booking Notice (Hours)',
                      'minimum_notice_hours',
                      0,
                      17520
                    )}

                    <label className="lcqc-settings-field">
                      <span>Timezone</span>

                      <input
                        value="Asia/Manila"
                        disabled
                      />
                    </label>
                  </div>
                </section>

                <section className="lcqc-settings-panel">
                  <h2>Reservation Policies</h2>

                  <label className="lcqc-settings-field">
                    <span>Cancellation Policy</span>

                    <textarea
                      rows={5}
                      maxLength={5000}
                      value={form.cancellation_policy}
                      placeholder="Enter cancellation and refund policies..."
                      onChange={event =>
                        changeField(
                          'cancellation_policy',
                          event.target.value
                        )
                      }
                    />
                  </label>

                  <label className="lcqc-settings-field">
                    <span>Terms and Conditions</span>

                    <textarea
                      rows={7}
                      maxLength={5000}
                      value={form.terms_and_conditions}
                      placeholder="Enter dining reservation terms..."
                      onChange={event =>
                        changeField(
                          'terms_and_conditions',
                          event.target.value
                        )
                      }
                    />
                  </label>

                  <p className="lcqc-settings-description">
                    Policy versions are automatically
                    tracked when settings are saved.
                  </p>
                </section>

                <div className="lcqc-settings-actions">
                  <button
                    type="button"
                    className="lcqc-settings-secondary"
                    onClick={() => selectVenue(selectedId)}
                  >
                    Reset Changes
                  </button>

                  <button
                    type="submit"
                    className="lcqc-settings-primary"
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save Settings'}
                  </button>
                </div>
              </fieldset>
            </form>
          )}
        </>
      )}
    </div>
  );
}
