import { useEffect, useState } from "react";
import Alert from "../../../ui/Alert";
import { api } from "../../../utils/api";

const currency = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

function StatCard({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
    </div>
  );
}

export default function Earnings() {
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await api.listContracts();
        if (!cancelled) setContracts(res.items || []);
      } catch (e) {
        if (!cancelled) setError(e.message || "Failed to load earnings.");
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

  const completed = contracts.filter((c) => c.status === "completed");
  const active = contracts.filter((c) => c.status === "active");
  const total = [...completed, ...active].reduce((sum, c) => sum + (c.budget || 0), 0);
  const monthStart = new Date();
  monthStart.setDate(1);
  const currentMonth = completed
    .filter((c) => new Date(c.updatedAt) >= monthStart)
    .reduce((sum, c) => sum + (c.budget || 0), 0);
  const pending = active.reduce((sum, c) => sum + (c.budget || 0), 0);
  const avgValue = completed.length ? Math.round(completed.reduce((s, c) => s + (c.budget || 0), 0) / completed.length) : 0;

  const maxBudget = Math.max(1, ...contracts.map((c) => c.budget || 0));

  return (
    <div>
      <h2 className="text-xl font-bold">Earnings</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Figures reflect accepted proposal amounts on your contracts — this platform does not process real payments,
        so treat these as project records, not a live payment balance.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total earnings" value={currency(total)} />
        <StatCard label="This month" value={currency(currentMonth)} />
        <StatCard label="Pending (active contracts)" value={currency(pending)} />
        <StatCard label="Avg. project value" value={currency(avgValue)} />
      </div>

      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">By contract</div>
        {contracts.length === 0 ? (
          <div className="mt-3">
            <Alert>No contracts yet.</Alert>
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {contracts.map((c) => (
              <div key={c._id} className="flex items-center gap-3">
                <div className="w-32 shrink-0 truncate text-sm font-medium">{c.project?.title || "Project"}</div>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-900">
                  <div
                    className={`h-full rounded-full ${c.status === "completed" ? "bg-emerald-500" : c.status === "active" ? "bg-accent-500" : "bg-slate-300 dark:bg-slate-700"}`}
                    style={{ width: `${Math.max(4, Math.round(((c.budget || 0) / maxBudget) * 100))}%` }}
                  />
                </div>
                <div className="w-20 shrink-0 text-right text-sm font-bold">{currency(c.budget)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
