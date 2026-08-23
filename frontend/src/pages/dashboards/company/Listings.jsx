import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "../../../ui/Alert";
import { api } from "../../../utils/api";

export default function CompanyListings() {
  const nav = useNavigate();
  const [internships, setInternships] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [i, p] = await Promise.all([api.companyInternshipsMine(), api.companyProjectsMine()]);
        if (cancelled) return;
        setInternships(i.items || []);
        setProjects(p.items || []);
      } catch (e) {
        if (!cancelled) setError(e.message || "Failed to load.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <h2 className="text-xl font-bold">My listings</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        View the internships and projects you posted.
      </p>

      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      {loading ? (
        <div className="mt-5 space-y-3">
          <div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
          <div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
        </div>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Internships</div>
            <div className="mt-2 space-y-2">
              {internships.length === 0 ? (
                <Alert>No internships yet.</Alert>
              ) : (
                internships.map((it) => (
                  <div key={it._id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{it.title}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      {it.mode} • {it.location || "—"}
                    </div>
                      </div>
                      <button
                        onClick={() => nav(`/company/applicants?internshipId=${it._id}`)}
                        className="shrink-0 rounded-xl bg-accent-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-accent-500"
                      >
                        View applicants
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Freelance projects</div>
            <div className="mt-2 space-y-2">
              {projects.length === 0 ? (
                <Alert>No projects yet.</Alert>
              ) : (
                projects.map((p) => (
                  <div key={p._id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{p.title}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      {p.timeline || "—"} • {p.budget || "—"}
                    </div>
                      </div>
                      <button
                        onClick={() => nav(`/company/applicants?projectId=${p._id}`)}
                        className="shrink-0 rounded-xl bg-accent-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-accent-500"
                      >
                        View bids
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-black dark:text-slate-300">
        Next improvements: edit/delete listings, close/open status toggles.
      </div>
    </div>
  );
}

