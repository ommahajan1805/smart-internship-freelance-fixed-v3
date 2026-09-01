import { useEffect, useMemo, useState } from "react";
import Alert from "../../../ui/Alert";
import { Field, Input, PrimaryButton } from "../../../ui/Form";
import { api } from "../../../utils/api";

export default function StudentBookmarks() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bookmarks, setBookmarks] = useState([]);
  const [internships, setInternships] = useState([]);
  const [projects, setProjects] = useState([]);
  const [q, setQ] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [b, i, p] = await Promise.all([api.listBookmarks(), api.listInternships({ status: "open" }), api.listProjects({ status: "open" })]);
      setBookmarks(b.items || []);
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

  const saved = useMemo(() => {
    const byId = new Map();
    internships.forEach((it) => byId.set(String(it._id), { kind: "internship", item: it }));
    projects.forEach((p) => byId.set(String(p._id), { kind: "project", item: p }));
    const items = bookmarks
      .map((b) => byId.get(String(b.itemId)))
      .filter(Boolean)
      .map((x) => x);
    if (!q.trim()) return items;
    const s = q.toLowerCase();
    return items.filter((x) => (x.item.title || "").toLowerCase().includes(s));
  }, [bookmarks, internships, projects, q]);

  async function remove(kind, itemId) {
    await api.removeBookmark({ kind, itemId });
    await load();
  }

  return (
    <div>
      <h2 className="text-xl font-bold">Saved / Bookmarked</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Your favorite internships and projects.
      </p>

      <div className="mt-4 grid gap-3 md:grid-cols-[1fr_180px]">
        <Field label="Search saved">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search saved titles…" />
        </Field>
        <div className="flex items-end">
          <PrimaryButton onClick={load} className="w-full">Refresh</PrimaryButton>
        </div>
      </div>

      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      <div className="mt-5 space-y-3">
        {loading ? (
          <>
            <div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
            <div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
          </>
        ) : saved.length === 0 ? (
          <Alert>No saved items yet. Use “Save” on listings to bookmark.</Alert>
        ) : (
          saved.map(({ kind, item }) => (
            <div key={item._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-base font-bold">{item.title}</div>
                  <div className="truncate text-sm text-slate-600 dark:text-slate-400">
                    {kind === "internship" ? item.companyName : item.clientName} • {kind}
                  </div>
                </div>
                <button
                  onClick={() => remove(kind, item._id)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
                >
                  Remove
                </button>
              </div>
              <div className="mt-2 line-clamp-2 text-sm text-slate-700 dark:text-slate-300">{item.description}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

