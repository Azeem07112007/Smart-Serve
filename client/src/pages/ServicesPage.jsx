import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Clock, DollarSign, Sparkles, X } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function ServicesPage() {
  const { user } = useAuth();
  const [services, setServices] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [aiQuery, setAiQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState('');

  const fetchServices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (category !== 'all') params.category = category;
      const res = await api.get('/services', { params });
      setServices(res.data.data.services);
    } catch (err) {
      setError(err.message || 'Failed to load services.');
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    const timer = setTimeout(fetchServices, 200);
    return () => clearTimeout(timer);
  }, [fetchServices]);

  const handleAiSearch = async (e) => {
    e.preventDefault();
    setAiError('');
    if (aiQuery.trim().length < 10) {
      setAiError('Please describe your problem in at least 10 characters for AI search.');
      return;
    }

    setAiLoading(true);
    try {
      const res = await api.post('/ai/search', { description: aiQuery.trim() });
      setAiResult(res.data.data);
    } catch (err) {
      setAiError(err.message || 'AI search failed. Try browsing services below.');
    } finally {
      setAiLoading(false);
    }
  };

  const categories = ['all', ...new Set(services.map((s) => s.category))];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Available Services</h1>
          <p className="text-sm text-slate-600">
            Browse our verified service catalog or use AI RAG search to describe your problem.
          </p>
        </div>
        <Link
          to="/requests/new"
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Submit Full Request
        </Link>
      </div>

      {/* AI RAG Search Box */}
      <section className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-indigo-900">
          <Sparkles className="h-4 w-4 text-indigo-600" />
          <span>AI Smart Search (RAG)</span>
        </div>

        {user ? (
          <form onSubmit={handleAiSearch} className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
              placeholder="Describe your issue (e.g., My AC is blowing warm air and leaking water)..."
              className="flex-1 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <button
              type="submit"
              disabled={aiLoading}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {aiLoading ? 'Searching...' : 'AI Search'}
            </button>
          </form>
        ) : (
          <p className="text-sm text-slate-700">
            <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
              Sign in
            </Link>{' '}
            to use AI-powered semantic service search, or browse the catalog below.
          </p>
        )}

        {aiError && (
          <p role="alert" className="text-xs font-medium text-red-700">
            {aiError}
          </p>
        )}

        {aiResult && (
          <div className="mt-3 rounded-xl border border-indigo-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">AI Matches</span>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  {aiResult.category}
                </span>
                <StatusBadge status={aiResult.priority} />
                <span className="text-xs text-slate-400">({aiResult.retrievalMethod})</span>
              </div>
              <button
                type="button"
                onClick={() => setAiResult(null)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>

            <p className="text-sm text-slate-600">{aiResult.summary}</p>

            {aiResult.suggestedServices?.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {aiResult.suggestedServices.map((item) => (
                  <div
                    key={item.serviceId}
                    className="flex flex-col justify-between rounded-lg border border-slate-200 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-slate-900">{item.serviceName}</h3>
                        <span className="text-sm font-semibold text-emerald-700">
                          ${item.price}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{item.reason}</p>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Link
                        to={`/services/${item.serviceId}`}
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-center text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Details
                      </Link>
                      <Link
                        to={`/book/${item.serviceId}`}
                        className="flex-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-center text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        Book Now
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-amber-700">
                {aiResult.warning || 'No exact AI match found. Browse all services below.'}
              </p>
            )}
          </div>
        )}
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Keyword search (e.g., AC Repair, Plumbing)..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'all' ? 'All Categories' : cat}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading services..." />
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
        </div>
      ) : services.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <p className="text-base font-medium text-slate-700">No matching services found.</p>
          <p className="mt-1 text-sm text-slate-500">Try clearing your search or category filter.</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <div
              key={service._id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow"
            >
              <div>
                <span className="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  {service.category}
                </span>
                <h2 className="mt-3 text-lg font-semibold text-slate-900">{service.name}</h2>
                <p className="mt-2 line-clamp-3 text-sm text-slate-600">{service.description}</p>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span className="flex items-center gap-1 font-semibold text-slate-900">
                    <DollarSign className="h-4 w-4 text-emerald-600" />
                    {service.price}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4 text-slate-400" />
                    {service.durationMinutes} mins
                  </span>
                </div>
                <div className="mt-4 flex gap-2">
                  <Link
                    to={`/services/${service._id}`}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Details
                  </Link>
                  <Link
                    to={`/book/${service._id}`}
                    className="flex-1 rounded-lg bg-indigo-600 px-3 py-2 text-center text-sm font-medium text-white hover:bg-indigo-700"
                  >
                    Book Now
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
