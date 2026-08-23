import { useEffect, useState } from "react";
import Alert from "../../../ui/Alert";
import { Textarea } from "../../../ui/Form";
import { api } from "../../../utils/api";
import { useAuth } from "../../../state/auth";

const COLUMNS = [
  { id: "saved", label: "Saved" },
  { id: "applied", label: "Applied" },
  { id: "assessment", label: "Assessment" },
  { id: "interview", label: "Interview" },
  { id: "offer", label: "Offer" },
  { id: "rejected", label: "Rejected" },
  { id: "withdrawn", label: "Withdrawn" },
];

const MOVABLE_STATUSES = ["applied", "assessment", "interview", "offer", "rejected", "withdrawn"];

function timeAgo(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  return d.toLocaleDateString();
}

function Card({ item, browsePath, onChange }) {
  const [expanded, setExpanded] = useState(false);
  const [notes, setNotes] = useState(item.notes || "");
  const [followUpAt, setFollowUpAt] = useState(item.followUpAt || "");
  const [saving, setSaving] = useState(false);

  const isSavedOnly = item.status === "saved";

  async function changeStatus(nextStatus) {
    await onChange(item, { status: nextStatus });
  }

  async function saveDetails() {
    setSaving(true);
    try {
      await onChange(item, { notes, followUpAt });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-bold">{item.listing?.title || "Listing removed"}</div>
          <div className="truncate text-xs text-slate-500 dark:text-slate-400">
            {item.listing?.org} {item.listing?.meta ? `• ${item.listing.meta}` : ""}
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
          {item.kind === "internship" ? "Internship" : "Project"}
        </span>
      </div>

      <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
        {isSavedOnly ? "Saved" : "Applied"} {timeAgo(item.appliedAt)}
      </div>

      {isSavedOnly ? (
        <a
          href={browsePath}
          className="mt-2 block rounded-lg border border-accent-200 bg-accent-50 px-2 py-1.5 text-center text-xs font-semibold text-accent-700 hover:bg-accent-100 dark:border-accent-900/50 dark:bg-accent-950/40 dark:text-accent-300"
        >
          Go apply →
        </a>
      ) : (
        <>
          <select
            value={item.status}
            onChange={(e) => changeStatus(e.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
          >
            {MOVABLE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s[0].toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="mt-2 text-xs font-semibold text-accent-600 hover:underline dark:text-accent-400"
          >
            {expanded ? "Hide notes" : item.notes || item.followUpAt ? "Edit notes" : "Add notes"}
          </button>

          {expanded ? (
            <div className="mt-2 space-y-2">
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Interview notes, contacts, next steps…"
                className="text-xs"
              />
              <input
                type="date"
                value={followUpAt}
                onChange={(e) => setFollowUpAt(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
              />
              <button
                type="button"
                onClick={saveDetails}
                disabled={saving}
                className="w-full rounded-lg bg-accent-600 px-2 py-1.5 text-xs font-semibold text-white hover:bg-accent-500 disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save notes"}
              </button>
            </div>
          ) : item.followUpAt ? (
            <div className="mt-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
              Follow up {item.followUpAt}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

export default function Applications() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const browsePath = user?.role === "freelancer" ? "/freelancer/projects" : "/student/internships";

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await api.listApplications();
      setItems(res.items || []);
    } catch (e) {
      setError(e.message || "Failed to load applications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onChange(item, patch) {
    const prev = items;
    setItems((cur) => cur.map((it) => (it._id === item._id ? { ...it, ...patch } : it)));
    try {
      await api.updateApplication(item.kind, item._id, patch);
    } catch (e) {
      setItems(prev);
      setError(e.message || "Failed to update.");
      setTimeout(() => setError(""), 4000);
    }
  }

  const byStatus = COLUMNS.reduce((acc, col) => {
    acc[col.id] = items.filter((it) => it.status === col.id);
    return acc;
  }, {});

  return (
    <div>
      <h2 className="text-xl font-bold">Applications</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Track every internship and project from saved through offer — move a card's status, add notes, and set a
        follow-up date.
      </p>

      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      {loading ? (
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-5">
          <Alert>
            Nothing here yet — save or apply to internships and projects to start tracking them.
          </Alert>
        </div>
      ) : (
        <div className="mt-5 flex gap-3 overflow-x-auto pb-2">
          {COLUMNS.map((col) => (
            <div key={col.id} className="w-64 shrink-0">
              <div className="mb-2 flex items-center justify-between px-1">
                <div className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {col.label}
                </div>
                <div className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  {byStatus[col.id].length}
                </div>
              </div>
              <div className="space-y-2 rounded-2xl bg-slate-50 p-2 dark:bg-slate-900/40 min-h-[80px]">
                {byStatus[col.id].length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-3 text-center text-xs text-slate-400 dark:border-slate-800 dark:text-slate-600">
                    Empty
                  </div>
                ) : (
                  byStatus[col.id].map((item) => (
                    <Card key={item._id} item={item} browsePath={browsePath} onChange={onChange} />
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
