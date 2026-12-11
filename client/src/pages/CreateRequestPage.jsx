import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, AlertTriangle, ArrowRight } from 'lucide-react';
import api from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function CreateRequestPage() {
  const { showToast } = useToast();
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (description.trim().length < 10) {
      setError('Please describe your problem in at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/requests', {
        description: description.trim(),
        autoClassify: true,
      });
      setResult(res.data.data);
      showToast('Request submitted and analyzed!');
    } catch (err) {
      setError(err.message || 'Failed to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  const analysis = result?.analysis;
  const createdRequest = result?.request;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">AI Service Request Assistant</h1>
        <p className="mt-1 text-sm text-slate-600">
          Describe what you need help with. Our AI will classify your issue and recommend matching
          services from our catalog.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
        noValidate
      >
        {error && (
          <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 border border-red-200">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="req-desc" className="block text-sm font-medium text-slate-700">
            Describe your problem
          </label>
          <textarea
            id="req-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Example: I need someone to repair my air conditioner because it is not cooling properly."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            required
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/services" className="text-sm font-medium text-slate-600 hover:text-indigo-600">
            Or browse all services manually &rarr;
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {submitting ? 'Analyzing Request...' : 'Analyze & Get Recommendations'}
          </button>
        </div>
      </form>

      {analysis && (
        <section className="rounded-xl border border-indigo-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <h2 className="text-lg font-semibold text-slate-900">AI Classification Result</h2>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                {analysis.category}
              </span>
              <StatusBadge status={analysis.priority} />
            </div>
          </div>

          <p className="text-sm text-slate-700">{analysis.summary}</p>

          {!analysis.aiAvailable && (
            <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">AI assistant is currently unavailable</p>
                <p className="mt-0.5">
                  Your request was saved, and you can still browse and book any service manually.
                </p>
                <Link
                  to="/services"
                  className="mt-2 inline-block font-semibold text-amber-900 underline"
                >
                  Browse Services Now
                </Link>
              </div>
            </div>
          )}

          {analysis.suggestedServices?.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-800">Recommended Services</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {analysis.suggestedServices.map((item) => (
                  <div
                    key={item.serviceId}
                    className="flex flex-col justify-between rounded-lg border border-slate-200 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-slate-900">{item.serviceName}</h4>
                        <span className="text-sm font-semibold text-emerald-700">
                          ${item.price}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{item.reason}</p>
                    </div>
                    <Link
                      to={`/book/${item.serviceId}?requestId=${createdRequest?._id || ''}`}
                      className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      Book This Service
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!analysis.aiAvailable && analysis.retrievedServices?.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-800">Closest Catalog Matches</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {analysis.retrievedServices.map((item) => (
                  <div
                    key={item.serviceId}
                    className="flex flex-col justify-between rounded-lg border border-slate-200 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-slate-900">{item.serviceName}</h4>
                        <span className="text-sm font-semibold text-emerald-700">
                          ${item.price}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{item.description}</p>
                    </div>
                    <Link
                      to={`/book/${item.serviceId}?requestId=${createdRequest?._id || ''}`}
                      className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      Book This Service
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
