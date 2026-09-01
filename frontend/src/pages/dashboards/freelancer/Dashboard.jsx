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

function StrengthRing({ percent }) {
  const color = percent >= 80 ? "text-emerald-500" : percent >= 40 ? "text-amber-500" : "text-rose-500";
  return (
    <div className={`grid h-16 w-16 shrink-0 place-items-center rounded-full border-4 border-current text-sm font-bold ${color}`}>
      {percent}%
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

const currency = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

export default function FreelancerDashboard() {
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
        const res = await api.getFreelancerDashboard();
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

  return (
    <div>
      <h2 className="text-xl font-bold">Freelancer Dashboard</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Welcome back, {user?.name?.split(" ")[0] || "there"} — your freelance business at a glance.
      </p>

      <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
        <QuickAction to="/freelancer/projects" label="Find Projects" icon="M4 8h16v11H4V8Zm4 0V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M4 12h16" />
        <QuickAction to="/freelancer/proposals" label="My Proposals" icon="M7 3h7l4 4v14H7V3Zm7 0v4h4M9 12h6M9 15h6M9 9h2" />
        <QuickAction to="/freelancer/contracts" label="My Contracts" icon="M4 6h16v14H4V6Zm0 0 8-3 8 3M8 12h8M8 16h5" />
        <QuickAction to="/freelancer/portfolio" label="Portfolio" icon="M4 5h16v14H4V5Zm4 3h8M8 12h8M8 16h5" />
        <QuickAction to="/freelancer/earnings" label="Earnings" icon="M12 3v18M7 8h6a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h7" />
        <QuickAction to="/freelancer/career-assistant" label="Ask AI" icon="M12 3v3m0 12v3m9-9h-3M6 12H3m14.5-6.5-2 2m-9 9-2 2m0-13 2 2m9 9 2 2M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[auto_1fr] md:items-center rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
        <StrengthRing percent={data.profileStrength.percent} />
        <div>
          <div className="font-bold">Freelancer profile strength: {data.profileStrength.percent}%</div>
          <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {data.profileStrength.percent === 100
              ? "Your profile is fully filled out."
              : `To improve: ${data.profileStrength.missing.slice(0, 2).join("; ")}${data.profileStrength.missing.length > 2 ? "…" : ""}`}
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-4">
        <StatCard label="Active proposals" value={data.activeProposals} hint={`${data.proposalsTotal} total`} />
        <StatCard label="Interviews/calls" value={data.interviewsCount} />
        <StatCard label="Active contracts" value={data.activeContracts} hint={`${data.completedContracts} completed`} />
        <StatCard label="Total earnings" value={currency(data.earnings.total)} hint={`${currency(data.earnings.currentMonth)} this month`} />
        <StatCard label="Response rate" value={`${data.responseRate}%`} />
        <StatCard label="Proposal success rate" value={`${data.successRate}%`} />
        <StatCard label="Saved projects" value={data.savedProjects} />
        <StatCard label="Upcoming deadlines" value={data.upcomingDeadlines.length} />
      </div>

      {data.todaysActions.length > 0 ? (
        <div className="mt-5">
          <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Today's actions</div>
          <div className="mt-2 space-y-2">
            {data.todaysActions.map((a, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
              >
                {a}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
          <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Recommended projects</div>
          <div className="mt-3 space-y-2">
            {data.recommendedProjects.length === 0 ? (
              <Alert>No matches yet — add skills to your profile.</Alert>
            ) : (
              data.recommendedProjects.map((p) => (
                <Link
                  key={p._id}
                  to="/freelancer/projects"
                  className="block rounded-xl border border-slate-200 p-3 text-sm hover:border-accent-300 dark:border-slate-800 dark:hover:border-accent-800"
                >
                  <div className="font-semibold">{p.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{p.clientName}</div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
          <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Upcoming deadlines</div>
          <div className="mt-3 space-y-2">
            {data.upcomingDeadlines.length === 0 ? (
              <Alert>No upcoming milestone deadlines.</Alert>
            ) : (
              data.upcomingDeadlines.map((d, i) => (
                <div key={i} className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                  <div className="font-semibold">{d.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Due {d.dueDate}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
