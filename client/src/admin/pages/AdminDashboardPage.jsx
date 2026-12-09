import {
  useAdminAuth,
} from '../context/AdminAuthContext.jsx';

const statistics = [
  { label: "Today's Bookings", value: '—' },
  { label: 'Pending Reservations', value: '—' },
  { label: 'Confirmed Reservations', value: '—' },
  { label: 'Total Revenue', value: '—' },
];

export default function AdminDashboardPage() {
  const { admin } = useAdminAuth();

  const today = new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'full',
    timeZone: 'Asia/Manila',
  }).format(new Date());

  return (
    <section className="lcqc-dashboard">

      <div className="lcqc-dashboard-heading">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back, {admin.full_name}.</p>
        </div>

        <span>{today}</span>
      </div>

      <div className="lcqc-dashboard-stats">
        {statistics.map((item) => (
          <article
            className="lcqc-stat-card"
            key={item.label}
          >
            <span>{item.label}</span>
            <strong>{item.value}</strong>
            <small>Awaiting data integration</small>
          </article>
        ))}
      </div>

      <section className="lcqc-dashboard-panel">

        <h2>Recent Reservations</h2>

        <div className="lcqc-table-wrapper">
          <table className="lcqc-admin-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Guest Name</th>
                <th>Venue</th>
                <th>Date</th>
                <th>Pax</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              <tr>
                <td colSpan={6}>
                  <div className="lcqc-empty-state">
                    <strong>Reservation Management</strong>
                    <p>
                      Reservation records will appear here
                      once the booking API is connected.
                    </p>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

      </section>

    </section>
  );
}