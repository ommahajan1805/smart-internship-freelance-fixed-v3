import { useEffect, useState } from "react";
import Alert from "../../../ui/Alert";
import { Input, PrimaryButton } from "../../../ui/Form";
import { api } from "../../../utils/api";

function Stars({ value, onChange }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(value === n ? null : n)}
          className={n <= (value || 0) ? "text-amber-500" : "text-slate-300 dark:text-slate-700"}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function CandidateRow({ entry, onUpdate, onRemove }) {
  const [notes, setNotes] = useState(entry.notes || "");
  const c = entry.candidate;

  if (!c) return null;

  return (
    <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-semibold">{c.name}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400">{c.studentProfile?.headline || c.email}</div>
          {c.studentProfile?.skills?.length ? (
            <div className="mt-1 flex flex-wrap gap-1">
              {c.studentProfile.skills.slice(0, 6).map((s) => (
                <span key={s} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                  {s}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <button
          onClick={() => onRemove(c._id)}
          className="shrink-0 rounded-lg border border-rose-200 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-300 dark:hover:bg-rose-950/30"
        >
          Remove
        </button>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <Stars value={entry.rating} onChange={(rating) => onUpdate(c._id, { rating })} />
      </div>
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        onBlur={() => onUpdate(c._id, { notes })}
        rows={2}
        placeholder="Notes…"
        className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
      />
    </div>
  );
}

export default function Shortlists() {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await api.listShortlists();
      setItems(res.items || []);
    } catch (e) {
      setError(e.message || "Failed to load shortlists.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function openShortlist(id) {
    setError("");
    try {
      const res = await api.getShortlist(id);
      setSelected(res.item);
    } catch (e) {
      setError(e.message || "Failed to load shortlist.");
    }
  }

  async function createShortlist(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await api.createShortlist({ name: newName });
      setItems((cur) => [res.item, ...cur]);
      setNewName("");
    } catch (e2) {
      setError(e2.message || "Failed to create shortlist.");
    } finally {
      setCreating(false);
    }
  }

  async function deleteShortlist(id) {
    if (!window.confirm("Delete this shortlist?")) return;
    try {
      await api.deleteShortlist(id);
      setItems((cur) => cur.filter((s) => s._id !== id));
      if (selected?._id === id) setSelected(null);
    } catch (e) {
      setError(e.message || "Failed to delete.");
    }
  }

  async function onUpdateEntry(candidateId, patch) {
    try {
      const res = await api.updateShortlistEntry(selected._id, candidateId, patch);
      setSelected(res.item);
    } catch (e) {
      setError(e.message || "Failed to update.");
    }
  }

  async function onRemoveEntry(candidateId) {
    try {
      const res = await api.removeFromShortlist(selected._id, candidateId);
      setSelected(res.item);
    } catch (e) {
      setError(e.message || "Failed to remove.");
    }
  }

  return (
    <div>
      <h2 className="text-xl font-bold">Shortlists</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Compare candidates side by side with notes and ratings — add people from Applications.
      </p>

      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      <form onSubmit={createShortlist} className="mt-5 flex gap-2">
        <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder='e.g. "Frontend Intern — Sept 2026"' className="flex-1" />
        <PrimaryButton disabled={creating}>{creating ? "Creating…" : "New shortlist"}</PrimaryButton>
      </form>

      <div className="mt-5 grid gap-4 md:grid-cols-[260px_1fr]">
        <div className="space-y-2">
          {loading ? (
            <div className="h-20 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
          ) : items.length === 0 ? (
            <Alert>No shortlists yet.</Alert>
          ) : (
            items.map((s) => (
              <div key={s._id} className="flex items-center gap-1">
                <button
                  onClick={() => openShortlist(s._id)}
                  className={
                    "flex-1 rounded-xl border px-3 py-2 text-left text-sm font-semibold transition " +
                    (selected?._id === s._id
                      ? "border-accent-300 bg-accent-50 text-accent-700 dark:border-accent-800 dark:bg-accent-950/40 dark:text-accent-300"
                      : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900")
                  }
                >
                  {s.name}
                  <span className="ml-1 text-xs font-normal text-slate-500 dark:text-slate-400">({s.candidateCount})</span>
                </button>
                <button
                  onClick={() => deleteShortlist(s._id)}
                  className="rounded-lg border border-rose-200 px-2 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-300 dark:hover:bg-rose-950/30"
                >
                  ✕
                </button>
              </div>
            ))
          )}
        </div>

        <div>
          {!selected ? (
            <Alert>Select a shortlist to view candidates.</Alert>
          ) : selected.entries.length === 0 ? (
            <Alert>No candidates in this shortlist yet — add some from the Applications page.</Alert>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {selected.entries.map((entry) => (
                <CandidateRow key={entry.candidateId} entry={entry} onUpdate={onUpdateEntry} onRemove={onRemoveEntry} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
