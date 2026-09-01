import { useEffect, useState } from "react";
import Alert from "../../../ui/Alert";
import { Field, Input, PrimaryButton, SecondaryButton, Textarea } from "../../../ui/Form";
import { api } from "../../../utils/api";
import { useAuth } from "../../../state/auth";

const EMPTY = {
  title: "",
  category: "",
  description: "",
  problem: "",
  solution: "",
  role: "",
  results: "",
  technologies: "",
  screenshots: "",
  githubUrl: "",
  liveUrl: "",
  highlighted: false,
};

function toPayload(form) {
  return {
    ...form,
    technologies: form.technologies.split(",").map((s) => s.trim()).filter(Boolean),
    screenshots: form.screenshots.split(",").map((s) => s.trim()).filter(Boolean),
  };
}

function fromItem(item) {
  return {
    ...EMPTY,
    ...item,
    technologies: (item.technologies || []).join(", "),
    screenshots: (item.screenshots || []).join(", "),
  };
}

export default function Portfolio() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await api.listPortfolio();
      setItems(res.items || []);
    } catch (e) {
      setError(e.message || "Failed to load portfolio.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function startNew() {
    setEditingId(null);
    setForm(EMPTY);
    setShowForm(true);
  }

  function startEdit(item) {
    setEditingId(item._id);
    setForm(fromItem(item));
    setShowForm(true);
  }

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = toPayload(form);
      if (editingId) {
        await api.updatePortfolioProject(editingId, payload);
      } else {
        await api.createPortfolioProject(payload);
      }
      setShowForm(false);
      setToast("Portfolio project saved.");
      setTimeout(() => setToast(""), 3000);
      load();
    } catch (e2) {
      setError(e2.message || "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id) {
    if (!window.confirm("Delete this portfolio project?")) return;
    try {
      await api.deletePortfolioProject(id);
      setItems((cur) => cur.filter((i) => i._id !== id));
    } catch (e) {
      setError(e.message || "Failed to delete.");
    }
  }

  const publicUrl = user ? `${window.location.origin}/portfolio/${user.id}` : "";

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Portfolio</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Showcase real projects — clients see these when reviewing your proposals.
          </p>
        </div>
        <PrimaryButton onClick={startNew}>+ Add project</PrimaryButton>
      </div>

      {user ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
          <span className="font-semibold text-slate-600 dark:text-slate-400">Public portfolio:</span>
          <a href={publicUrl} target="_blank" rel="noreferrer" className="truncate text-accent-600 underline dark:text-accent-400">
            {publicUrl}
          </a>
        </div>
      ) : null}

      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}
      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      {showForm ? (
        <form onSubmit={save} className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title">
              <Input value={form.title} onChange={(e) => set("title", e.target.value)} required />
            </Field>
            <Field label="Category">
              <Input value={form.category} onChange={(e) => set("category", e.target.value)} placeholder="Web app, Mobile, Design…" />
            </Field>
          </div>
          <Field label="Description">
            <Textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={3} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Problem">
              <Textarea value={form.problem} onChange={(e) => set("problem", e.target.value)} rows={2} />
            </Field>
            <Field label="Solution">
              <Textarea value={form.solution} onChange={(e) => set("solution", e.target.value)} rows={2} />
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Your role">
              <Input value={form.role} onChange={(e) => set("role", e.target.value)} placeholder="Lead developer, Designer…" />
            </Field>
            <Field label="Results" hint="Only real, measurable outcomes">
              <Input value={form.results} onChange={(e) => set("results", e.target.value)} placeholder="e.g. Cut load time by 40%" />
            </Field>
          </div>
          <Field label="Technologies" hint="Comma-separated">
            <Input value={form.technologies} onChange={(e) => set("technologies", e.target.value)} placeholder="React, Node, PostgreSQL" />
          </Field>
          <Field label="Screenshot URLs" hint="Comma-separated links to images">
            <Input value={form.screenshots} onChange={(e) => set("screenshots", e.target.value)} placeholder="https://..." />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="GitHub URL">
              <Input value={form.githubUrl} onChange={(e) => set("githubUrl", e.target.value)} placeholder="https://github.com/..." />
            </Field>
            <Field label="Live demo URL">
              <Input value={form.liveUrl} onChange={(e) => set("liveUrl", e.target.value)} placeholder="https://..." />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={form.highlighted} onChange={(e) => set("highlighted", e.target.checked)} />
            Highlight this project
          </label>
          <div className="flex gap-2">
            <PrimaryButton disabled={saving}>{saving ? "Saving…" : "Save project"}</PrimaryButton>
            <SecondaryButton type="button" onClick={() => setShowForm(false)}>
              Cancel
            </SecondaryButton>
          </div>
        </form>
      ) : null}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {loading ? (
          <>
            <div className="h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
            <div className="h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
          </>
        ) : items.length === 0 ? (
          <Alert>No portfolio projects yet — add your first to strengthen your proposals.</Alert>
        ) : (
          items.map((item) => (
            <div
              key={item._id}
              className={
                "relative overflow-hidden rounded-2xl border bg-white p-4 shadow-sm dark:bg-slate-950 " +
                (item.highlighted ? "border-accent-300 dark:border-accent-700" : "border-slate-200 dark:border-slate-800")
              }
            >
              {item.highlighted ? (
                <span className="absolute right-3 top-3 rounded-full bg-accent-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                  Highlighted
                </span>
              ) : null}
              {item.screenshots?.[0] ? (
                <img
                  src={item.screenshots[0]}
                  alt=""
                  className="mb-3 h-32 w-full rounded-xl object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : null}
              <div className="text-base font-bold">{item.title}</div>
              {item.category ? <div className="text-xs text-slate-500 dark:text-slate-400">{item.category}</div> : null}
              <p className="mt-2 line-clamp-3 text-sm text-slate-700 dark:text-slate-300">{item.description}</p>
              {item.technologies?.length ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {item.technologies.map((t) => (
                    <span key={t} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                      {t}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => startEdit(item)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
                >
                  Edit
                </button>
                <button
                  onClick={() => remove(item._id)}
                  className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-300 dark:hover:bg-rose-950/30"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
