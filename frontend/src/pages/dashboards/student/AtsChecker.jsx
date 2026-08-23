import { useEffect, useRef, useState } from "react";
import Alert from "../../../ui/Alert";
import Modal from "../../../ui/Modal";
import { Field, Input, PrimaryButton, Textarea } from "../../../ui/Form";
import { api } from "../../../utils/api";

function ScoreRing({ score, size = "h-20 w-20 text-xl" }) {
  const color = score >= 70 ? "text-emerald-500" : score >= 40 ? "text-amber-500" : "text-rose-500";
  return (
    <div className={`grid shrink-0 place-items-center rounded-full border-4 border-current font-bold ${size} ${color}`}>
      {score}
    </div>
  );
}

function ScoreBar({ score }) {
  const color = score >= 70 ? "bg-emerald-500" : score >= 40 ? "bg-amber-500" : "bg-rose-500";
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-900">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(4, score)}%` }} />
    </div>
  );
}

function Chip({ tone, children }) {
  const styles =
    tone === "good"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
      : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300";
  return <span className={`inline-block rounded-full border px-2.5 py-1 text-xs font-semibold ${styles}`}>{children}</span>;
}

const SECTION_LABELS = {
  contact: "Contact info",
  summary: "Summary",
  experience: "Experience",
  education: "Education",
  skills: "Skills",
  projects: "Projects",
  certifications: "Certifications",
};

const CATEGORY_ORDER = ["keywordAlignment", "skillsAlignment", "experienceRelevance", "resumeStructure", "achievementQuality", "atsReadability"];

function CategoryBreakdown({ categories }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {CATEGORY_ORDER.map((key) => {
        const c = categories[key];
        if (!c) return null;
        return (
          <div key={key} className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">{c.label}</div>
              <div className="text-sm font-bold">{c.score}</div>
            </div>
            <div className="mt-2"><ScoreBar score={c.score} /></div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{c.explanation}</p>
          </div>
        );
      })}
    </div>
  );
}

function FixTheseFirst({ items }) {
  if (!items.length) return <Alert tone="success">No critical or high-priority issues found.</Alert>;
  return (
    <div className="space-y-2">
      {items.map((s, i) => (
        <div key={i} className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-3 dark:border-rose-900/50 dark:bg-rose-950/30">
          <div className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-rose-600 text-xs font-bold text-white">{i + 1}</div>
          <div className="text-sm text-rose-900 dark:text-rose-200">{s.message}</div>
        </div>
      ))}
    </div>
  );
}

function Strengths({ report }) {
  const strongCategories = CATEGORY_ORDER.filter((k) => report.categories[k]?.score >= 80);
  const items = [
    ...report.skillsMatch.matched.map((s) => `Has the "${s}" skill this job asks for`),
    ...strongCategories.map((k) => `Strong ${report.categories[k].label.toLowerCase()}`),
  ];
  if (!items.length) return null;
  return (
    <div>
      <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Strengths</div>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.slice(0, 10).map((s, i) => <Chip key={i} tone="good">{s}</Chip>)}
      </div>
    </div>
  );
}

function SendToResumeBuilderModal({ open, onClose, report, onApplied }) {
  const [resumes, setResumes] = useState([]);
  const [resumeId, setResumeId] = useState("");
  const [selected, setSelected] = useState(() => new Set(report?.skillsMatch?.missing || []));
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    api.listResumes().then((res) => {
      setResumes(res.items || []);
      if (res.items?.length) setResumeId(res.items[0]._id);
    }).catch(() => {});
    setSelected(new Set(report?.skillsMatch?.missing || []));
    setError("");
  }, [open, report]);

  function toggle(skill) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(skill)) next.delete(skill);
      else next.add(skill);
      return next;
    });
  }

  async function apply() {
    if (!resumeId) return;
    setApplying(true);
    setError("");
    try {
      await api.applyAtsSuggestions(report._id, { resumeId, addSkills: Array.from(selected) });
      onApplied();
    } catch (e) {
      setError(e.message || "Failed to apply to resume.");
    } finally {
      setApplying(false);
    }
  }

  const missing = report?.skillsMatch?.missing || [];

  return (
    <Modal open={open} title="Send improvements to Resume Builder" subtitle="Only add skills that genuinely apply to you" onClose={onClose}>
      {error ? <div className="mb-3"><Alert tone="error">{error}</Alert></div> : null}
      {resumes.length === 0 ? (
        <Alert>Build a resume first in the Resume Builder, then come back here.</Alert>
      ) : (
        <div className="space-y-4">
          <Field label="Resume">
            <select
              value={resumeId}
              onChange={(e) => setResumeId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
            >
              {resumes.map((r) => <option key={r._id} value={r._id}>{r.title}</option>)}
            </select>
          </Field>
          {missing.length === 0 ? (
            <Alert>No missing skills were detected to add.</Alert>
          ) : (
            <div>
              <div className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Missing skills the job asks for — check only the ones you actually have:
              </div>
              <div className="space-y-1.5">
                {missing.map((skill) => (
                  <label key={skill} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={selected.has(skill)} onChange={() => toggle(skill)} />
                    {skill}
                  </label>
                ))}
              </div>
            </div>
          )}
          <PrimaryButton onClick={apply} disabled={applying} className="w-full">
            {applying ? "Applying…" : "Add selected skills to resume"}
          </PrimaryButton>
        </div>
      )}
    </Modal>
  );
}

function Report({ report, onSendToBuilder }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <ScoreRing score={report.atsScore} />
          <div>
            <div className="font-bold">ATS compatibility score</div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              An automated estimate based on keyword/skill overlap, section structure, and formatting signals — not a
              prediction of how any specific company's ATS or hiring team will actually evaluate this resume.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSendToBuilder}
          className="shrink-0 rounded-xl bg-accent-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-accent-500"
        >
          Send to Resume Builder
        </button>
      </div>

      <div>
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Fix these first</div>
        <div className="mt-2"><FixTheseFirst items={report.fixTheseFirst} /></div>
      </div>

      <Strengths report={report} />

      <div>
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Score breakdown</div>
        <div className="mt-2"><CategoryBreakdown categories={report.categories} /></div>
      </div>

      <div>
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Sections detected</div>
        <div className="mt-2 flex flex-wrap gap-2">
          {Object.entries(SECTION_LABELS).map(([key, label]) => (
            <Chip key={key} tone={report.sectionsDetected.includes(key) ? "good" : "warn"}>
              {report.sectionsDetected.includes(key) ? "✓" : "✕"} {label}
            </Chip>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">
            Skills match — {report.skillsMatch.matchPercent}%
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {report.skillsMatch.matched.map((s) => <Chip key={s} tone="good">{s}</Chip>)}
            {report.skillsMatch.missing.map((s) => <Chip key={s} tone="warn">{s}</Chip>)}
            {report.skillsMatch.matched.length === 0 && report.skillsMatch.missing.length === 0 ? (
              <span className="text-xs text-slate-500">No specific skills detected in the job description.</span>
            ) : null}
          </div>
        </div>
        <div>
          <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">
            Keyword match — {report.keywordMatch.matchPercent}%
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {report.keywordMatch.matched.map((s) => <Chip key={s} tone="good">{s}</Chip>)}
            {report.keywordMatch.missing.slice(0, 12).map((s) => <Chip key={s} tone="warn">{s}</Chip>)}
          </div>
        </div>
      </div>

      <div>
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Experience &amp; title alignment</div>
        <div className="mt-2 space-y-2">
          <Alert>{report.experienceMatch.note}</Alert>
          {report.titleAlignment?.note ? <Alert>{report.titleAlignment.note}</Alert> : null}
        </div>
      </div>

      <div>
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">All suggestions</div>
        <div className="mt-2 space-y-2">
          {report.suggestions.map((s, i) =>
            s.before && s.after ? (
              <div key={i} className="rounded-2xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                <div className="mb-2 text-slate-700 dark:text-slate-300">{s.message}</div>
                <div className="grid gap-2 md:grid-cols-2">
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-2 dark:border-rose-900/50 dark:bg-rose-950/40">
                    <div className="text-xs font-bold text-rose-700 dark:text-rose-300">Before</div>
                    <div className="text-rose-900 dark:text-rose-200">{s.before}</div>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2 dark:border-emerald-900/50 dark:bg-emerald-950/40">
                    <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">After</div>
                    <div className="text-emerald-900 dark:text-emerald-200">{s.after}</div>
                  </div>
                </div>
              </div>
            ) : s.before ? (
              <div key={i} className="rounded-2xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                <div className="text-slate-700 dark:text-slate-300">{s.message}</div>
                <div className="mt-2 rounded-xl border border-rose-200 bg-rose-50 p-2 dark:border-rose-900/50 dark:bg-rose-950/40">
                  <div className="text-xs font-bold text-rose-700 dark:text-rose-300">Your bullet</div>
                  <div className="text-rose-900 dark:text-rose-200">{s.before}</div>
                </div>
              </div>
            ) : (
              <Alert key={i}>{s.message}</Alert>
            )
          )}
        </div>
      </div>
    </div>
  );
}

export default function AtsChecker() {
  const fileRef = useRef(null);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [fileName, setFileName] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState(null);
  const [sendOpen, setSendOpen] = useState(false);
  const [toast, setToast] = useState("");

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  async function loadHistory() {
    setHistoryLoading(true);
    try {
      const res = await api.listAtsReports();
      setHistory(res.items || []);
    } catch {
      // non-fatal — history is a convenience, not required to use the checker
    } finally {
      setHistoryLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function submit(e) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError("Attach a PDF or DOCX resume.");
      return;
    }
    setAnalyzing(true);
    setError("");
    try {
      const res = await api.analyzeResume({ file, jobDescription, jobTitle });
      setReport(res.report);
      await loadHistory();
    } catch (e2) {
      setError(e2.message || "Failed to analyze resume.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function viewPast(id) {
    setError("");
    try {
      const res = await api.getAtsReport(id);
      setReport(res.report);
    } catch (e) {
      setError(e.message || "Failed to load report.");
    }
  }

  async function removePast(id) {
    try {
      await api.deleteAtsReport(id);
      await loadHistory();
      if (report?._id === id) setReport(null);
    } catch (e) {
      setError(e.message || "Failed to delete report.");
    }
  }

  return (
    <div>
      <h2 className="text-xl font-bold">ATS Resume Checker</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Upload a resume and a job description to see an estimated ATS compatibility score, a breakdown of what's
        driving it, and a prioritized list of what to fix first.
      </p>

      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}
      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-[380px_1fr]">
        <form onSubmit={submit} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
          <Field label="Resume file" hint="PDF or DOCX, up to 5MB">
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => setFileName(e.target.files?.[0]?.name || "")}
              className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-xl file:border-0 file:bg-accent-600 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white dark:text-slate-300"
              required
            />
            {fileName ? <div className="mt-1 text-xs text-slate-500">{fileName}</div> : null}
          </Field>
          <Field label="Job title" hint="Optional, improves title-alignment scoring">
            <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Backend Engineer" />
          </Field>
          <Field label="Job description">
            <Textarea value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} rows={10} required minLength={20} />
          </Field>
          <PrimaryButton disabled={analyzing} className="w-full">
            {analyzing ? "Analyzing…" : "Analyze resume"}
          </PrimaryButton>

          <div className="pt-2">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Past checks</div>
            <div className="mt-2 space-y-2">
              {historyLoading ? (
                <div className="h-10 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-900" />
              ) : history.length === 0 ? (
                <div className="text-xs text-slate-500">No checks yet.</div>
              ) : (
                history.map((h) => (
                  <div key={h._id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-800">
                    <button type="button" onClick={() => viewPast(h._id)} className="min-w-0 truncate text-left font-semibold hover:underline">
                      {h.jobTitle || h.originalFileName || "Report"} — {h.atsScore}
                    </button>
                    <button type="button" onClick={() => removePast(h._id)} className="shrink-0 text-rose-600 hover:underline dark:text-rose-400">
                      Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </form>

        <div>
          {report ? (
            <Report report={report} onSendToBuilder={() => setSendOpen(true)} />
          ) : (
            <Alert>Upload a resume and paste a job description to get your ATS report.</Alert>
          )}
        </div>
      </div>

      <SendToResumeBuilderModal
        open={sendOpen}
        onClose={() => setSendOpen(false)}
        report={report}
        onApplied={() => {
          setSendOpen(false);
          setToast("Selected skills were added to your resume.");
          setTimeout(() => setToast(""), 4000);
        }}
      />
    </div>
  );
}
