import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

export default function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/bookings/my');
      setBookings(res.data.data.bookings);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      await api.patch(`/bookings/${cancelTarget._id}/cancel`, {
        note: 'Cancelled by customer',
      });
      showToast('Booking cancelled.');
      setCancelTarget(null);
      loadBookings();
    } catch (err) {
      showToast(err.message || 'Could not cancel booking.', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading your bookings..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
          <p className="text-sm text-slate-600">Track status and manage your appointments.</p>
        </div>
        <Link
          to="/book"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          New Booking
        </Link>
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <p className="text-base font-medium text-slate-700">No bookings yet.</p>
          <Link
            to="/services"
            className="mt-3 inline-block text-sm font-semibold text-indigo-600 hover:underline"
          >
            Browse available services
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const canCancel = ['Pending', 'Confirmed'].includes(booking.status);
            return (
              <div
                key={booking._id}
                className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-semibold text-slate-900">
                      {booking.service?.name || 'Service'}
                    </h2>
                    <StatusBadge status={booking.status} />
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    Date: <span className="font-medium">{booking.appointmentDate}</span> &middot;
                    Time: <span className="font-medium">{booking.timeSlot}</span> &middot; Price:{' '}
                    <span className="font-medium">${booking.service?.price ?? '-'}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    to={`/bookings/${booking._id}`}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Details
                  </Link>
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(booking)}
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Booking"
        message={`Are you sure you want to cancel your appointment for "${cancelTarget?.service?.name}" on ${cancelTarget?.appointmentDate}?`}
        confirmLabel="Yes, Cancel Booking"
        destructive
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
