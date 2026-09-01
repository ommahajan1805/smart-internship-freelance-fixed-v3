import { useEffect, useState } from "react";
import Alert from "../../../ui/Alert";
import { api } from "../../../utils/api";

function FunnelBar({ label, value, max }) {
  const pct = max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 4;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm">
        <span className="font-semibold">{label}</span>
        <span className="text-xs text-slate-500 dark:text-slate-400">{value}</span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-900">
        <div className="h-full rounded-full bg-accent-500 transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
      {hint ? <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</div> : null}
    </div>
  );
}

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await api.getRecruiterDashboard();
        if (!cancelled) setData(res);
      } catch (e) {
        if (!cancelled) setError(e.message || "Failed to load analytics.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />;
  if (error) return <Alert tone="error">{error}</Alert>;
  if (!data) return null;

  const funnel = [
    { label: "Applicants", value: data.totalApplicants },
    { label: "Shortlisted", value: data.shortlisted },
    { label: "Interviews", value: data.upcomingInterviews },
    { label: "Offers", value: data.offers },
    { label: "Hires", value: data.hires },
  ];
  const maxFunnel = Math.max(1, ...funnel.map((f) => f.value));

  const shortlistRate = data.totalApplicants ? Math.round((data.shortlisted / data.totalApplicants) * 100) : 0;
  const offerRate = data.totalApplicants ? Math.round((data.offers / data.totalApplicants) * 100) : 0;
  const hireRate = data.totalApplicants ? Math.round((data.hires / data.totalApplicants) * 100) : 0;

  const maxApplicants = Math.max(1, ...data.opportunityPerformance.map((o) => o.applicants));

  return (
    <div>
      <h2 className="text-xl font-bold">Analytics</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Hiring funnel and conversion rates across all your opportunities.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <StatCard label="Shortlist rate" value={`${shortlistRate}%`} hint="of all applicants" />
        <StatCard label="Offer rate" value={`${offerRate}%`} hint="of all applicants" />
        <StatCard label="Hire rate" value={`${hireRate}%`} hint="of all applicants" />
      </div>

      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Hiring funnel</div>
        <div className="mt-4 space-y-4">
          {funnel.map((f) => (
            <FunnelBar key={f.label} label={f.label} value={f.value} max={maxFunnel} />
          ))}
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Applications per opportunity</div>
        {data.opportunityPerformance.length === 0 ? (
          <div className="mt-3">
            <Alert>No opportunities posted yet.</Alert>
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {data.opportunityPerformance.map((o) => (
              <div key={o.id} className="flex items-center gap-3">
                <div className="w-32 shrink-0 truncate text-sm font-medium">{o.title}</div>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-900">
                  <div
                    className="h-full rounded-full bg-accent-500"
                    style={{ width: `${Math.max(4, Math.round((o.applicants / maxApplicants) * 100))}%` }}
                  />
                </div>
                <div className="w-24 shrink-0 text-right text-xs font-bold capitalize">{o.status}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
