import { useEffect, useState } from "react";
import Alert from "../../../ui/Alert";
import { api } from "../../../utils/api";

export default function AdminOverview() {
  const [users, setUsers] = useState([]);
  const [internships, setInternships] = useState([]);
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [u, i, p] = await Promise.all([api.adminUsers(), api.adminInternships(), api.adminProjects()]);
        if (cancelled) return;
        setUsers(u.items || []);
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
      <h2 className="text-xl font-bold">Manage platform</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Users, internships, and freelance projects (read-only view for now).
      </p>

      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      {loading ? (
        <div className="mt-5 space-y-3">
          <div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
          <div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
        </div>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <Alert>
            <div className="text-xs text-slate-500 dark:text-slate-400">Users</div>
            <div className="text-2xl font-bold">{users.length}</div>
          </Alert>
          <Alert>
            <div className="text-xs text-slate-500 dark:text-slate-400">Internships</div>
            <div className="text-2xl font-bold">{internships.length}</div>
          </Alert>
          <Alert>
            <div className="text-xs text-slate-500 dark:text-slate-400">Projects</div>
            <div className="text-2xl font-bold">{projects.length}</div>
          </Alert>
        </div>
      )}

      <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-black dark:text-slate-300">
        Next improvements: delete users/listings, moderation, role edits.
      </div>
    </div>
  );
}

