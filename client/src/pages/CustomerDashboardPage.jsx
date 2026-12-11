import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Calendar, ClipboardList, ArrowRight } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function CustomerDashboardPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [bRes, rRes] = await Promise.all([
          api.get('/bookings/my'),
          api.get('/requests/my'),
        ]);
        setBookings(bRes.data.data.bookings);
        setRequests(rRes.data.data.requests);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;

  const activeBookings = bookings.filter((b) =>
    ['Pending', 'Confirmed', 'In Progress'].includes(b.status)
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.name}</h1>
          <p className="text-sm text-slate-600">
            Manage your service requests, AI recommendations, and upcoming appointments.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/requests/new"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Sparkles className="h-4 w-4" />
            New AI Request
          </Link>
          <Link
            to="/services"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Browse Services
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3 text-slate-600">
            <Calendar className="h-5 w-5 text-indigo-600" />
            <span className="text-sm font-medium">Active Bookings</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{activeBookings.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3 text-slate-600">
            <ClipboardList className="h-5 w-5 text-emerald-600" />
            <span className="text-sm font-medium">Total Bookings</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{bookings.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3 text-slate-600">
            <Sparkles className="h-5 w-5 text-purple-600" />
            <span className="text-sm font-medium">AI Service Requests</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{requests.length}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Recent Bookings</h2>
            <Link to="/bookings" className="text-sm font-medium text-indigo-600 hover:underline">
              View all
            </Link>
          </div>
          {bookings.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">You have not booked any services yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {bookings.slice(0, 4).map((b) => (
                <Link
                  key={b._id}
                  to={`/bookings/${b._id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-3 hover:bg-slate-50"
                >
                  <div>
                    <p className="font-medium text-slate-900">{b.service?.name || 'Service'}</p>
                    <p className="text-xs text-slate-500">
                      {b.appointmentDate} at {b.timeSlot}
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Recent AI Requests</h2>
            <Link to="/requests/new" className="text-sm font-medium text-indigo-600 hover:underline">
              Submit new
            </Link>
          </div>
          {requests.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No requests submitted yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {requests.slice(0, 4).map((reqItem) => (
                <div key={reqItem._id} className="rounded-lg border border-slate-100 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-indigo-700">
                      {reqItem.category}
                    </span>
                    <div className="flex gap-1.5">
                      <StatusBadge status={reqItem.priority} />
                      <StatusBadge status={reqItem.status} />
                    </div>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-sm text-slate-700">
                    {reqItem.description}
                  </p>
                  {reqItem.aiRecommendation?.suggestedServices?.[0] && (
                    <Link
                      to={`/book/${reqItem.aiRecommendation.suggestedServices[0].service}?requestId=${reqItem._id}`}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      Book {reqItem.aiRecommendation.suggestedServices[0].serviceName}
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
