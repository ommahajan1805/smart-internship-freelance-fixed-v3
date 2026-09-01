import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "../../../ui/Alert";
import Modal from "../../../ui/Modal";
import { Field, Input, PrimaryButton } from "../../../ui/Form";
import { api } from "../../../utils/api";

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function Resumes() {
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [items, setItems] = useState([]);
  const [exportingId, setExportingId] = useState("");

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [templateId, setTemplateId] = useState("modern");
  const [fromProfile, setFromProfile] = useState(true);
  const [creating, setCreating] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await api.listResumes();
      setItems(res.items || []);
    } catch (e) {
      setError(e.message || "Failed to load resumes.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function create(e) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await api.createResume({ title: title || "Untitled resume", templateId, fromProfile });
      setOpen(false);
      setTitle("");
      nav(`edit/${res.resume._id}`);
    } catch (e2) {
      setToast(e2.message || "Failed to create resume.");
      setTimeout(() => setToast(""), 4500);
    } finally {
      setCreating(false);
    }
  }

  async function duplicate(id) {
    try {
      await api.duplicateResume(id);
      await load();
      setToast("Duplicated.");
      setTimeout(() => setToast(""), 3000);
    } catch (e) {
      setToast(e.message || "Failed to duplicate.");
      setTimeout(() => setToast(""), 4500);
    }
  }

  async function remove(id) {
    try {
      await api.deleteResume(id);
      await load();
    } catch (e) {
      setToast(e.message || "Failed to delete.");
      setTimeout(() => setToast(""), 4500);
    }
  }

  async function exportPdf(item) {
    setExportingId(item._id);
    try {
      const blob = await api.exportResumePdf(item._id);
      downloadBlob(blob, `${item.title || "resume"}.pdf`);
    } catch (e) {
      setToast(e.message || "Failed to export PDF.");
      setTimeout(() => setToast(""), 4500);
    } finally {
      setExportingId("");
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-xl font-bold">Resumes</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Build resumes from your profile, keep multiple tailored versions, and export as PDF.
          </p>
        </div>
        <PrimaryButton onClick={() => setOpen(true)}>+ New resume</PrimaryButton>
      </div>

      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}
      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      <div className="mt-5 space-y-3">
        {loading ? (
          <>
            <div className="h-20 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
            <div className="h-20 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
          </>
        ) : items.length === 0 ? (
          <Alert>No resumes yet. Create one from your Smart Profile to get started.</Alert>
        ) : (
          items.map((r) => (
            <div key={r._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <div className="truncate text-base font-bold">{r.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {r.templateId} template{r.tailoredForJobTitle ? ` • Tailored for ${r.tailoredForJobTitle}` : ""} • Updated{" "}
                    {new Date(r.updatedAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => nav(`edit/${r._id}`)}
                    className="rounded-xl bg-accent-600 px-3 py-2 text-sm font-semibold text-white shadow-sm shadow-accent-600/20 hover:bg-accent-500"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => exportPdf(r)}
                    disabled={exportingId === r._id}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
                  >
                    {exportingId === r._id ? "Exporting…" : "Export PDF"}
                  </button>
                  <button
                    onClick={() => duplicate(r._id)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
                  >
                    Duplicate
                  </button>
                  <button
                    onClick={() => remove(r._id)}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal open={open} title="New resume" onClose={() => setOpen(false)}>
        <form onSubmit={create} className="space-y-3">
          <Field label="Title">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Software Engineer Resume" required />
          </Field>
          <Field label="Template">
            <select
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
            >
              <option value="modern">Modern</option>
              <option value="classic">Classic</option>
              <option value="minimal">Minimal</option>
            </select>
          </Field>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={fromProfile} onChange={(e) => setFromProfile(e.target.checked)} />
            Prefill from my Smart Profile
          </label>
          <PrimaryButton disabled={creating} className="w-full">
            {creating ? "Creating…" : "Create resume"}
          </PrimaryButton>
        </form>
      </Modal>
    </div>
  );
}
