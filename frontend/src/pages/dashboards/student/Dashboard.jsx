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

function ProgressRing({ percent }) {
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

function ActionRow({ to, label }) {
  return (
    <Link
      to={to}
      className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
    >
      {label}
      <span aria-hidden>→</span>
    </Link>
  );
}

const FIELD_LABELS = {
  headline: "Add a headline",
  skills: "Add your skills",
  location: "Add your location",
  portfolio: "Add a portfolio link",
  github: "Add your GitHub link",
  linkedin: "Add your LinkedIn link",
  expectedCompensation: "Set your expected compensation",
  availability: "Set your availability",
  preferredRoles: "Add preferred roles",
  preferredLocations: "Add preferred locations",
  education: "Add your education",
  experience: "Add your experience",
  projects: "Add a project",
  certifications: "Add a certification",
};

export default function Dashboard() {
  const { user } = useAuth();
  const base = user?.role === "freelancer" ? "/freelancer" : "/student";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await api.getDashboard();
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

  if (error) {
    return <Alert tone="error">{error}</Alert>;
  }

  if (!data) return null;

  const quickActions = [
    { to: `${base}/resumes`, label: "Build Resume", icon: "M7 3h7l4 4v14H7V3Zm7 0v4h4M9 12h6M9 15h6M9 9h2" },
    { to: `${base}/ats-checker`, label: "Check ATS Score", icon: "M9 11.5 11 13.5 15.5 8.5M12 3l7 3v6c0 5-3.5 8.2-7 9-3.5-.8-7-4-7-9V6l7-3Z" },
    { to: `${base}/internships`, label: "Find Internship", icon: "M4 8h16v11H4V8Zm4 0V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M4 12h16", hide: user?.role !== "student" },
    { to: `${base}/projects`, label: "Find Freelance Work", icon: "M13 3 4 14h7l-1 7 9-11h-7l1-7Z" },
    { to: `${base}/career-assistant?tab=interview`, label: "Prepare for Interview", icon: "M8 10h.01M12 10h.01M16 10h.01M21 12c0 4-4 7-9 7a10 10 0 0 1-3-.4L3 20l1.3-4A7 7 0 0 1 3 12c0-4 4-7 9-7s9 3 9 7Z" },
    { to: `${base}/career-assistant`, label: "Ask AI Career Assistant", icon: "M12 3v3m0 12v3m9-9h-3M6 12H3m14.5-6.5-2 2m-9 9-2 2m0-13 2 2m9 9 2 2M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" },
  ].filter((a) => !a.hide);

  const actions = [];
  if (data.resumesCount === 0) {
    actions.push({ to: `${base}/resumes`, label: "Build your first resume" });
  }
  if (data.latestAtsScore == null) {
    actions.push({ to: `${base}/ats-checker`, label: "Check your resume's ATS compatibility" });
  } else if (data.latestAtsScore < 60) {
    actions.push({ to: `${base}/ats-checker`, label: `Your last ATS score was ${data.latestAtsScore} — see how to improve it` });
  }
  if (data.profileCompletion.percent < 100) {
    const nextMissing = data.profileCompletion.missing[0];
    actions.push({ to: `${base}/profile`, label: FIELD_LABELS[nextMissing] || "Complete your profile" });
  }
  if (data.topSkillGaps.length > 0) {
    actions.push({ to: `${base}/skill-gap`, label: `Learn "${data.topSkillGaps[0].skill}" — asked for in ${data.topSkillGaps[0].count} listings` });
  }
  if (data.bookmarksCount === 0) {
    actions.push({ to: `${base}/projects`, label: "Bookmark opportunities you're interested in" });
  }
  if (data.unreadNotifications > 0) {
    actions.push({ to: `${base}/notifications`, label: `Read ${data.unreadNotifications} unread notification${data.unreadNotifications === 1 ? "" : "s"}` });
  }

  return (
    <div>
      <h2 className="text-xl font-bold">Dashboard</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Welcome back, {user?.name?.split(" ")[0] || "there"} — here's your career progress at a glance.
      </p>

      <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {quickActions.map((a) => (
          <QuickAction key={a.to + a.label} to={a.to} label={a.label} icon={a.icon} />
        ))}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[auto_1fr] md:items-center rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
        <ProgressRing percent={data.profileCompletion.percent} />
        <div>
          <div className="font-bold">Profile completion</div>
          <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {data.profileCompletion.percent === 100
              ? "Your profile is fully filled out."
              : `${data.profileCompletion.missing.length} section${data.profileCompletion.missing.length === 1 ? "" : "s"} left to fill in.`}
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-4">
        {user?.role === "student" ? (
          <StatCard label="Applications" value={data.applications.total} hint={Object.entries(data.applications.byStatus).map(([k, v]) => `${k}: ${v}`).join(", ") || "None yet"} />
        ) : null}
        <StatCard label="Bids" value={data.bids.total} hint={Object.entries(data.bids.byStatus).map(([k, v]) => `${k}: ${v}`).join(", ") || "None yet"} />
        <StatCard label="Resumes" value={data.resumesCount} />
        <StatCard label="Latest ATS score" value={data.latestAtsScore ?? "—"} />
        <StatCard label="Saved" value={data.bookmarksCount} />
        <StatCard
          label="Upcoming interviews"
          value={(data.applications.byStatus.interview || 0) + (data.bids.byStatus.interview || 0)}
        />
        <StatCard label="Unread notifications" value={data.unreadNotifications} />
      </div>

      {actions.length > 0 ? (
        <div className="mt-5">
          <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Recommended actions</div>
          <div className="mt-2 space-y-2">
            {actions.map((a) => (
              <ActionRow key={a.to + a.label} to={a.to} label={a.label} />
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {user?.role === "student" ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Top internship matches</div>
            <div className="mt-3 space-y-2">
              {data.recommendedInternships.length === 0 ? (
                <Alert>No matches yet — add skills to your profile.</Alert>
              ) : (
                data.recommendedInternships.map((it) => (
                  <div key={it._id} className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                    <div className="font-semibold">{it.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{it.companyName}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
          <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Top project matches</div>
          <div className="mt-3 space-y-2">
            {data.recommendedProjects.length === 0 ? (
              <Alert>No matches yet — add skills to your profile.</Alert>
            ) : (
              data.recommendedProjects.map((p) => (
                <div key={p._id} className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                  <div className="font-semibold">{p.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{p.clientName}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
