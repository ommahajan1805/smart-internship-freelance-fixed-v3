import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Alert from "../../../ui/Alert";
import { Field, Input } from "../../../ui/Form";
import { api } from "../../../utils/api";

const STATUS_LABEL = {
  draft: "Draft",
  submitted: "Submitted",
  applied: "Submitted",
  viewed: "Viewed",
  shortlisted: "Shortlisted",
  interview: "Interview",
  accepted: "Accepted",
  offer: "Accepted",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

const STATUS_TONE = {
  draft: "bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400",
  submitted: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300",
  applied: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300",
  viewed: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300",
  shortlisted: "bg-accent-50 text-accent-700 dark:bg-accent-950/40 dark:text-accent-300",
  interview: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  accepted: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  offer: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  rejected: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
  withdrawn: "bg-slate-100 text-slate-500 dark:bg-slate-900 dark:text-slate-500",
};

const FILTERS = ["all", "submitted", "viewed", "shortlisted", "interview", "accepted", "rejected", "withdrawn"];

function StatCard({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950">
      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 text-xl font-bold">{value}</div>
    </div>
  );
}

export default function Proposals() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await api.listMyProposals();
      setItems(res.items || []);
    } catch (e) {
      setError(e.message || "Failed to load proposals.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const analytics = useMemo(() => {
    const total = items.length;
    const responded = items.filter((b) => !["submitted", "applied", "withdrawn"].includes(b.status)).length;
    const interviewed = items.filter((b) => ["interview", "accepted", "offer"].includes(b.status)).length;
    const accepted = items.filter((b) => ["accepted", "offer"].includes(b.status)).length;
    return {
      total,
      responseRate: total ? Math.round((responded / total) * 100) : 0,
      interviewRate: total ? Math.round((interviewed / total) * 100) : 0,
      successRate: total ? Math.round((accepted / total) * 100) : 0,
    };
  }, [items]);

  const filtered = items.filter((b) => {
    if (filter !== "all") {
      const norm = b.status === "applied" ? "submitted" : b.status === "offer" ? "accepted" : b.status;
      if (norm !== filter) return false;
    }
    if (q && !b.project?.title?.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  async function withdraw(bid) {
    if (!window.confirm("Withdraw this proposal? This can't be undone.")) return;
    setToast("");
    try {
      await api.updateProposal(bid._id, { withdraw: true });
      setItems((cur) => cur.map((b) => (b._id === bid._id ? { ...b, status: "withdrawn" } : b)));
      setToast("Proposal withdrawn.");
      setTimeout(() => setToast(""), 3000);
    } catch (e) {
      setToast(e.message || "Failed to withdraw.");
      setTimeout(() => setToast(""), 4000);
    }
  }

  return (
    <div>
      <h2 className="text-xl font-bold">My Proposals</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Every proposal you've sent, with status, response, and success analytics.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Proposals sent" value={analytics.total} />
        <StatCard label="Response rate" value={`${analytics.responseRate}%`} />
        <StatCard label="Interview rate" value={`${analytics.interviewRate}%`} />
        <StatCard label="Success rate" value={`${analytics.successRate}%`} />
      </div>

      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}
      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={
                "rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition " +
                (filter === f
                  ? "bg-accent-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800")
              }
            >
              {f}
            </button>
          ))}
        </div>
        <div className="w-full md:w-64">
          <Field label="Search by project">
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Project title…" />
          </Field>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {loading ? (
          <>
            <div className="h-20 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
            <div className="h-20 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
          </>
        ) : filtered.length === 0 ? (
          <Alert>
            {items.length === 0
              ? "No proposals yet — head to Find Projects to send your first one."
              : "No proposals match this filter."}
          </Alert>
        ) : (
          filtered.map((b) => (
            <div key={b._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-base font-bold">{b.project?.title || "Project removed"}</div>
                  <div className="truncate text-sm text-slate-600 dark:text-slate-400">{b.project?.clientName}</div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_TONE[b.status] || STATUS_TONE.submitted}`}
                >
                  {STATUS_LABEL[b.status] || b.status}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span>Sent {new Date(b.createdAt).toLocaleDateString()}</span>
                <span>Amount ₹{b.amount}</span>
                {b.timeline ? <span>Timeline: {b.timeline}</span> : null}
                <span>Last activity {new Date(b.updatedAt).toLocaleDateString()}</span>
              </div>
              <p className="mt-2 line-clamp-2 text-sm text-slate-700 dark:text-slate-300">{b.message}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {["submitted", "applied", "viewed", "shortlisted", "interview"].includes(b.status) ? (
                  <>
                    <Link
                      to={`/freelancer/proposals/edit/${b._id}`}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
                    >
                      Edit
                    </Link>
                    <button
                      onClick={() => withdraw(b)}
                      className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-300 dark:hover:bg-rose-950/30"
                    >
                      Withdraw
                    </button>
                  </>
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
