import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, DollarSign } from 'lucide-react';
import api from '../services/api.js';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

export default function ServiceDetailsPage() {
  const { id } = useParams();
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get(`/services/${id}`);
        setService(res.data.data.service);
      } catch (err) {
        setError(err.message || 'Service not found.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading service details..." />;

  if (error || !service) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error || 'Service not found.'}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to="/services"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Services
      </Link>

      <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          {service.category}
        </span>
        <h1 className="mt-3 text-3xl font-bold text-slate-900">{service.name}</h1>
        <p className="mt-4 text-slate-600 leading-relaxed">{service.description}</p>

        <div className="mt-8 grid gap-4 rounded-xl bg-slate-50 p-5 sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <DollarSign className="h-5 w-5 text-emerald-600" />
            <div>
              <p className="text-xs text-slate-500">Price</p>
              <p className="font-semibold text-slate-900">${service.price}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Clock className="h-5 w-5 text-indigo-600" />
            <div>
              <p className="text-xs text-slate-500">Duration</p>
              <p className="font-semibold text-slate-900">{service.durationMinutes} mins</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Calendar className="h-5 w-5 text-indigo-600" />
            <div>
              <p className="text-xs text-slate-500">Available Days</p>
              <p className="font-semibold text-slate-900">{service.availableDays?.join(', ')}</p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-6">
          <span
            className={`text-sm font-medium ${
              service.isAvailable ? 'text-emerald-600' : 'text-red-600'
            }`}
          >
            {service.isAvailable ? 'Available for booking' : 'Currently unavailable'}
          </span>

          {service.isAvailable && (
            <Link
              to={`/book/${service._id}`}
              className="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Book Appointment
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
