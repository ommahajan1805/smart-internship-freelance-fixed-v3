import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Alert from "../../../ui/Alert";
import { api } from "../../../utils/api";
import { useAuth } from "../../../state/auth";

function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
      {hint ? <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</div> : null}
    </div>
  );
}

function QuickAction({ to, label, icon }) {
  return (
    <Link
      to={to}
      className="group flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-accent-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-950 dark:hover:border-accent-800"
    >
      <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-accent-500 to-accent-600 text-white shadow-sm shadow-accent-600/30 transition group-hover:scale-110">
        <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
          <path d={icon} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="text-xs font-semibold leading-tight text-slate-800 dark:text-slate-200">{label}</div>
    </Link>
  );
}

const STATUS_LABEL = {
  reviewing: "moved to Reviewing",
  assessment: "moved to Assessment",
  shortlisted: "shortlisted",
  viewed: "viewed",
  interview: "interview scheduled",
  offer: "offer extended",
  accepted: "accepted",
  hired: "hired",
  rejected: "rejected",
  withdrawn: "withdrawn",
};

export default function CompanyDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await api.getRecruiterDashboard();
        if (!cancelled) setData(res);
      } catch (e) {
        if (!cancelled) setError(e.message || "Failed to load dashboard.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid gap-3 md:grid-cols-2">
        <div className="h-32 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
        <div className="h-32 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
      </div>
    );
  }

  if (error) return <Alert tone="error">{error}</Alert>;
  if (!data) return null;

  const maxApplicants = Math.max(1, ...data.opportunityPerformance.map((o) => o.applicants));

  return (
    <div>
      <h2 className="text-xl font-bold">Recruiter Dashboard</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Welcome back, {user?.name?.split(" ")[0] || "there"} — your hiring pipeline at a glance.
      </p>

      <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
        <QuickAction to="/company/post" label="Post Opportunity" icon="M12 5v14M5 12h14" />
        <QuickAction to="/company/opportunities" label="Opportunities" icon="M4 6h16M4 12h16M4 18h10" />
        <QuickAction to="/company/applications" label="Applications" icon="M9 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-6 8a6 6 0 0 1 12 0M17 8a3 3 0 1 1 3 3m-1 5a5 5 0 0 1 3 4.5" />
        <QuickAction to="/company/talent-search" label="Talent Search" icon="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.35-4.35" />
        <QuickAction to="/company/shortlists" label="Shortlists" icon="M9 12.5 11 14.5 15.5 9.5M7 3h10a2 2 0 0 1 2 2v14l-4-3-3 3-3-3-4 3V5a2 2 0 0 1 2-2Z" />
        <QuickAction to="/company/recruiter-ai" label="AI Assistant" icon="M12 3v3m0 12v3m9-9h-3M6 12H3m14.5-6.5-2 2m-9 9-2 2m0-13 2 2m9 9 2 2M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <StatCard label="Active opportunities" value={data.activeOpportunities} />
        <StatCard label="Total applicants" value={data.totalApplicants} hint={`${data.newApplicants} new this week`} />
        <StatCard label="Shortlisted" value={data.shortlisted} />
        <StatCard label="Upcoming interviews" value={data.upcomingInterviews} />
        <StatCard label="Offers extended" value={data.offers} />
        <StatCard label="Hires" value={data.hires} />
        <StatCard label="Avg. time-to-hire" value={data.avgTimeToHireDays !== null ? `${data.avgTimeToHireDays}d` : "—"} />
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
          <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Opportunity performance</div>
          {data.opportunityPerformance.length === 0 ? (
            <div className="mt-3">
              <Alert>
                You haven't posted anything yet.{" "}
                <Link className="font-semibold underline" to="/company/post">
                  Post your first opportunity
                </Link>
                .
              </Alert>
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
                  <div className="w-16 shrink-0 text-right text-xs font-bold">{o.applicants} applied</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
          <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Hiring activity</div>
          <div className="mt-3 space-y-2">
            {data.hiringActivity.length === 0 ? (
              <Alert>No status changes yet.</Alert>
            ) : (
              data.hiringActivity.map((a, i) => (
                <div key={i} className="flex items-center justify-between rounded-xl border border-slate-200 p-2.5 text-sm dark:border-slate-800">
                  <span className="text-slate-700 dark:text-slate-300">
                    A {a.kind === "internship" ? "candidate" : "freelancer"} was {STATUS_LABEL[a.status] || a.status}
                  </span>
                  <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
                    {new Date(a.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
