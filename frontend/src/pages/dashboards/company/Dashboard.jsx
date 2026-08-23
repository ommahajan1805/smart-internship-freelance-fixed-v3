import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "../../../ui/Alert";
import { api } from "../../../utils/api";

function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
      {hint ? <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</div> : null}
    </div>
  );
}

export default function CompanyDashboard() {
  const nav = useNavigate();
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

  if (error) return <Alert tone="error">{error}</Alert>;
  if (!data) return null;

  return (
    <div>
      <h2 className="text-xl font-bold">Dashboard</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Your hiring activity at a glance.</p>

      <div className="mt-5 grid gap-3 md:grid-cols-4">
        <StatCard label="Internships" value={data.internships.total} hint={`${data.internships.open} open`} />
        <StatCard label="Freelance projects" value={data.projects.total} hint={`${data.projects.open} open`} />
        <StatCard label="Applicants" value={data.applicantsCount} />
        <StatCard label="Bids" value={data.bidsCount} />
      </div>

      {data.internships.total === 0 && data.projects.total === 0 ? (
        <div className="mt-5">
          <Alert>
            You haven't posted anything yet.{" "}
            <button className="font-semibold underline" onClick={() => nav("/company/post")}>
              Post your first listing
            </button>
            .
          </Alert>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Recent internships</div>
            <div className="mt-3 space-y-2">
              {data.recentInternships.length === 0 ? (
                <Alert>No internships posted yet.</Alert>
              ) : (
                data.recentInternships.map((it) => (
                  <div key={it._id} className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                    <div className="font-semibold">{it.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{it.status}</div>
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Recent projects</div>
            <div className="mt-3 space-y-2">
              {data.recentProjects.length === 0 ? (
                <Alert>No projects posted yet.</Alert>
              ) : (
                data.recentProjects.map((p) => (
                  <div key={p._id} className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                    <div className="font-semibold">{p.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{p.status}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
