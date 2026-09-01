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
      <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${Math.max(4, score)}%` }} />
    </div>
  );
}

function Chip({ tone, children, title }) {
  const styles = {
    good: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300",
    warn: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300",
    bad: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300",
    neutral: "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300",
  };
  return (
    <span title={title} className={`inline-block rounded-full border px-2.5 py-1 text-xs font-semibold ${styles[tone] || styles.neutral}`}>
      {children}
    </span>
  );
}

const CATEGORY_LABELS = {
  skillMatch: "Skill Match",
  experienceMatch: "Experience Match",
  responsibilityMatch: "Responsibility Match",
  formatting: "ATS Formatting",
  structure: "Resume Structure",
  keywordEvidence: "Keyword Evidence",
  writingQuality: "Writing Quality",
};

const CATEGORY_ORDER = ["skillMatch", "experienceMatch", "responsibilityMatch", "formatting", "structure", "keywordEvidence", "writingQuality"];

function CategoryBreakdown({ categoryScores, weights }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {CATEGORY_ORDER.map((key) => {
        const score = categoryScores?.[key];
        if (score == null) return null;
        return (
          <div key={key} className="rounded-2xl border border-slate-200 p-3 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">
                {CATEGORY_LABELS[key]} <span className="font-normal text-slate-400">({weights?.[key] ?? 0}pt weight)</span>
              </div>
              <div className="text-sm font-bold">{score}</div>
            </div>
            <div className="mt-2"><ScoreBar score={score} /></div>
          </div>
        );
      })}
    </div>
  );
}

const STATUS_TONE = {
  demonstrated: "good",
  contextuallyImplied: "good",
  mentioned: "neutral",
  weak: "warn",
  missing: "bad",
};

const STATUS_LABEL = {
  demonstrated: "Demonstrated",
  contextuallyImplied: "Contextually implied",
  mentioned: "Mentioned",
  weak: "Weak familiarity",
  missing: "Missing",
};

function SkillEvidenceList({ title, matches, matchedCount, totalCount }) {
  if (!totalCount) {
    return (
      <div>
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">{title} — 0/0</div>
        <div className="mt-1 text-xs text-slate-500">No specific skills of this kind were detected in the job description.</div>
      </div>
    );
  }
  return (
    <div>
      <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">
        {title} — {matchedCount}/{totalCount} matched
      </div>
      <div className="mt-2 space-y-1.5">
        {matches.map((m) => (
          <div key={m.skillId} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-800">
            <span className="font-semibold">{m.label}</span>
            <Chip tone={STATUS_TONE[m.status]}>{STATUS_LABEL[m.status]}</Chip>
            {m.possibleStuffing ? <Chip tone="warn">Possible keyword stuffing</Chip> : null}
            {m.evidence ? <span className="min-w-0 flex-1 truncate text-slate-500 dark:text-slate-400" title={m.evidence}>"{m.evidence}"</span> : null}
          </div>
        ))}
      </div>
    </div>
  );
}

const RESP_TONE = { MATCHED: "good", PARTIALLY_MATCHED: "warn", NOT_FOUND: "bad" };
const RESP_LABEL = { MATCHED: "Matched", PARTIALLY_MATCHED: "Partially matched", NOT_FOUND: "Not found" };

function ResponsibilityMatch({ responsibilityMatch }) {
  if (!responsibilityMatch?.results?.length) {
    return <div className="text-xs text-slate-500">No specific responsibilities were detected in the job description to compare against.</div>;
  }
  return (
    <div className="space-y-1.5">
      {responsibilityMatch.results.map((r, i) => (
        <div key={i} className="rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-800">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1 text-slate-700 dark:text-slate-300">{r.line}</div>
            <Chip tone={RESP_TONE[r.status]}>{RESP_LABEL[r.status]}</Chip>
          </div>
          {r.overlappingTerms?.length ? (
            <div className="mt-1 text-slate-500">Evidence terms: {r.overlappingTerms.join(", ")}</div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

const FORMAT_RATING_TONE = { Excellent: "good", Good: "good", "Potential Risk": "warn", "High Risk": "bad" };

function FormatAnalysis({ formatAnalysis }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Chip tone={FORMAT_RATING_TONE[formatAnalysis.rating]}>{formatAnalysis.rating}</Chip>
        <span className="text-xs text-slate-500">Parsing-reliability score: {formatAnalysis.score}/100</span>
      </div>
      {formatAnalysis.issues.length ? (
        <div className="space-y-1.5">
          {formatAnalysis.issues.map((issue, i) => (
            <Alert key={i} tone={issue.severity === "critical" || issue.severity === "high" ? "error" : "warning"}>
              {issue.message}
            </Alert>
          ))}
        </div>
      ) : (
        <Alert tone="success">No formatting risks detected from the extracted text.</Alert>
      )}
      <details className="text-xs text-slate-500">
        <summary className="cursor-pointer font-semibold">What this can't check</summary>
        <ul className="mt-1 list-disc space-y-0.5 pl-4">
          {formatAnalysis.unableToAssess.map((u, i) => <li key={i}>{u}</li>)}
        </ul>
      </details>
    </div>
  );
}

const REDFLAG_TONE = { critical: "error", high: "error", medium: "warning", low: "warning" };

function RedFlags({ redFlags }) {
  if (!redFlags?.length) return <Alert tone="success">No red flags detected.</Alert>;
  return (
    <div className="space-y-1.5">
      {redFlags.map((f, i) => (
        <Alert key={i} tone={REDFLAG_TONE[f.severity] || "warning"}>{f.message}</Alert>
      ))}
    </div>
  );
}

function Recommendations({ items }) {
  if (!items.length) return <Alert tone="success">No high-impact recommendations right now.</Alert>;
  return (
    <div className="space-y-2">
      {items.map((r, i) => (
        <div key={r.id || i} className="flex items-start gap-3 rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
          <div className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent-600 text-xs font-bold text-white">{i + 1}</div>
          <div className="min-w-0 flex-1 text-sm text-slate-700 dark:text-slate-300">{r.message}</div>
          <Chip tone="neutral">+{r.estimatedImpact} pts (est.)</Chip>
        </div>
      ))}
    </div>
  );
}

function PotentialImprovement({ potentialImprovement }) {
  if (!potentialImprovement || !potentialImprovement.deltas?.length) return null;
  return (
    <div className="rounded-2xl border border-accent-200 bg-accent-50 p-4 dark:border-accent-900/50 dark:bg-accent-950/20">
      <div className="flex items-center gap-3">
        <div className="text-2xl font-extrabold">{potentialImprovement.currentScore}</div>
        <div className="text-slate-400">→</div>
        <div className="text-2xl font-extrabold text-accent-600 dark:text-accent-400">{potentialImprovement.potentialScore}</div>
        <div className="text-xs text-slate-500">estimated potential score</div>
      </div>
      <div className="mt-2 space-y-1 text-xs">
        {potentialImprovement.deltas.map((d, i) => (
          <div key={i} className="flex items-start gap-2">
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">+{d.impact}</span>
            <span className="text-slate-600 dark:text-slate-400">{d.message}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">{potentialImprovement.disclaimer}</p>
    </div>
  );
}

function ContactInfo({ contact }) {
  const fields = [
    ["Name", contact.name],
    ["Email", contact.email],
    ["Phone", contact.phone],
    ["Location", contact.location],
    ["LinkedIn", contact.linkedin],
    ["GitHub", contact.github],
    ["Portfolio", contact.portfolio],
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {fields.map(([label, value]) => (
        <Chip key={label} tone={value ? "good" : "neutral"}>
          {value ? "✓" : "—"} {label}
        </Chip>
      ))}
    </div>
  );
}

function SendToResumeBuilderModal({ open, onClose, report, onApplied }) {
  const missingSkillLabels = report
    ? [...(report.requiredSkills?.matches || []), ...(report.preferredSkills?.matches || [])]
        .filter((m) => m.status === "missing")
        .map((m) => m.label)
    : [];

  const [resumes, setResumes] = useState([]);
  const [resumeId, setResumeId] = useState("");
  const [selected, setSelected] = useState(() => new Set(missingSkillLabels));
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    api.listResumes().then((res) => {
      setResumes(res.items || []);
      if (res.items?.length) setResumeId(res.items[0]._id);
    }).catch(() => {});
    setSelected(new Set(missingSkillLabels));
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
          {missingSkillLabels.length === 0 ? (
            <Alert>No missing skills were detected to add.</Alert>
          ) : (
            <div>
              <div className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Missing skills the job asks for — check only the ones you actually have:
              </div>
              <div className="space-y-1.5">
                {missingSkillLabels.map((skill) => (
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
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <ScoreRing score={report.atsScore} />
            <div>
              <div className="font-bold">ATS Compatibility Score — {report.scoreLabel}</div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{report.scoreExplanation}</p>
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
        <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">{report.disclaimer}</p>
      </div>

      <PotentialImprovement potentialImprovement={report.potentialImprovement} />

      <div>
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Fix these first</div>
        <div className="mt-2"><Recommendations items={report.fixTheseFirst} /></div>
      </div>

      <div>
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Score breakdown</div>
        <div className="mt-2"><CategoryBreakdown categoryScores={report.categoryScores} weights={report.weights} /></div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <SkillEvidenceList
          title="Required skills"
          matches={report.requiredSkills.matches}
          matchedCount={report.requiredSkills.matchedCount}
          totalCount={report.requiredSkills.totalCount}
        />
        <SkillEvidenceList
          title="Preferred skills"
          matches={report.preferredSkills.matches}
          matchedCount={report.preferredSkills.matchedCount}
          totalCount={report.preferredSkills.totalCount}
        />
      </div>

      <div>
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Responsibility match</div>
        <div className="mt-2"><ResponsibilityMatch responsibilityMatch={report.responsibilityMatch} /></div>
      </div>

      <div>
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">ATS formatting</div>
        <div className="mt-2"><FormatAnalysis formatAnalysis={report.formatAnalysis} /></div>
      </div>

      <div>
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Contact information detected</div>
        <div className="mt-2"><ContactInfo contact={report.resumeData.contact} /></div>
      </div>

      <div>
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          Experience &amp; seniority alignment
          {report.resumeData.totalYearsExperience != null ? ` — ~${report.resumeData.totalYearsExperience} year(s) found on resume` : ""}
        </div>
        <div className="mt-2 space-y-2">
          <Alert>{report.experienceMatch.yearsNote}</Alert>
          {report.experienceMatch.titleNote ? <Alert>{report.experienceMatch.titleNote}</Alert> : null}
          {report.experienceMatch.seniorityNote ? <Alert tone="warning">{report.experienceMatch.seniorityNote}</Alert> : null}
        </div>
      </div>

      <div>
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Red flags</div>
        <div className="mt-2"><RedFlags redFlags={report.redFlags} /></div>
      </div>

      <div>
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">All recommendations</div>
        <div className="mt-2"><Recommendations items={report.recommendations} /></div>
      </div>

      {report.achievementQuality?.weakExamples?.length ? (
        <div>
          <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Bullet points to strengthen</div>
          <div className="mt-2 space-y-2">
            {report.achievementQuality.weakExamples.map((ex, i) => (
              <div key={i} className="rounded-2xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                <div className="mb-2 text-xs text-slate-500">
                  {!ex.hasActionVerb ? "Missing a strong action verb. " : ""}
                  {!ex.hasNumber ? "Missing a quantified result." : ""}
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-2 dark:border-rose-900/50 dark:bg-rose-950/40">
                  <div className="text-xs font-bold text-rose-700 dark:text-rose-300">Your bullet</div>
                  <div className="text-rose-900 dark:text-rose-200">{ex.text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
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
      setError("Attach a PDF, DOCX, or TXT resume.");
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
        Upload a resume and a job description to get an evidence-based ATS Compatibility Score — a deterministic,
        job-description-specific analysis with a full breakdown of what's driving it and what to fix first. This is
        an estimate, not a guarantee of how any specific ATS platform or recruiter will actually evaluate your resume.
      </p>

      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}
      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-[380px_1fr]">
        <form onSubmit={submit} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
          <Field label="Resume file" hint="PDF, DOCX, or TXT, up to 5MB">
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              onChange={(e) => setFileName(e.target.files?.[0]?.name || "")}
              className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-xl file:border-0 file:bg-accent-600 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white dark:text-slate-300"
              required
            />
            {fileName ? <div className="mt-1 text-xs text-slate-500">{fileName}</div> : null}
          </Field>
          <Field label="Job title" hint="Optional, improves title/seniority scoring">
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
            <Alert>Upload a resume and paste a job description to get your ATS Compatibility report.</Alert>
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
