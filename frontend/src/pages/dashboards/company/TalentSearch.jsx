import { useState } from "react";
import Alert from "../../../ui/Alert";
import { Field, Input, PrimaryButton } from "../../../ui/Form";
import Modal from "../../../ui/Modal";
import { api } from "../../../utils/api";

function CandidateCard({ c, onShortlist }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-start gap-3">
        {c.avatarUrl ? (
          <img src={c.avatarUrl} alt="" className="h-12 w-12 shrink-0 rounded-2xl object-cover" />
        ) : (
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent-600 text-lg font-extrabold text-white">
            {c.name?.[0]?.toUpperCase() || "•"}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate font-bold">{c.name}</div>
          <div className="truncate text-sm text-slate-600 dark:text-slate-400">{c.headline || (c.role === "freelancer" ? "Freelancer" : "Candidate")}</div>
          <div className="text-xs text-slate-500 dark:text-slate-500">{c.location || "Location not set"}</div>
        </div>
      </div>
      {c.skills?.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {c.skills.slice(0, 8).map((s) => (
            <span key={s} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-900 dark:text-slate-400">
              {s}
            </span>
          ))}
        </div>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
        <span>{c.experienceCount} experience entr{c.experienceCount === 1 ? "y" : "ies"}</span>
        <span>{c.portfolioCount} portfolio project{c.portfolioCount === 1 ? "" : "s"}</span>
        {c.availability ? <span>Available: {c.availability}</span> : null}
        <span className="capitalize">{c.workMode} preference</span>
      </div>
      <button
        onClick={() => onShortlist(c)}
        className="mt-3 w-full rounded-xl bg-accent-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-accent-500"
      >
        + Add to shortlist
      </button>
    </div>
  );
}

export default function TalentSearch() {
  const [skills, setSkills] = useState("");
  const [location, setLocation] = useState("");
  const [role, setRole] = useState("");
  const [remote, setRemote] = useState("");
  const [q, setQ] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  async function search(e) {
    e?.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api.searchTalent({ skills, location, role, remote, q });
      setItems(res.items || []);
      setSearched(true);
    } catch (e2) {
      setError(e2.message || "Search failed.");
    } finally {
      setLoading(false);
    }
  }

  const [shortlistTarget, setShortlistTarget] = useState(null);
  const [shortlistName, setShortlistName] = useState("");
  const [existingShortlists, setExistingShortlists] = useState([]);
  const [shortlistSaving, setShortlistSaving] = useState(false);

  async function onShortlist(candidate) {
    setShortlistTarget(candidate);
    setShortlistName("");
    try {
      const res = await api.listShortlists();
      setExistingShortlists(res.items || []);
    } catch {
      setExistingShortlists([]);
    }
  }

  async function confirmShortlist(name) {
    if (!name?.trim() || !shortlistTarget) return;
    setShortlistSaving(true);
    try {
      const existing = existingShortlists.find((s) => s.name === name);
      const listId = existing ? existing._id : (await api.createShortlist({ name })).item._id;
      await api.addToShortlist(listId, shortlistTarget.id);
      setToast("Added to shortlist.");
      setTimeout(() => setToast(""), 3000);
      setShortlistTarget(null);
    } catch (e) {
      setError(e.message || "Failed to shortlist.");
    } finally {
      setShortlistSaving(false);
    }
  }

  return (
    <div>
      <h2 className="text-xl font-bold">Talent Search</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Search candidates and freelancers by skills, location, and preferences. Only shows people who've kept their
        profile discoverable.
      </p>

      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}
      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      <form onSubmit={search} className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950 sm:grid-cols-2 lg:grid-cols-5">
        <Field label="Skills" hint="Comma-separated">
          <Input value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="React, Node" />
        </Field>
        <Field label="Location">
          <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Bengaluru" />
        </Field>
        <Field label="Role">
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
          >
            <option value="">Any</option>
            <option value="student">Candidate</option>
            <option value="freelancer">Freelancer</option>
          </select>
        </Field>
        <Field label="Remote preference">
          <select
            value={remote}
            onChange={(e) => setRemote(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
          >
            <option value="">Any</option>
            <option value="remote">Remote</option>
            <option value="onsite">Onsite</option>
            <option value="hybrid">Hybrid</option>
          </select>
        </Field>
        <Field label="Keyword">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, headline…" />
        </Field>
        <div className="sm:col-span-2 lg:col-span-5">
          <PrimaryButton disabled={loading} className="w-full sm:w-auto">
            {loading ? "Searching…" : "Search talent"}
          </PrimaryButton>
        </div>
      </form>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {!searched ? (
          <div className="sm:col-span-2 lg:col-span-3">
            <Alert>Set your filters and search to find candidates and freelancers.</Alert>
          </div>
        ) : loading ? (
          <>
            <div className="h-48 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
            <div className="h-48 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
          </>
        ) : items.length === 0 ? (
          <div className="sm:col-span-2 lg:col-span-3">
            <Alert>No matching profiles found. Try broadening your filters.</Alert>
          </div>
        ) : (
          items.map((c) => <CandidateCard key={c.id} c={c} onShortlist={onShortlist} />)
        )}
      </div>

      <Modal
        open={!!shortlistTarget}
        onClose={() => (shortlistSaving ? null : setShortlistTarget(null))}
        title="Add to shortlist"
        subtitle={shortlistTarget?.name}
      >
        <div className="space-y-4">
          <Field label="Shortlist name" hint="Type a new name or pick an existing one below">
            <Input
              value={shortlistName}
              onChange={(e) => setShortlistName(e.target.value)}
              placeholder='e.g. "Frontend Intern — Sept 2026"'
              autoFocus
            />
          </Field>
          {existingShortlists.length ? (
            <div>
              <div className="mb-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">Existing shortlists</div>
              <div className="flex flex-wrap gap-2">
                {existingShortlists.map((s) => (
                  <button
                    key={s._id}
                    type="button"
                    onClick={() => setShortlistName(s.name)}
                    className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:border-accent-400 hover:text-accent-600 dark:border-slate-800 dark:text-slate-400"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <PrimaryButton
            disabled={shortlistSaving || !shortlistName.trim()}
            onClick={() => confirmShortlist(shortlistName)}
            className="w-full"
          >
            {shortlistSaving ? "Adding…" : "Add to shortlist"}
          </PrimaryButton>
        </div>
      </Modal>
    </div>
  );
}
