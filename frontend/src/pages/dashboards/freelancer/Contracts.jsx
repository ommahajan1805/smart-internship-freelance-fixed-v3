import { useEffect, useState } from "react";
import Alert from "../../../ui/Alert";
import { Input } from "../../../ui/Form";
import { api } from "../../../utils/api";

const STATUS_TONE = {
  pending: "bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400",
  active: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  completed: "bg-accent-50 text-accent-700 dark:bg-accent-950/40 dark:text-accent-300",
  cancelled: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
};

const MILESTONE_TONE = {
  pending: "text-slate-500 dark:text-slate-400",
  in_progress: "text-amber-600 dark:text-amber-400",
  completed: "text-emerald-600 dark:text-emerald-400",
};

function AddMilestone({ contract, onAdd }) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onAdd(contract, { title, dueDate });
      setTitle("");
      setDueDate("");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-2 flex flex-wrap gap-2">
      <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Milestone title" className="flex-1" />
      <input
        type="date"
        value={dueDate}
        onChange={(e) => setDueDate(e.target.value)}
        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
      />
      <button
        type="submit"
        disabled={saving}
        className="rounded-xl bg-accent-600 px-3 py-2 text-xs font-semibold text-white hover:bg-accent-500 disabled:opacity-60"
      >
        {saving ? "Adding…" : "Add"}
      </button>
    </form>
  );
}

function ContractCard({ contract, onStatusChange, onMilestoneChange, onAddMilestone }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-base font-bold">{contract.project?.title || "Project"}</div>
          <div className="text-sm text-slate-600 dark:text-slate-400">
            Budget ₹{contract.budget} {contract.timeline ? `• ${contract.timeline}` : ""}
          </div>
        </div>
        <select
          value={contract.status}
          onChange={(e) => onStatusChange(contract, e.target.value)}
          className={`shrink-0 rounded-full border-0 px-2.5 py-1 text-xs font-bold ${STATUS_TONE[contract.status]}`}
        >
          <option value="pending">Pending</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {contract.scope ? (
        <p className="mt-2 line-clamp-2 text-sm text-slate-700 dark:text-slate-300">{contract.scope}</p>
      ) : null}

      <div className="mt-3">
        <div className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Milestones</div>
        {contract.milestones?.length ? (
          <div className="mt-2 space-y-2">
            {contract.milestones.map((m) => (
              <div key={m._id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-2 text-sm dark:border-slate-800">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{m.title}</div>
                  {m.dueDate ? <div className="text-xs text-slate-500 dark:text-slate-400">Due {m.dueDate}</div> : null}
                </div>
                <select
                  value={m.status}
                  onChange={(e) => onMilestoneChange(contract, m._id, e.target.value)}
                  className={`shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold dark:border-slate-800 dark:bg-slate-950 ${MILESTONE_TONE[m.status]}`}
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">No milestones added yet.</div>
        )}
        <AddMilestone contract={contract} onAdd={onAddMilestone} />
      </div>
    </div>
  );
}

export default function Contracts() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await api.listContracts();
      setItems(res.items || []);
    } catch (e) {
      setError(e.message || "Failed to load contracts.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onStatusChange(contract, status) {
    setItems((cur) => cur.map((c) => (c._id === contract._id ? { ...c, status } : c)));
    try {
      await api.updateContractStatus(contract._id, { status });
    } catch (e) {
      setError(e.message || "Failed to update status.");
      load();
    }
  }

  async function onAddMilestone(contract, payload) {
    try {
      const res = await api.addMilestone(contract._id, payload);
      setItems((cur) => cur.map((c) => (c._id === contract._id ? { ...c, milestones: res.contract.milestones } : c)));
    } catch (e) {
      setError(e.message || "Failed to add milestone.");
    }
  }

  async function onMilestoneChange(contract, milestoneId, status) {
    setItems((cur) =>
      cur.map((c) =>
        c._id === contract._id
          ? { ...c, milestones: c.milestones.map((m) => (m._id === milestoneId ? { ...m, status } : m)) }
          : c
      )
    );
    try {
      await api.updateMilestoneStatus(contract._id, milestoneId, { status });
    } catch (e) {
      setError(e.message || "Failed to update milestone.");
      load();
    }
  }

  return (
    <div>
      <h2 className="text-xl font-bold">My Contracts</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Created automatically when a client accepts your proposal. Track scope, budget, timeline, and milestones here.
      </p>

      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      <div className="mt-5 space-y-3">
        {loading ? (
          <>
            <div className="h-32 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
            <div className="h-32 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
          </>
        ) : items.length === 0 ? (
          <Alert>No contracts yet — they appear here once a client accepts one of your proposals.</Alert>
        ) : (
          items.map((c) => (
            <ContractCard
              key={c._id}
              contract={c}
              onStatusChange={onStatusChange}
              onMilestoneChange={onMilestoneChange}
              onAddMilestone={onAddMilestone}
            />
          ))
        )}
      </div>
    </div>
  );
}
