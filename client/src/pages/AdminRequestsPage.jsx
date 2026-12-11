import { useState, useEffect } from 'react';
import api from '../services/api.js';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get('/admin/requests');
        setRequests(res.data.data.requests);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading customer requests..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Customer Service Requests</h1>
        <p className="text-sm text-slate-600">
          Review submitted problem descriptions and their AI classifications.
        </p>
      </div>

      {requests.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          No customer requests submitted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <div key={r._id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">{r.customer?.name || 'Customer'}</p>
                  <p className="text-xs text-slate-500">{r.customer?.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                    {r.category}
                  </span>
                  <StatusBadge status={r.priority} />
                  <StatusBadge status={r.status} />
                </div>
              </div>
              <p className="mt-3 text-sm text-slate-700">{r.description}</p>
              {r.aiRecommendation?.summary && (
                <p className="mt-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                  <span className="font-semibold">AI Summary:</span> {r.aiRecommendation.summary}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
