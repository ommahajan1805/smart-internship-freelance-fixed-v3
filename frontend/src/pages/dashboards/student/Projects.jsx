import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Alert from "../../../ui/Alert";
import { Field, Input, PrimaryButton, Textarea } from "../../../ui/Form";
import { api } from "../../../utils/api";
import { useAuth } from "../../../state/auth";

function MatchBadge({ percent }) {
  if (percent === null || percent === undefined) return null;
  const tone =
    percent >= 70
      ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
      : percent >= 40
      ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300"
      : "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400";
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-bold ${tone}`}>
      {percent}% match
    </span>
  );
}

function Row({ item, onBid, onMessage, saved, onToggleSave, basePath }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="truncate text-base font-bold">{item.title}</div>
            <MatchBadge percent={item.matchPercent} />
          </div>
          <div className="truncate text-sm text-slate-600 dark:text-slate-400">
            {item.clientName} • {item.timeline || "—"} • {item.budget || "—"}
          </div>
          {item.skills?.length ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {item.skills.slice(0, 6).map((s) => (
                <span
                  key={s}
                  className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-900 dark:text-slate-400"
                >
                  {s}
                </span>
              ))}
            </div>
          ) : null}
          <div className="mt-2 line-clamp-2 text-sm text-slate-700 dark:text-slate-300">
            {item.description}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onToggleSave(item)}
            title={saved ? "Remove from saved" : "Save"}
            className={
              "rounded-xl border px-3 py-2 text-sm font-semibold transition " +
              (saved
                ? "border-accent-200 bg-accent-50 text-accent-700 dark:border-accent-900/50 dark:bg-accent-950/40 dark:text-accent-300"
                : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900")
            }
          >
            {saved ? "★ Saved" : "☆ Save"}
          </button>
          <button
            onClick={() => onMessage(item)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            Message
          </button>
          <button
            onClick={() => onBid(item)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            Quick bid
          </button>
          {basePath ? (
            <Link
              to={`${basePath}/proposals/new/${item._id}`}
              className="rounded-xl bg-accent-600 px-3 py-2 text-sm font-semibold text-white shadow-sm shadow-accent-600/20 hover:bg-accent-500"
            >
              Write proposal
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Modal({ open, title, children, onClose }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute inset-x-0 top-10 mx-auto w-[92%] max-w-xl rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-start justify-between gap-3">
          <h3 className="truncate text-lg font-bold">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-xl px-2 py-1 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            Close
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export default function StudentProjects() {
  const nav = useNavigate();
  const { isAuthed, user } = useAuth();
  const [q, setQ] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [savedIds, setSavedIds] = useState(new Set());

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(null);
  const [amount, setAmount] = useState(0);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await api.listProjects({ q: q || undefined });
      setItems(res.items || []);
    } catch (e) {
      setError(e.message || "Failed to load.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    if (isAuthed) {
      api
        .listBookmarks()
        .then((res) => {
          const ids = (res.items || []).filter((b) => b.kind === "project").map((b) => String(b.itemId));
          setSavedIds(new Set(ids));
        })
        .catch(() => {});
    }
  }, []);

  async function onToggleSave(item) {
    if (!isAuthed) return nav("/login");
    const id = String(item._id);
    const isSaved = savedIds.has(id);
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (isSaved) next.delete(id);
      else next.add(id);
      return next;
    });
    try {
      if (isSaved) await api.removeBookmark({ kind: "project", itemId: id });
      else await api.addBookmark({ kind: "project", itemId: id });
    } catch (e) {
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (isSaved) next.add(id);
        else next.delete(id);
        return next;
      });
      setToast(e.message || "Failed to update saved items.");
      setTimeout(() => setToast(""), 4000);
    }
  }

  function onBid(item) {
    setActive(item);
    setAmount(0);
    setMessage("");
    setOpen(true);
  }

  async function onMessage(item) {
    try {
      if (!isAuthed) return nav("/login");
      if (!["student", "freelancer"].includes(user.role)) {
        return setToast("Login as a student or freelancer to message companies.");
      }
      const res = await api.createChatThread({
        companyId: String(item.companyId),
        subject: item.title,
        projectId: String(item._id),
      });
      const chatPath = user.role === "freelancer" ? "/freelancer/chat" : "/student/chat";
      nav(`${chatPath}?threadId=${res.thread._id}`);
    } catch (e) {
      setToast(e.message || "Failed to start chat.");
      setTimeout(() => setToast(""), 4500);
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (!active) return;
    setSubmitting(true);
    try {
      await api.bidProject(active._id, { amount: Number(amount), message });
      setOpen(false);
      setToast("Bid submitted.");
      setTimeout(() => setToast(""), 3500);
    } catch (e2) {
      setToast(e2.message || "Failed.");
      setTimeout(() => setToast(""), 4500);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-xl font-bold">Freelance projects</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Search and place bids on projects.
          </p>
        </div>
        <div className="grid w-full gap-3 md:max-w-2xl md:grid-cols-[1fr_180px]">
          <Field label="Search">
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Dashboard, API…" />
          </Field>
          <div className="flex items-end">
            <PrimaryButton onClick={load} className="w-full">
              Search
            </PrimaryButton>
          </div>
        </div>
      </div>

      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}
      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      <div className="mt-5 space-y-3">
        {loading ? (
          <>
            <div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
            <div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
          </>
        ) : items.length === 0 ? (
          <Alert>No projects found.</Alert>
        ) : (
          items.map((it) => (
            <Row
              key={it._id}
              item={it}
              onBid={onBid}
              onMessage={onMessage}
              saved={savedIds.has(String(it._id))}
              onToggleSave={onToggleSave}
              basePath={user?.role === "freelancer" ? "/freelancer" : user?.role === "student" ? "/student" : null}
            />
          ))
        )}
      </div>

      <Modal open={open} title={active ? `Bid: ${active.title}` : "Bid"} onClose={() => setOpen(false)}>
        <form onSubmit={submit} className="space-y-3">
          <Field label="Bid amount (₹)">
            <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} min={0} required />
          </Field>
          <Field label="Message">
            <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} required />
          </Field>
          <PrimaryButton disabled={submitting} className="w-full">
            {submitting ? "Submitting…" : "Submit bid"}
          </PrimaryButton>
        </form>
      </Modal>
    </div>
  );
}

