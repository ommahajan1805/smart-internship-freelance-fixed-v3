import { useEffect, useState } from "react";
import Alert from "../../../ui/Alert";
import { PrimaryButton } from "../../../ui/Form";
import { api } from "../../../utils/api";

export default function StudentNotifications() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [toast, setToast] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await api.listNotifications();
      setItems(res.items || []);
    } catch (e) {
      setError(e.message || "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function readAll() {
    setToast("");
    try {
      await api.readAllNotifications();
      setToast("Marked all as read.");
      await load();
      setTimeout(() => setToast(""), 3000);
    } catch (e) {
      setToast(e.message || "Failed.");
      setTimeout(() => setToast(""), 4500);
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-xl font-bold">Notification Center</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Alerts for messages, interviews, listing updates, and status changes.
          </p>
        </div>
        <PrimaryButton onClick={readAll}>Read all</PrimaryButton>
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
          <Alert>No notifications yet.</Alert>
        ) : (
          items.map((n) => (
            <div key={n._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate font-bold">{n.title}</div>
                  {n.body ? (
                    <div className="mt-1 text-sm text-slate-700 dark:text-slate-300">{n.body}</div>
                  ) : null}
                  <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {n.type} • {n.readAt ? "Read" : "Unread"}
                  </div>
                </div>
                {!n.readAt ? (
                  <span className="h-2 w-2 shrink-0 rounded-full bg-accent-500" title="Unread" />
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

