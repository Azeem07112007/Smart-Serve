import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

export default function BookingDetailsPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const loadBooking = async () => {
    try {
      const res = await api.get(`/bookings/${id}`);
      setBooking(res.data.data.booking);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBooking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleCancel = async () => {
    try {
      const res = await api.patch(`/bookings/${id}/cancel`, { note: 'Cancelled by customer' });
      setBooking(res.data.data.booking);
      setConfirmOpen(false);
      showToast('Booking cancelled.');
    } catch (err) {
      showToast(err.message || 'Could not cancel booking.', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading booking details..." />;
  if (!booking) return <p className="text-sm text-red-600">Booking not found.</p>;

  const canCancel = ['Pending', 'Confirmed'].includes(booking.status);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to="/bookings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Bookings
      </Link>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {booking.service?.name || 'Service Booking'}
            </h1>
            <p className="text-sm text-slate-500">{booking.service?.category}</p>
          </div>
          <StatusBadge status={booking.status} />
        </div>

        <div className="grid gap-4 sm:grid-cols-3 text-sm">
          <div>
            <p className="text-slate-500">Appointment Date</p>
            <p className="font-semibold text-slate-900">{booking.appointmentDate}</p>
          </div>
          <div>
            <p className="text-slate-500">Time Slot</p>
            <p className="font-semibold text-slate-900">{booking.timeSlot}</p>
          </div>
          <div>
            <p className="text-slate-500">Price</p>
            <p className="font-semibold text-slate-900">${booking.service?.price}</p>
          </div>
        </div>

        {booking.notes && (
          <div className="rounded-lg bg-slate-50 p-4 text-sm">
            <p className="font-medium text-slate-700">Customer Notes</p>
            <p className="mt-1 text-slate-600">{booking.notes}</p>
          </div>
        )}

        <div>
          <h2 className="text-sm font-semibold text-slate-800">Status History</h2>
          <ul className="mt-3 space-y-2 border-l-2 border-indigo-100 pl-4">
            {booking.statusHistory?.map((entry, idx) => (
              <li key={idx} className="text-sm">
                <span className="font-semibold text-slate-900">{entry.status}</span>
                {entry.note && <span className="text-slate-600"> — {entry.note}</span>}
                <p className="text-xs text-slate-400">
                  {new Date(entry.changedAt).toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
        </div>

        {canCancel && (
          <div className="border-t border-slate-100 pt-4 flex justify-end">
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
            >
              Cancel Booking
            </button>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Cancel Appointment"
        message="Are you sure you want to cancel this appointment?"
        confirmLabel="Yes, Cancel"
        destructive
        onConfirm={handleCancel}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
