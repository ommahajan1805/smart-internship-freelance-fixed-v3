import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Alert from "../../../ui/Alert";
import { Field, Input, PrimaryButton, SecondaryButton, Textarea } from "../../../ui/Form";
import { api } from "../../../utils/api";
import { useAuth } from "../../../state/auth";

function MatchPanel({ match }) {
  if (!match) return null;
  const tone =
    match.matchPercent >= 70 ? "text-emerald-500" : match.matchPercent >= 40 ? "text-amber-500" : "text-rose-500";
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center gap-3">
        <div className={`text-2xl font-extrabold ${tone}`}>{match.matchPercent ?? "—"}%</div>
        <div className="text-sm font-semibold text-slate-600 dark:text-slate-400">Match</div>
      </div>
      {match.matched?.length ? (
        <div className="mt-3">
          <div className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Strong matches</div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {match.matched.map((s) => (
              <span key={s} className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                ✓ {s}
              </span>
            ))}
          </div>
        </div>
      ) : null}
      {match.missing?.length ? (
        <div className="mt-3">
          <div className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Missing</div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {match.missing.map((s) => (
              <span key={s} className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                • {s}
              </span>
            ))}
          </div>
        </div>
      ) : null}
      {match.recommendedAction ? (
        <div className="mt-3 rounded-xl border border-accent-200 bg-accent-50 p-3 text-xs text-accent-800 dark:border-accent-900/50 dark:bg-accent-950/40 dark:text-accent-300">
          <span className="font-bold">Recommended: </span>
          {match.recommendedAction}
        </div>
      ) : null}
    </div>
  );
}

export default function ProposalEditor() {
  const { projectId, bidId } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const base = user?.role === "freelancer" ? "/freelancer" : "/student";

  const isEdit = Boolean(bidId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [project, setProject] = useState(null);
  const [match, setMatch] = useState(null);
  const [portfolioItems, setPortfolioItems] = useState([]);
  const [selectedPortfolio, setSelectedPortfolio] = useState([]);

  const [amount, setAmount] = useState("");
  const [timeline, setTimeline] = useState("");
  const [message, setMessage] = useState("");
  const [existingBid, setExistingBid] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const portfolioRes = await api.listPortfolio();
        if (cancelled) return;
        setPortfolioItems(portfolioRes.items || []);

        if (isEdit) {
          const res = await api.listMyProposals();
          const bid = (res.items || []).find((b) => b._id === bidId);
          if (!bid) throw new Error("Proposal not found.");
          setExistingBid(bid);
          setProject(bid.project);
          setAmount(String(bid.amount));
          setTimeline(bid.timeline || "");
          setMessage(bid.message || "");
          setSelectedPortfolio((bid.portfolioProjectIds || []).map(String));
          if (bid.project?._id) {
            const m = await api.getProjectMatch(bid.project._id);
            if (!cancelled) setMatch(m);
          }
        } else {
          const projects = await api.listProjects({});
          const p = (projects.items || []).find((x) => x._id === projectId);
          if (!p) throw new Error("Project not found.");
          if (!cancelled) setProject(p);
          const m = await api.getProjectMatch(projectId);
          if (!cancelled) setMatch(m);
        }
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
  }, [projectId, bidId, isEdit]);

  function togglePortfolio(id) {
    setSelectedPortfolio((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id].slice(-4)));
  }

  async function generateDraft() {
    setGenerating(true);
    setError("");
    try {
      const res = await api.draftProposal({
        projectId: project._id,
        portfolioProjectIds: selectedPortfolio,
      });
      setMessage(res.draft);
      setToast("Draft generated — review and edit before sending.");
      setTimeout(() => setToast(""), 4000);
    } catch (e) {
      setError(e.message || "Failed to generate draft.");
    } finally {
      setGenerating(false);
    }
  }

  async function improveDraft() {
    if (!message.trim()) return;
    setGenerating(true);
    setError("");
    try {
      const res = await api.improveProposal({ text: message, projectId: project._id });
      setMessage(res.improved);
    } catch (e) {
      setError(e.message || "Failed to improve draft.");
    } finally {
      setGenerating(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (isEdit) {
        await api.updateProposal(bidId, {
          message,
          amount: Number(amount),
          timeline,
        });
        setToast("Proposal updated.");
      } else {
        await api.bidProject(project._id, {
          amount: Number(amount),
          message,
          timeline,
          portfolioProjectIds: selectedPortfolio,
        });
        setToast("Proposal submitted.");
      }
      setTimeout(() => nav(`${base}/proposals`), 900);
    } catch (e2) {
      setError(e2.message || "Failed to submit proposal.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-8 w-64 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-900" />
        <div className="h-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
      </div>
    );
  }

  if (error && !project) return <Alert tone="error">{error}</Alert>;
  if (!project) return null;

  const locked = existingBid && !["submitted", "applied", "viewed", "shortlisted", "interview"].includes(existingBid.status);

  return (
    <div>
      <h2 className="text-xl font-bold">{isEdit ? "Edit proposal" : "Write a proposal"}</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        {project.title} — {project.clientName}
      </p>

      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}
      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}
      {locked ? (
        <div className="mt-4">
          <Alert tone="error">This proposal has already been decided and can no longer be edited.</Alert>
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_320px]">
        <form onSubmit={submit} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Bid amount (₹)">
              <Input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} required disabled={locked} />
            </Field>
            <Field label="Proposed timeline">
              <Input value={timeline} onChange={(e) => setTimeline(e.target.value)} placeholder="e.g. 3 weeks" disabled={locked} />
            </Field>
          </div>

          {!isEdit && portfolioItems.length > 0 ? (
            <Field label="Relevant portfolio projects to reference" hint="Pick up to 4">
              <div className="flex flex-wrap gap-2">
                {portfolioItems.map((p) => (
                  <button
                    type="button"
                    key={p._id}
                    onClick={() => togglePortfolio(p._id)}
                    className={
                      "rounded-full border px-3 py-1.5 text-xs font-semibold transition " +
                      (selectedPortfolio.includes(p._id)
                        ? "border-accent-300 bg-accent-50 text-accent-700 dark:border-accent-800 dark:bg-accent-950/40 dark:text-accent-300"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900")
                    }
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            </Field>
          ) : null}

          <Field label="Proposal message">
            <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={10} required disabled={locked} />
          </Field>

          {!locked ? (
            <div className="flex flex-wrap gap-2">
              {!isEdit ? (
                <SecondaryButton type="button" onClick={generateDraft} disabled={generating}>
                  {generating ? "Generating…" : "✨ Generate with AI"}
                </SecondaryButton>
              ) : null}
              <SecondaryButton type="button" onClick={improveDraft} disabled={generating || !message.trim()}>
                {generating ? "Working…" : "Improve with AI"}
              </SecondaryButton>
            </div>
          ) : null}

          {!locked ? (
            <PrimaryButton disabled={saving} className="w-full">
              {saving ? "Saving…" : isEdit ? "Save changes" : "Submit proposal"}
            </PrimaryButton>
          ) : null}
        </form>

        <div className="space-y-4">
          <MatchPanel match={match} />
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Project</div>
            <p className="mt-2 line-clamp-6">{project.description}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
