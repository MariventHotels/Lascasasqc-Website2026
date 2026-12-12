import { useAdminNotifications } from "../services/useAdminNotifications.js";
import { confirmAction, promptAction } from "../services/adminNotifications.js";
import { useEffect, useState } from 'react';

import {
  getVenues,
  createVenue,
  updateVenue,
  updateVenueStatus,
} from '../services/venuesApi.js';

import '../styles/adminVenues.css';

const emptyForm = {
  name: '',
  description: '',
  image_url: '',
  sort_order: 0,
};

export default function AdminVenuesPage() {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useAdminNotifications(success, error);

  const [formOpen, setFormOpen] = useState(false);
  const [editingVenue, setEditingVenue] = useState(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(null);

  async function loadVenues(signal) {
    setLoading(true);
    setError('');

    try {
      const response = await getVenues(signal);

      if (!signal?.aborted) {
        setVenues(response.venues);
      }
    } catch (err) {
      if (!signal?.aborted) {
        setError(err.message || 'Unable to load venues.');
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    loadVenues(controller.signal);

    return () => controller.abort();
  }, []);

  const filteredVenues = venues.filter((venue) => {
    const query = search.trim().toLowerCase();

    return (
      venue.name.toLowerCase().includes(query) ||
      venue.slug.toLowerCase().includes(query) ||
      (venue.description || '')
        .toLowerCase()
        .includes(query)
    );
  });

  function openAddForm() {
    setEditingVenue(null);
    setForm({ ...emptyForm });
    setFormError('');
    setSuccess('');
    setFormOpen(true);
  }

  function openEditForm(venue) {
    setEditingVenue(venue);

    setForm({
      name: venue.name,
      description: venue.description || '',
      image_url: venue.image_url || '',
      sort_order: venue.sort_order,
    });

    setFormError('');
    setSuccess('');
    setFormOpen(true);
  }

  function closeForm() {
    if (saving) return;

    setFormOpen(false);
    setEditingVenue(null);
    setFormError('');
    setForm({ ...emptyForm });
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setFormError('');
    setSuccess('');

    try {
      const details = {
        name: form.name.trim(),
        description: form.description.trim(),
        image_url: form.image_url.trim(),
        sort_order: Number(form.sort_order),
      };

      const response = editingVenue
        ? await updateVenue(editingVenue.id, details)
        : await createVenue(details);

      setSuccess(response.message);
      setFormOpen(false);
      setEditingVenue(null);
      setForm({ ...emptyForm });

      await loadVenues();
    } catch (err) {
      setFormError(
        err.message || 'Unable to save venue.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(venue) {
    if (updatingStatus) return;

    const nextStatus = !venue.is_active;
    const action = nextStatus
      ? 'activate'
      : 'deactivate';

    const confirmed = await confirmAction(
      `Are you sure you want to ${action} "${venue.name}"?`
    );

    if (!confirmed) return;

    setUpdatingStatus(venue.id);
    setError('');
    setSuccess('');

    try {
      const response = await updateVenueStatus(
        venue.id,
        nextStatus
      );

      setSuccess(response.message);

      await loadVenues();
    } catch (err) {
      setError(
        err.message || 'Unable to update venue status.'
      );
    } finally {
      setUpdatingStatus(null);
    }
  }

  return (
    <section className="lcqc-venues">

      <div className="lcqc-dashboard-heading">
        <div>
          <h1>Dining Venues</h1>
          <p>Manage your available dining locations.</p>
        </div>

        <button
          type="button"
          className="lcqc-venue-primary"
          onClick={openAddForm}
          disabled={formOpen || saving || !!updatingStatus}
        >
          + Add Venue
        </button>
      </div>

      {error && (
        <div className="lcqc-venue-error" role="alert">
          {error}

          <button
            type="button"
            onClick={() => loadVenues()}
            disabled={loading}
          >
            Retry
          </button>
        </div>
      )}

      {success && (
        <div
          className="lcqc-venue-success"
          role="status"
        >
          {success}
        </div>
      )}

      {formOpen && (
        <section className="lcqc-venue-form-panel">

          <h2>
            {editingVenue ? 'Edit Venue' : 'Add Venue'}
          </h2>

          <p>
            {editingVenue
              ? 'Update the dining venue information.'
              : 'New venues are inactive by default.'}
          </p>

          {formError && (
            <div
              className="lcqc-venue-error"
              role="alert"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit}>

            <fieldset disabled={saving}>

              <div className="lcqc-venue-form-grid">

                <div className="lcqc-venue-field">
                  <label htmlFor="venue-name">
                    Venue Name *
                  </label>

                  <input
                    id="venue-name"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    maxLength={120}
                    placeholder="Enter venue name"
                    required
                  />
                </div>

                <div className="lcqc-venue-field">
                  <label htmlFor="venue-order">
                    Sort Order
                  </label>

                  <input
                    id="venue-order"
                    name="sort_order"
                    type="number"
                    min={0}
                    max={9999}
                    step={1}
                    value={form.sort_order}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="lcqc-venue-field lcqc-venue-full">
                  <label htmlFor="venue-description">
                    Description
                  </label>

                  <textarea
                    id="venue-description"
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    maxLength={3000}
                    rows={4}
                    placeholder="Describe the dining venue"
                  />
                </div>

                <div className="lcqc-venue-field lcqc-venue-full">
                  <label htmlFor="venue-image">
                    Image URL
                  </label>

                  <input
                    id="venue-image"
                    name="image_url"
                    type="url"
                    value={form.image_url}
                    onChange={handleChange}
                    maxLength={2048}
                    placeholder="https://example.com/image.jpg"
                  />

                  <small>
                    Optional. Use an HTTPS image URL.
                  </small>
                </div>

              </div>

              <div className="lcqc-venue-form-actions">

                <button
                  type="button"
                  className="lcqc-venue-secondary"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="lcqc-venue-primary"
                >
                  {saving
                    ? 'Saving...'
                    : editingVenue
                      ? 'Save Changes'
                      : 'Create Venue'}
                </button>

              </div>

            </fieldset>

          </form>

        </section>
      )}

      <div className="lcqc-venue-search">

        <input
          type="search"
          aria-label="Search dining venues"
          placeholder="Search dining venues..."
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
        />

      </div>

      <section className="lcqc-dashboard-panel">

        <div className="lcqc-table-wrapper">

          <table className="lcqc-admin-table">

            <thead>
              <tr>
                <th>Venue Name</th>
                <th>Status</th>
                <th>Sort Order</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan={4}>
                    <div className="lcqc-empty-state">
                      Loading dining venues...
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={4}>
                    <div className="lcqc-empty-state">
                      Unable to display venue records.
                    </div>
                  </td>
                </tr>
              ) : filteredVenues.length === 0 ? (
                <tr>
                  <td colSpan={4}>
                    <div className="lcqc-empty-state">
                      <strong>
                        {search
                          ? 'No matching venues'
                          : 'No dining venues yet'}
                      </strong>

                      <p>
                        {search
                          ? 'Try another search term.'
                          : 'Add your first venue to get started.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredVenues.map((venue) => (
                  <tr key={venue.id}>

                    <td>
                      <div className="lcqc-venue-name">
                        <strong>{venue.name}</strong>
                        <small>{venue.slug}</small>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`lcqc-venue-status ${
                          venue.is_active
                            ? 'is-active'
                            : 'is-inactive'
                        }`}
                      >
                        {venue.is_active
                          ? 'Active'
                          : 'Inactive'}
                      </span>
                    </td>

                    <td>{venue.sort_order}</td>

                    <td>
                      <div className="lcqc-venue-actions">

                        <button
                          type="button"
                          className="lcqc-venue-secondary"
                          onClick={() => openEditForm(venue)}
                          disabled={
                            formOpen ||
                            saving ||
                            !!updatingStatus
                          }
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className={
                            venue.is_active
                              ? 'lcqc-venue-deactivate'
                              : 'lcqc-venue-primary'
                          }
                          disabled={
                            formOpen ||
                            saving ||
                            !!updatingStatus
                          }
                          onClick={() =>
                            handleStatusChange(venue)
                          }
                        >
                          {updatingStatus === venue.id
                            ? 'Updating...'
                            : venue.is_active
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

        {!loading && !error && (
          <p className="lcqc-venue-count">
            Showing {filteredVenues.length} of{' '}
            {venues.length} venues
          </p>
        )}

      </section>

    </section>
  );
}