import { useEffect, useState } from "react";
import { adminRequest } from "../services/adminApi.js";
import "../styles/adminWebsiteInquiries.css";

const categories = {
  activities: "Activities",
  experiences: "Experiences",
  offers: "Offers & Promos",
  meetings: "Meetings & Conferences",
  social_events: "Social Events",
  weddings: "Weddings",
};

const statuses = {
  new: "New",
  in_progress: "In Progress",
  contacted: "Contacted",
  completed: "Completed",
  closed: "Closed",
};

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" :
    date.toLocaleDateString("en-PH", {
      month: "short", day: "numeric", year: "numeric",
      timeZone: "Asia/Manila",
    });
}

function Badge({ status }) {
  return <span className={`inq-badge ${status}`}>{statuses[status] || status}</span>;
}

export default function AdminWebsiteInquiriesPage() {
  const [stats, setStats] = useState(null);
  const [result, setResult] = useState(null);
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    const params = new URLSearchParams({ page: String(page), limit: "25" });
    if (category) params.set("inquiry_type", category);
    if (status) params.set("status", status);
    if (search) params.set("search", search);

    Promise.all([
      adminRequest(`/website-inquiries?${params}`, { signal: controller.signal }),
      adminRequest("/website-inquiries/statistics", { signal: controller.signal }),
    ]).then(([list, summary]) => {
      if (controller.signal.aborted) return;
      setStats(summary.statistics);
      setResult(list);
      const lastPage = Math.max(1, list.pagination.total_pages);
      if (page > lastPage) setPage(lastPage);
    }).catch((err) => {
      if (!controller.signal.aborted) {
        setError(err.message);
        setResult(null);
        setStats(null);
      }
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });

    return () => controller.abort();
  }, [category, status, search, page, refresh]);

  useEffect(() => {
    if (loading || saving || detailLoading) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        setRefresh(n => n + 1);
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [loading, saving, detailLoading]);

  async function openInquiry(id) {
    setDetailLoading(true);
    setDetail(null);
    setFeedback("");
    setError("");

    try {
      const { inquiry } = await adminRequest(`/website-inquiries/${id}`);
      setDetail(inquiry);
      setDraft(inquiry.status);
    } catch (err) {
      setError(err.message);
    } finally {
      setDetailLoading(false);
    }
  }

  async function saveStatus() {
    if (!detail || saving || draft === detail.status) return;
    setSaving(true);
    setFeedback("");

    try {
      const data = await adminRequest(`/website-inquiries/${detail.id}/status`, {
        method: "PATCH",
        csrf: true,
        body: {
          status: draft,
          expected_updated_at: detail.updated_at,
        },
      });
      setDetail(data.inquiry);
      setDraft(data.inquiry.status);
      setFeedback(data.audit_recorded === false
        ? "Status saved, but activity logging failed."
        : data.message);
      setRefresh(n => n + 1);
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (detail?.id) {
      document.getElementById("inq-details")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [detail?.id]);

  const rows = result?.inquiries || [];
  const totalPages = Math.max(1, result?.pagination?.total_pages || 1);

  return (
    <div className="lcqc-inquiries">
      <div className="lcqc-dashboard-heading">
        <div>
          <h1>Website Inquiries</h1>
          <p>Manage customer inquiries from the LCQC website.</p>
        </div>
        <button className="lcqc-dashboard-refresh"
          disabled={loading || saving}
          onClick={() => setRefresh(n => n + 1)}>
          {loading ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      <div className="inq-stats">
        {[["total", "Total Inquiries"], ...Object.entries(statuses)].map(([key, label]) => (
          <div className={`inq-stat ${key}`} key={key}>
            <span>{label}</span>
            <strong>{stats?.[key] ?? "—"}</strong>
          </div>
        ))}
      </div>

      {error && <p className="lcqc-dashboard-error" role="alert">{error}</p>}
      {detailLoading && <p>Loading inquiry details...</p>}

      {detail && (
        <section id="inq-details" className="lcqc-dashboard-panel inq-details">
          <div className="inq-heading">
            <h2>Inquiry Details</h2>
            <div className="inq-actions">
              <button disabled={saving || detailLoading}
                onClick={() => openInquiry(detail.id)}>Reload</button>
              <button disabled={saving}
                onClick={() => setDetail(null)}>Close</button>
            </div>
          </div>
          <h3>{detail.full_name}</h3>
          <p className="inq-reference">{detail.reference_number}</p>
          <Badge status={detail.status} />
          <div className="inq-fields">
            {[
              ["Category", categories[detail.inquiry_type]],
              ["Email", detail.email ? <a href={`mailto:${encodeURIComponent(detail.email).replace("%40", "@")}`}>{detail.email}</a> : null],
              ["Phone", detail.phone ? <a href={`tel:${detail.phone.replace(/[^\d+]/g, "")}`}>{detail.phone}</a> : null],
              ["Company", detail.company_name],
              ["Event Type", detail.event_type],
              ["Event Date", formatDate(detail.event_date)],
              ["Event Time", detail.event_time],
              ["Guests", detail.guest_count],
              ["Received", formatDate(detail.created_at)],
              ["Source Page", detail.source_page],
            ].map(([label, value]) => (
              <div key={label}>
                <small>{label}</small>
                <div>{value ?? "—"}</div>
              </div>
            ))}
          </div>
          <div className="inq-message">
            <strong>Message / Special Requirements</strong>
            <p>{detail.message || "No additional message."}</p>
          </div>
          <div className="inq-actions inq-update">
            <label>Status
              <select value={draft} disabled={saving} onChange={e => setDraft(e.target.value)}>
                {Object.entries(statuses).map(([key, label]) =>
                  <option value={key} key={key}>{label}</option>)}
              </select>
            </label>
            <button className="inq-primary"
              disabled={saving || draft === detail.status} onClick={saveStatus}>
              {saving ? "Saving..." : "Update Status"}
            </button>
          </div>
          {feedback && <p role="status">{feedback}</p>}
        </section>
      )}

      <section className="lcqc-dashboard-panel">
        <div className="inq-heading">
          <h2>All Inquiries</h2>
          <small>{result?.pagination?.total ?? "—"} matching records</small>
        </div>

        <form className="inq-filters" onSubmit={e => {
          e.preventDefault();
          setResult(null);
          setSearch(searchInput.trim());
          setPage(1);
          setRefresh(n => n + 1);
        }}>
          <label>Search
            <input placeholder="Name or reference number" maxLength={100}
              value={searchInput} onChange={e => setSearchInput(e.target.value)} />
          </label>
          <label>Category
            <select value={category} onChange={e => {
              setResult(null); setCategory(e.target.value); setPage(1);
            }}>
              <option value="">All Categories</option>
              {Object.entries(categories).map(([key, label]) =>
                <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label>Status
            <select value={status} onChange={e => {
              setResult(null); setStatus(e.target.value); setPage(1);
            }}>
              <option value="">All Statuses</option>
              {Object.entries(statuses).map(([key, label]) =>
                <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <div className="inq-actions">
            <button className="inq-primary" type="submit">Search</button>
            <button type="button" onClick={() => {
              setResult(null); setCategory(""); setStatus("");
              setSearchInput(""); setSearch(""); setPage(1); setRefresh(n => n + 1);
            }}>Clear</button>
          </div>
        </form>

        <div className="lcqc-table-wrapper">
          <table className="lcqc-admin-table inq-table">
            <thead>
              <tr>
                <th>Customer</th><th>Category</th><th>Event</th>
                <th>Event Date</th><th>Guests</th><th>Status</th>
                <th>Received</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.id}>
                  <td><strong>{row.full_name}</strong>
                    <small className="inq-reference" title={row.reference_number}>
                      {row.reference_number}
                    </small>
                  </td>
                  <td>{categories[row.inquiry_type]}</td>
                  <td>{row.event_type || "—"}</td>
                  <td>{formatDate(row.event_date)}</td>
                  <td>{row.guest_count ?? "—"}</td>
                  <td><Badge status={row.status} /></td>
                  <td>{formatDate(row.created_at)}</td>
                  <td><button disabled={saving || detailLoading}
                    onClick={() => openInquiry(row.id)}>View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {loading && !result && <p className="lcqc-empty-state">Loading...</p>}
        {!loading && !error && !rows.length &&
          <p className="lcqc-empty-state">No matching inquiries found.</p>}

        <div className="inq-heading inq-pagination">
          <small>Page {page} of {totalPages}</small>
          <div className="inq-actions">
            <button disabled={page <= 1 || loading}
              onClick={() => { setResult(null); setPage(n => n - 1); }}>Previous</button>
            <button disabled={page >= totalPages || loading}
              onClick={() => { setResult(null); setPage(n => n + 1); }}>Next</button>
          </div>
        </div>
      </section>
    </div>
  );
}
