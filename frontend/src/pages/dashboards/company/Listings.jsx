import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "../../../ui/Alert";
import { api } from "../../../utils/api";

const STATUS_TONE = {
  draft: "bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400",
  open: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  paused: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  closed: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
};

function OpportunityRow({ item, onView, onStatusChange, onDelete, viewLabel }) {
  return (
    <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate font-semibold">{item.title}</div>
          <div className="text-xs text-slate-600 dark:text-slate-400">
            {item.mode ? `${item.mode} • ${item.location || "—"}` : `${item.timeline || "—"} • ${item.budget || "—"}`}
          </div>
        </div>
        <select
          value={item.status}
          onChange={(e) => onStatusChange(item, e.target.value)}
          className={`shrink-0 rounded-full border-0 px-2.5 py-1 text-xs font-bold ${STATUS_TONE[item.status] || STATUS_TONE.open}`}
        >
          <option value="draft">Draft</option>
          <option value="open">Published</option>
          <option value="paused">Paused</option>
          <option value="closed">Closed</option>
        </select>
      </div>
      <div className="mt-2 flex gap-2">
        <button
          onClick={onView}
          className="rounded-lg bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-accent-500"
        >
          {viewLabel}
        </button>
        <button
          onClick={() => onDelete(item)}
          className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-300 dark:hover:bg-rose-950/30"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

export default function CompanyListings() {
  const nav = useNavigate();
  const [internships, setInternships] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [i, p] = await Promise.all([api.companyInternshipsMine(), api.companyProjectsMine()]);
      setInternships(i.items || []);
      setProjects(p.items || []);
    } catch (e) {
      setError(e.message || "Failed to load.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onInternshipStatus(item, status) {
    setInternships((cur) => cur.map((i) => (i._id === item._id ? { ...i, status } : i)));
    try {
      await api.companyUpdateInternship(item._id, { status });
    } catch (e) {
      setError(e.message || "Failed to update status.");
      load();
    }
  }

  async function onProjectStatus(item, status) {
    setProjects((cur) => cur.map((p) => (p._id === item._id ? { ...p, status } : p)));
    try {
      await api.companyUpdateProject(item._id, { status });
    } catch (e) {
      setError(e.message || "Failed to update status.");
      load();
    }
  }

  async function onDeleteInternship(item) {
    if (!window.confirm(`Delete "${item.title}"? This can't be undone.`)) return;
    try {
      await api.companyDeleteInternship(item._id);
      setInternships((cur) => cur.filter((i) => i._id !== item._id));
    } catch (e) {
      setError(e.message || "Failed to delete.");
    }
  }

  async function onDeleteProject(item) {
    if (!window.confirm(`Delete "${item.title}"? This can't be undone.`)) return;
    try {
      await api.companyDeleteProject(item._id);
      setProjects((cur) => cur.filter((p) => p._id !== item._id));
    } catch (e) {
      setError(e.message || "Failed to delete.");
    }
  }

  return (
    <div>
      <h2 className="text-xl font-bold">Manage Opportunities</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Every internship and freelance project you've posted — publish drafts, pause, close, or delete.
      </p>

      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      {loading ? (
        <div className="mt-5 space-y-3">
          <div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
          <div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
        </div>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Internships</div>
            <div className="mt-2 space-y-2">
              {internships.length === 0 ? (
                <Alert>No internships yet.</Alert>
              ) : (
                internships.map((it) => (
                  <OpportunityRow
                    key={it._id}
                    item={it}
                    viewLabel="View applicants"
                    onView={() => nav(`/company/applications?internshipId=${it._id}`)}
                    onStatusChange={onInternshipStatus}
                    onDelete={onDeleteInternship}
                  />
                ))
              )}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Freelance projects</div>
            <div className="mt-2 space-y-2">
              {projects.length === 0 ? (
                <Alert>No projects yet.</Alert>
              ) : (
                projects.map((p) => (
                  <OpportunityRow
                    key={p._id}
                    item={p}
                    viewLabel="View proposals"
                    onView={() => nav(`/company/applications?projectId=${p._id}`)}
                    onStatusChange={onProjectStatus}
                    onDelete={onDeleteProject}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
