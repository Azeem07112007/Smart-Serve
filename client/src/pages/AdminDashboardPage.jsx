import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, Wrench, Calendar, Clock, CheckCircle2 } from 'lucide-react';
import api from '../services/api.js';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get('/admin/dashboard');
        setData(res.data.data);
      } catch (err) {
        setError(err.message || 'Failed to load admin dashboard.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading admin dashboard..." />;
  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }

  const stats = data?.stats || {};
  const cards = [
    { label: 'Total Customers', value: stats.totalCustomers ?? 0, icon: Users, color: 'text-indigo-600' },
    { label: 'Total Services', value: stats.totalServices ?? 0, icon: Wrench, color: 'text-blue-600' },
    { label: 'Total Bookings', value: stats.totalBookings ?? 0, icon: Calendar, color: 'text-slate-700' },
    { label: 'Pending Bookings', value: stats.pendingBookings ?? 0, icon: Clock, color: 'text-amber-600' },
    { label: 'Completed Bookings', value: stats.completedBookings ?? 0, icon: CheckCircle2, color: 'text-emerald-600' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-600">
            Platform overview, booking activity, and management shortcuts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/services"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Manage Services
          </Link>
          <Link
            to="/admin/bookings"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Manage Bookings
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{card.label}</span>
                <Icon className={`h-4 w-4 ${card.color}`} />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">{card.value}</p>
            </div>
          );
        })}
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Recent Booking Activity</h2>
          <Link to="/admin/bookings" className="text-sm font-medium text-indigo-600 hover:underline">
            View all bookings
          </Link>
        </div>

        {data?.recentBookings?.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No bookings recorded yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Customer</th>
                  <th className="py-2 pr-4">Service</th>
                  <th className="py-2 pr-4">Schedule</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentBookings.map((b) => (
                  <tr key={b._id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      {b.customer?.name || 'Unknown'}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{b.service?.name || 'Service'}</td>
                    <td className="py-3 pr-4 text-slate-600">
                      {b.appointmentDate} &middot; {b.timeSlot}
                    </td>
                    <td className="py-3">
                      <StatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
