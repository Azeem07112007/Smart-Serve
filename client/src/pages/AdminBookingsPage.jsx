import { useState, useEffect, useCallback } from 'react';
import api from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const ALLOWED_ACTIONS = {
  Pending: [
    { status: 'Confirmed', label: 'Confirm', style: 'bg-blue-600 text-white hover:bg-blue-700' },
    { status: 'Rejected', label: 'Reject', style: 'bg-red-600 text-white hover:bg-red-700' },
  ],
  Confirmed: [
    { status: 'In Progress', label: 'Start Work', style: 'bg-indigo-600 text-white hover:bg-indigo-700' },
    { status: 'Completed', label: 'Complete', style: 'bg-emerald-600 text-white hover:bg-emerald-700' },
  ],
  'In Progress': [
    { status: 'Completed', label: 'Mark Completed', style: 'bg-emerald-600 text-white hover:bg-emerald-700' },
  ],
};

export default function AdminBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/bookings', { params: { status: statusFilter } });
      setBookings(res.data.data.bookings);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleStatusUpdate = async (bookingId, nextStatus) => {
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status: nextStatus });
      showToast(`Booking marked as ${nextStatus}`);
      loadBookings();
    } catch (err) {
      showToast(err.message || 'Status update failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Bookings</h1>
          <p className="text-sm text-slate-600">Confirm, reject, or update appointment progress.</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter bookings by status"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="all">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Confirmed">Confirmed</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="Rejected">Rejected</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading bookings..." />
      ) : bookings.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          No bookings found for the selected filter.
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const actions = ALLOWED_ACTIONS[b.status] || [];
            return (
              <div
                key={b._id}
                className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="font-semibold text-slate-900">{b.service?.name}</h2>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    Customer: <span className="font-medium">{b.customer?.name}</span> (
                    {b.customer?.email})
                  </p>
                  <p className="text-xs text-slate-500">
                    Schedule: {b.appointmentDate} at {b.timeSlot}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {actions.map((act) => (
                    <button
                      key={act.status}
                      type="button"
                      onClick={() => handleStatusUpdate(b._id, act.status)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${act.style}`}
                    >
                      {act.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
