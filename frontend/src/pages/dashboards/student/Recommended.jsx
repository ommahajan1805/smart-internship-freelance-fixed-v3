import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "../../../ui/Alert";
import Modal from "../../../ui/Modal";
import Countdown from "../../../ui/Countdown";
import { Field, Input, PrimaryButton, Textarea } from "../../../ui/Form";
import { api } from "../../../utils/api";
import { useAuth } from "../../../state/auth";

function Card({ title, subtitle, meta, children, onPrimary, primaryLabel, onMessage }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-base font-bold">{title}</div>
          <div className="truncate text-sm text-slate-600 dark:text-slate-400">{subtitle}</div>
          {meta ? <div className="mt-2">{meta}</div> : null}
        </div>
        <button
          onClick={onPrimary}
          className="shrink-0 rounded-xl bg-accent-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-accent-500"
        >
          {primaryLabel}
        </button>
      </div>
      <div className="mt-3 text-sm text-slate-700 dark:text-slate-300">{children}</div>
      <div className="mt-3 flex justify-end">
        <button
          onClick={onMessage}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
        >
          Message company
        </button>
      </div>
    </div>
  );
}

export default function StudentRecommended() {
  const nav = useNavigate();
  const { isAuthed, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [internships, setInternships] = useState([]);
  const [projects, setProjects] = useState([]);

  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState("internship");
  const [active, setActive] = useState(null);
  const [message, setMessage] = useState("");
  const [portfolio, setPortfolio] = useState("");
  const [amount, setAmount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await api.getRecommendations();
        if (cancelled) return;
        setInternships(res.recommendedInternships || []);
        setProjects(res.recommendedProjects || []);
      } catch (e) {
        if (!cancelled) setError(e.message || "Failed to load recommendations.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  function openAction(nextKind, item) {
    setKind(nextKind);
    setActive(item);
    setMessage("");
    setPortfolio("");
    setAmount(0);
    setOpen(true);
  }

  async function messageCompany(item, kind) {
    try {
      if (!isAuthed) return nav("/login");
      if (kind === "internship" && user.role !== "student") {
        throw new Error("Login as a student to message companies about internships.");
      }
      if (kind === "project" && !["student", "freelancer"].includes(user.role)) {
        throw new Error("Login as a student or freelancer to message companies about projects.");
      }
      const res = await api.createChatThread({
        companyId: String(item.companyId),
        subject: item.title,
        internshipId: kind === "internship" ? String(item._id) : "",
        projectId: kind === "project" ? String(item._id) : "",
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
      if (kind === "internship") {
        await api.applyInternship(active._id, { message, portfolio });
        setToast("Applied successfully.");
      } else {
        await api.bidProject(active._id, { amount: Number(amount), message });
        setToast("Bid submitted.");
      }
      setOpen(false);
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
      <h2 className="text-xl font-bold">Recommended For You</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Smart suggestions based on your skills/interests and recent activity.
      </p>

      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}
      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      {loading ? (
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <div className="h-28 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
          <div className="h-28 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
        </div>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Internships</div>
            {internships.length === 0 ? (
              <Alert>No recommendations yet. Add skills to your profile to improve results.</Alert>
            ) : (
              internships.map((it) => (
                <Card
                  key={it._id}
                  title={it.title}
                  subtitle={`${it.companyName} • ${it.category || "General"}`}
                  meta={<Countdown deadlineAt={it.deadlineAt} />}
                  primaryLabel="Apply"
                  onPrimary={() => openAction("internship", it)}
                  onMessage={() => messageCompany(it, "internship")}
                >
                  <div className="line-clamp-2">{it.description}</div>
                  <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Match score: <span className="font-semibold">{it._recommendScore || 0}</span>
                  </div>
                </Card>
              ))
            )}
          </div>

          <div className="space-y-3">
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Freelance projects</div>
            {projects.length === 0 ? (
              <Alert>No project recommendations yet.</Alert>
            ) : (
              projects.map((p) => (
                <Card
                  key={p._id}
                  title={p.title}
                  subtitle={`${p.clientName}`}
                  primaryLabel="Bid"
                  onPrimary={() => openAction("project", p)}
                  onMessage={() => messageCompany(p, "project")}
                >
                  <div className="line-clamp-2">{p.description}</div>
                  <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Match score: <span className="font-semibold">{p._recommendScore || 0}</span>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      <Modal
        open={open}
        title={active ? active.title : "Action"}
        subtitle={kind === "internship" ? "Apply to internship" : "Bid on project"}
        onClose={() => setOpen(false)}
      >
        <form onSubmit={submit} className="space-y-3">
          {kind === "project" ? (
            <Field label="Bid amount (₹)">
              <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} min={0} required />
            </Field>
          ) : (
            <Field label="Portfolio (optional)">
              <Input value={portfolio} onChange={(e) => setPortfolio(e.target.value)} placeholder="https://..." />
            </Field>
          )}
          <Field label="Message">
            <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} required />
          </Field>
          <PrimaryButton disabled={submitting} className="w-full">
            {submitting ? "Submitting…" : kind === "internship" ? "Submit application" : "Submit bid"}
          </PrimaryButton>
        </form>
      </Modal>
    </div>
  );
}

