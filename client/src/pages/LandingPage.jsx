import { Link } from 'react-router-dom';
import { Sparkles, CalendarCheck, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-16 py-6">
      <section className="rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 px-6 py-16 text-white shadow-lg sm:px-12">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-100">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Service Triage
          </span>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Describe your problem. Book the right service in minutes.
          </h1>
          <p className="mt-4 text-lg text-indigo-100">
            SmartServe analyzes your service request with AI, recommends verified services from our
            catalog, and lets you schedule an appointment at a time that works for you.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to={user ? (user.role === 'admin' ? '/admin' : '/requests/new') : '/register'}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-indigo-700 shadow hover:bg-indigo-50"
            >
              <span>{user ? 'Submit AI Request' : 'Get Started Free'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/services"
              className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              Browse Services
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Sparkles className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">1. Describe Your Issue</h2>
          <p className="mt-2 text-sm text-slate-600">
            Tell us what you need in plain English. Our AI classifies the category, priority, and
            suggests matching services—or you can browse manually anytime.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">2. Pick an Open Slot</h2>
          <p className="mt-2 text-sm text-slate-600">
            Review service pricing and duration, choose your preferred date, and select an available
            time slot with real-time conflict protection.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">3. Track Progress</h2>
          <p className="mt-2 text-sm text-slate-600">
            Follow your booking from Pending through Confirmed, In Progress, and Completed right
            from your customer dashboard.
          </p>
        </div>
      </section>
    </div>
  );
}
