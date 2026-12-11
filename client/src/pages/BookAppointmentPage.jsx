import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import api from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

export default function BookAppointmentPage() {
  const { serviceId: paramServiceId } = useParams();
  const [searchParams] = useSearchParams();
  const requestId = searchParams.get('requestId') || '';
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [services, setServices] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState(paramServiceId || '');
  const [appointmentDate, setAppointmentDate] = useState(getTodayDate());
  const [slotInfo, setSlotInfo] = useState({ available: false, slots: [], reason: '' });
  const [timeSlot, setTimeSlot] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadServices() {
      try {
        const res = await api.get('/services');
        const list = res.data.data.services;
        setServices(list);
        if (!paramServiceId && list.length > 0) {
          setSelectedServiceId(list[0]._id);
        }
      } catch (err) {
        setError(err.message || 'Failed to load services.');
      } finally {
        setLoading(false);
      }
    }
    loadServices();
  }, [paramServiceId]);

  useEffect(() => {
    if (!selectedServiceId || !appointmentDate) return;
    let cancelled = false;

    async function loadSlots() {
      setLoadingSlots(true);
      setTimeSlot('');
      try {
        const res = await api.get('/bookings/slots', {
          params: { serviceId: selectedServiceId, date: appointmentDate },
        });
        if (!cancelled) {
          setSlotInfo(res.data.data);
          if (res.data.data.slots?.length > 0) {
            setTimeSlot(res.data.data.slots[0]);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setSlotInfo({ available: false, slots: [], reason: err.message });
        }
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    }

    loadSlots();
    return () => {
      cancelled = true;
    };
  }, [selectedServiceId, appointmentDate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedServiceId || !appointmentDate || !timeSlot) {
      setError('Please select a service, date, and available time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/bookings', {
        serviceId: selectedServiceId,
        requestId: requestId || null,
        appointmentDate,
        timeSlot,
        notes: notes.trim(),
      });
      showToast('Appointment booked successfully!');
      navigate(`/bookings/${res.data.data.booking._id}`);
    } catch (err) {
      setError(err.message || 'Could not create booking.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading booking form..." />;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Book an Appointment</h1>
        <p className="text-sm text-slate-600">
          Choose your service, preferred date, and an open time slot.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
      >
        {error && (
          <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 border border-red-200">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="book-service" className="block text-sm font-medium text-slate-700">
            Service
          </label>
          <select
            id="book-service"
            value={selectedServiceId}
            onChange={(e) => setSelectedServiceId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            required
          >
            {services.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} — ${s.price} ({s.durationMinutes} mins)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="book-date" className="block text-sm font-medium text-slate-700">
            Appointment Date
          </label>
          <input
            id="book-date"
            type="date"
            min={getTodayDate()}
            value={appointmentDate}
            onChange={(e) => setAppointmentDate(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            required
          />
        </div>

        <div>
          <span className="block text-sm font-medium text-slate-700">Available Time Slots</span>
          {loadingSlots ? (
            <p className="mt-2 text-sm text-slate-500">Checking slot availability...</p>
          ) : slotInfo.slots?.length === 0 ? (
            <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 border border-amber-200">
              {slotInfo.reason || 'No slots available on this date. Please choose another date.'}
            </p>
          ) : (
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {slotInfo.slots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setTimeSlot(slot)}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                    timeSlot === slot
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="book-notes" className="block text-sm font-medium text-slate-700">
            Notes (optional)
          </label>
          <textarea
            id="book-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Gate code, parking instructions, or specific details..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !timeSlot}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {submitting ? 'Confirming Booking...' : 'Confirm Appointment'}
        </button>
      </form>
    </div>
  );
}
