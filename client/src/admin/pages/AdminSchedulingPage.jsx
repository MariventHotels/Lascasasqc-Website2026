import { useAdminNotifications } from "../services/useAdminNotifications.js";
import { confirmAction, promptAction } from "../services/adminNotifications.js";

import { useEffect, useState } from 'react';

import { getVenues } from '../services/venuesApi.js';

import {
  getSchedulingRecords,
  createSchedulingRecord,
  updateSchedulingRecord,
  updateSchedulingStatus,
} from '../services/schedulingApi.js';

import '../styles/adminSettings.css';

const days = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const emptyForm = {
  day_of_week: 1,
  start_time: '',
  end_time: '',
  max_capacity: 20,
  blocked_date: '',
  reason: '',
};

function SchedulingPage({ type }) {
  const isSlots = type === 'time-slots';

  const title = isSlots
    ? 'Time Slots'
    : 'Blocked Dates';

  const [venues, setVenues] = useState([]);
  const [venueId, setVenueId] = useState('');
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useAdminNotifications(success, error);

  useEffect(() => {
    const controller = new AbortController();

    getVenues(controller.signal)
      .then(result => {
        if (controller.signal.aborted) return;

        setVenues(result.venues);
        setVenueId(result.venues[0]?.id ?? '');

        if (!result.venues.length) {
          setLoading(false);
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(err.message);
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!venueId) return;

    const controller = new AbortController();

    setLoading(true);
    setRecords([]);
    setFormOpen(false);
    setEditing(null);
    setError('');
    setSuccess('');

    getSchedulingRecords(
      type,
      venueId,
      controller.signal
    )
      .then(result => {
        if (!controller.signal.aborted) {
          setRecords(result.records);
        }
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
  }, [venueId, type]);

  function change(name, value) {
    setForm(previous => ({
      ...previous,
      [name]: value,
    }));
  }

  function openForm(record = null) {
    setEditing(record);
    setForm({
      ...emptyForm,
      ...(record ?? {}),
      start_time: record?.start_time?.slice(0, 5) ?? '',
      end_time: record?.end_time?.slice(0, 5) ?? '',
      reason: record?.reason ?? '',
    });
    setFormOpen(true);
    setError('');
    setSuccess('');
  }

  async function reload() {
    const result = await getSchedulingRecords(
      type,
      venueId
    );

    setRecords(result.records);
  }

  async function save(event) {
    event.preventDefault();

    if (busy || !venueId) return;

    setBusy(true);
    setError('');
    setSuccess('');

    const payload = isSlots
      ? {
          venue_id: venueId,
          day_of_week: Number(form.day_of_week),
          start_time: form.start_time,
          end_time: form.end_time,
          max_capacity: Number(form.max_capacity),
        }
      : {
          venue_id: venueId,
          blocked_date: form.blocked_date,
          start_time: form.start_time || null,
          end_time: form.end_time || null,
          reason: form.reason,
        };

    try {
      if (editing) {
        await updateSchedulingRecord(
          type,
          editing.id,
          payload
        );
      } else {
        await createSchedulingRecord(type, payload);
      }

      setFormOpen(false);
      setEditing(null);
      setSuccess('Record saved successfully.');

      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleStatus(record) {
    if (busy) return;

    const action = record.is_active
      ? 'deactivate'
      : 'activate';

    if (!await confirmAction(`Do you want to ${action} this record?`)) {
      return;
    }

    setBusy(true);
    setError('');
    setSuccess('');

    try {
      await updateSchedulingStatus(
        type,
        record.id,
        !record.is_active
      );

      setSuccess('Record status updated successfully.');

      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="lcqc-settings-page">
      <div className="lcqc-dashboard-heading">
        <div>
          <h1>{title}</h1>
          <p>
            {isSlots
              ? 'Manage dining schedules and guest capacity.'
              : 'Manage unavailable dates and special closures.'}
          </p>
        </div>

        <button
          className="lcqc-settings-primary"
          disabled={!venueId || busy || loading}
          onClick={() => openForm()}
        >
          {isSlots ? '+ Add Time Slot' : '+ Block Date'}
        </button>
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

      <section className="lcqc-settings-panel">
        <label className="lcqc-settings-field">
          <span>Select Dining Venue</span>

          <select
            value={venueId}
            disabled={busy}
            onChange={event => setVenueId(event.target.value)}
          >
            {!venues.length && (
              <option value="">No venues available</option>
            )}

            {venues.map(venue => (
              <option key={venue.id} value={venue.id}>
                {venue.name}
                {!venue.is_active ? ' (Inactive)' : ''}
              </option>
            ))}
          </select>
        </label>
      </section>

      {formOpen && (
        <form
          className="lcqc-settings-panel"
          onSubmit={save}
        >
          <fieldset
            className="lcqc-settings-fieldset"
            disabled={busy}
          >
            <h2>
              {editing ? 'Edit' : 'Add'}{' '}
              {isSlots ? 'Time Slot' : 'Blocked Date'}
            </h2>

            <div className="lcqc-settings-grid">
              {isSlots ? (
                <label className="lcqc-settings-field">
                  <span>Day of the Week</span>

                  <select
                    value={form.day_of_week}
                    onChange={event =>
                      change('day_of_week', event.target.value)
                    }
                  >
                    {days.map((day, index) => (
                      <option key={day} value={index}>
                        {day}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className="lcqc-settings-field">
                  <span>Blocked Date</span>

                  <input
                    type="date"
                    required
                    value={form.blocked_date}
                    onChange={event =>
                      change('blocked_date', event.target.value)
                    }
                  />
                </label>
              )}

              {isSlots && (
                <label className="lcqc-settings-field">
                  <span>Maximum Guest Capacity</span>

                  <input
                    type="number"
                    min="1"
                    max="10000"
                    required
                    value={form.max_capacity}
                    onChange={event =>
                      change('max_capacity', event.target.value)
                    }
                  />
                </label>
              )}

              <label className="lcqc-settings-field">
                <span>Start Time</span>

                <input
                  type="time"
                  required={isSlots}
                  value={form.start_time}
                  onChange={event =>
                    change('start_time', event.target.value)
                  }
                />
              </label>

              <label className="lcqc-settings-field">
                <span>End Time</span>

                <input
                  type="time"
                  required={isSlots}
                  value={form.end_time}
                  onChange={event =>
                    change('end_time', event.target.value)
                  }
                />
              </label>
            </div>

            {!isSlots && (
              <>
                <p className="lcqc-settings-description">
                  Leave both time fields empty to block
                  the entire day.
                </p>

                <label className="lcqc-settings-field">
                  <span>Reason</span>

                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={form.reason}
                    onChange={event =>
                      change('reason', event.target.value)
                    }
                  />
                </label>
              </>
            )}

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
              >
                {busy ? 'Saving...' : 'Save Record'}
              </button>
            </div>
          </fieldset>
        </form>
      )}

      <section className="lcqc-settings-panel">
        <h2>{isSlots ? 'Weekly Schedule' : 'Blocked Dates List'}</h2>

        <div className="lcqc-table-wrapper">
          <table className="lcqc-admin-table">
            <thead>
              <tr>
                <th>{isSlots ? 'Day' : 'Date'}</th>
                <th>Time</th>
                <th>{isSlots ? 'Capacity' : 'Reason'}</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5}>Loading records...</td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    No records found for this venue.
                  </td>
                </tr>
              ) : (
                records.map(record => (
                  <tr key={record.id}>
                    <td>
                      {isSlots
                        ? days[record.day_of_week]
                        : record.blocked_date}
                    </td>

                    <td>
                      {record.start_time
                        ? `${record.start_time.slice(0, 5)} - ${record.end_time.slice(0, 5)}`
                        : 'Full Day'}
                    </td>

                    <td>
                      {isSlots
                        ? `${record.max_capacity} guests`
                        : record.reason || '—'}
                    </td>

                    <td>
                      <span className={
                        record.is_active
                          ? 'lcqc-settings-required'
                          : 'lcqc-settings-disabled'
                      }>
                        {record.is_active
                          ? 'Active'
                          : 'Inactive'}
                      </span>
                    </td>

                    <td>
                      <div style={{
                        display: 'flex',
                        gap: '8px',
                        flexWrap: 'wrap',
                      }}>
                        <button
                          className="lcqc-settings-secondary"
                          disabled={busy}
                          onClick={() => openForm(record)}
                        >
                          Edit
                        </button>

                        <button
                          className="lcqc-settings-secondary"
                          disabled={busy}
                          onClick={() => toggleStatus(record)}
                        >
                          {record.is_active
                            ? 'Deactivate'
                            : 'Activate'}
                        </button>
                      </div>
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

export default function AdminSchedulingPage({ type }) {
  return <SchedulingPage key={type} type={type} />;
}
