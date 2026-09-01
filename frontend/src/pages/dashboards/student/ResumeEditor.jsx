import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Alert from "../../../ui/Alert";
import Modal from "../../../ui/Modal";
import { Field, Input, PrimaryButton, Textarea } from "../../../ui/Form";
import { api } from "../../../utils/api";
import { analyzeBullet } from "../../../utils/bulletQuality";

const FIXED_SECTION_LABELS = {
  summary: "Summary",
  skills: "Skills",
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  certifications: "Certifications",
  achievements: "Achievements",
  languages: "Languages",
  links: "Links",
};

function isCustomKey(key) {
  return typeof key === "string" && key.startsWith("custom:");
}

function sectionLabel(resume, key) {
  if (isCustomKey(key)) {
    const id = key.slice("custom:".length);
    return resume.customSections.find((c) => c._id === id)?.title || "Untitled section";
  }
  return FIXED_SECTION_LABELS[key] || key;
}

function csv(list) {
  return (list || []).join(", ");
}
function parseCsv(text) {
  return text.split(",").map((s) => s.trim()).filter(Boolean);
}

function IconButton({ onClick, children, tone = "neutral", disabled, title }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={
        "rounded-xl border px-2.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 " +
        (tone === "danger"
          ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
          : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900")
      }
    >
      {children}
    </button>
  );
}

function ReorderButtons({ onUp, onDown, canUp, canDown }) {
  return (
    <div className="flex gap-1">
      <IconButton onClick={onUp} disabled={!canUp} title="Move up">↑</IconButton>
      <IconButton onClick={onDown} disabled={!canDown} title="Move down">↓</IconButton>
    </div>
  );
}

function BulletEditor({ bullets, onChange }) {
  function update(i, value) {
    const next = [...bullets];
    next[i] = value;
    onChange(next);
  }
  function remove(i) {
    onChange(bullets.filter((_, idx) => idx !== i));
  }
  return (
    <div className="space-y-2">
      {bullets.map((b, i) => {
        const tip = analyzeBullet(b);
        return (
          <div key={i}>
            <div className="flex gap-2">
              <Input value={b} onChange={(e) => update(i, e.target.value)} placeholder="Reduced page load time by 40% by…" />
              <IconButton tone="danger" onClick={() => remove(i)}>✕</IconButton>
            </div>
            {tip?.tips.length ? (
              <div className="mt-1 text-xs text-amber-600 dark:text-amber-400">{tip.tips.join(" ")}</div>
            ) : null}
          </div>
        );
      })}
      <IconButton onClick={() => onChange([...bullets, ""])}>+ Add bullet</IconButton>
    </div>
  );
}

function SectionShell({ title, onMoveUp, onMoveDown, canUp, canDown, children }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center justify-between">
        <div className="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{title}</div>
        <ReorderButtons onUp={onMoveUp} onDown={onMoveDown} canUp={canUp} canDown={canDown} />
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function EntryList({ items, onMove, onRemove, renderItem, addLabel, onAdd }) {
  return (
    <div className="space-y-3">
      {items.length === 0 ? <Alert>Nothing added yet.</Alert> : null}
      {items.map((item, i) => (
        <div key={item._id || item.__tempKey || i} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">{renderItem(item, i)}</div>
            <ReorderButtons onUp={() => onMove(i, -1)} onDown={() => onMove(i, 1)} canUp={i > 0} canDown={i < items.length - 1} />
          </div>
          <div className="mt-2 flex justify-end">
            <IconButton tone="danger" onClick={() => onRemove(i)}>Remove entry</IconButton>
          </div>
        </div>
      ))}
      <IconButton onClick={onAdd}>{addLabel}</IconButton>
    </div>
  );
}

function CustomSectionFields({ section, onUpdate, onMoveItem, onRemove }) {
  return (
    <div>
      <Field label="Section title">
        <Input value={section.title} onChange={(e) => onUpdate({ title: e.target.value })} />
      </Field>
      <div className="mt-3">
        <div className="mb-1 text-xs font-medium text-slate-500 dark:text-slate-400">Items</div>
        <div className="space-y-2">
          {(section.items || []).map((item, ii) => (
            <div key={ii} className="flex gap-2">
              <Input
                value={item}
                onChange={(e) => {
                  const items = [...section.items];
                  items[ii] = e.target.value;
                  onUpdate({ items });
                }}
              />
              <ReorderButtons
                onUp={() => onMoveItem(ii, -1)}
                onDown={() => onMoveItem(ii, 1)}
                canUp={ii > 0}
                canDown={ii < section.items.length - 1}
              />
              <IconButton tone="danger" onClick={() => onUpdate({ items: section.items.filter((_, x) => x !== ii) })}>✕</IconButton>
            </div>
          ))}
          <IconButton onClick={() => onUpdate({ items: [...(section.items || []), ""] })}>+ Add item</IconButton>
        </div>
      </div>
      <div className="mt-3 flex justify-end">
        <IconButton tone="danger" onClick={onRemove}>Remove section</IconButton>
      </div>
    </div>
  );
}

function PreviewSection({ resume, sectionKey }) {
  if (sectionKey === "summary" && resume.summary) {
    return (
      <div>
        <div className="text-xs font-bold uppercase tracking-wide">Summary</div>
        <p className="mt-1 text-sm">{resume.summary}</p>
      </div>
    );
  }
  if (sectionKey === "skills" && resume.skills?.length) {
    return (
      <div>
        <div className="text-xs font-bold uppercase tracking-wide">Skills</div>
        <p className="mt-1 text-sm">{resume.skills.join(" • ")}</p>
      </div>
    );
  }
  if (sectionKey === "experience" && resume.experience?.length) {
    return (
      <div>
        <div className="text-xs font-bold uppercase tracking-wide">Experience</div>
        {resume.experience.map((e, i) => (
          <div key={i} className="mt-2">
            <div className="text-sm font-semibold">{e.title} — {e.company}</div>
            <div className="text-xs text-slate-500">{[e.startDate, e.current ? "Present" : e.endDate].filter(Boolean).join(" – ")}</div>
            <ul className="ml-4 list-disc text-sm">
              {(e.bullets || []).filter(Boolean).map((b, bi) => <li key={bi}>{b}</li>)}
            </ul>
          </div>
        ))}
      </div>
    );
  }
  if (sectionKey === "projects" && resume.projects?.length) {
    return (
      <div>
        <div className="text-xs font-bold uppercase tracking-wide">Projects</div>
        {resume.projects.map((p, i) => (
          <div key={i} className="mt-2">
            <div className="text-sm font-semibold">{p.title}</div>
            {p.skills?.length ? <div className="text-xs text-slate-500">{p.skills.join(", ")}</div> : null}
            <ul className="ml-4 list-disc text-sm">
              {(p.bullets || []).filter(Boolean).map((b, bi) => <li key={bi}>{b}</li>)}
            </ul>
          </div>
        ))}
      </div>
    );
  }
  if (sectionKey === "education" && resume.education?.length) {
    return (
      <div>
        <div className="text-xs font-bold uppercase tracking-wide">Education</div>
        {resume.education.map((e, i) => (
          <div key={i} className="mt-2 text-sm">
            <div className="font-semibold">{e.school}</div>
            <div>{[e.degree, e.fieldOfStudy].filter(Boolean).join(", ")}</div>
            <div className="text-xs text-slate-500">{[e.startDate, e.endDate].filter(Boolean).join(" – ")}</div>
          </div>
        ))}
      </div>
    );
  }
  if (sectionKey === "certifications" && resume.certifications?.length) {
    return (
      <div>
        <div className="text-xs font-bold uppercase tracking-wide">Certifications</div>
        {resume.certifications.map((c, i) => (
          <div key={i} className="mt-1 text-sm">{[c.name, c.issuer, c.issueDate].filter(Boolean).join(" — ")}</div>
        ))}
      </div>
    );
  }
  if (sectionKey === "achievements" && resume.achievements?.length) {
    return (
      <div>
        <div className="text-xs font-bold uppercase tracking-wide">Achievements</div>
        {resume.achievements.map((a, i) => (
          <div key={i} className="mt-1 text-sm">
            <span className="font-semibold">{a.title}</span>{a.description ? ` — ${a.description}` : ""}
          </div>
        ))}
      </div>
    );
  }
  if (sectionKey === "languages" && resume.languages?.length) {
    return (
      <div>
        <div className="text-xs font-bold uppercase tracking-wide">Languages</div>
        <p className="mt-1 text-sm">{resume.languages.map((l) => `${l.name} (${l.proficiency})`).join(" • ")}</p>
      </div>
    );
  }
  if (sectionKey === "links" && resume.links?.length) {
    return (
      <div>
        <div className="text-xs font-bold uppercase tracking-wide">Links</div>
        {resume.links.map((l, i) => (
          <div key={i} className="mt-1 text-sm">{l.label}: {l.url}</div>
        ))}
      </div>
    );
  }
  if (isCustomKey(sectionKey)) {
    const id = sectionKey.slice("custom:".length);
    const section = resume.customSections.find((c) => c._id === id);
    if (!section || !(section.items || []).some(Boolean)) return null;
    return (
      <div>
        <div className="text-xs font-bold uppercase tracking-wide">{section.title}</div>
        <ul className="ml-4 list-disc text-sm">
          {section.items.filter(Boolean).map((item, i) => <li key={i}>{item}</li>)}
        </ul>
      </div>
    );
  }
  return null;
}

function SummarySuggestionPanel({ current, suggestion, onApply, onDiscard, applying }) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/50 dark:bg-amber-950/30">
      <div className="text-xs font-bold uppercase tracking-wide text-amber-700 dark:text-amber-300">AI suggestion — review before applying</div>
      <div className="mt-2 grid gap-2 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-2 text-sm dark:border-slate-800 dark:bg-slate-950">
          <div className="text-xs font-bold text-slate-500">Current</div>
          <div>{current || <span className="text-slate-400">(empty)</span>}</div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2 text-sm dark:border-emerald-900/50 dark:bg-emerald-950/40">
          <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Suggested</div>
          <div className="text-emerald-900 dark:text-emerald-200">{suggestion}</div>
        </div>
      </div>
      <div className="mt-2 flex gap-2">
        <PrimaryButton onClick={onApply} disabled={applying}>{applying ? "Applying…" : "Apply this summary"}</PrimaryButton>
        <IconButton onClick={onDiscard}>Discard</IconButton>
      </div>
    </div>
  );
}

export default function ResumeEditor() {
  const { id } = useParams();
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [resume, setResume] = useState(null);

  const [tailorOpen, setTailorOpen] = useState(false);
  const [tailorItems, setTailorItems] = useState([]);
  const [tailorLoading, setTailorLoading] = useState(false);
  const [missingSkills, setMissingSkills] = useState(null);

  const [summarySuggestion, setSummarySuggestion] = useState("");
  const [improvingSummary, setImprovingSummary] = useState(false);
  const [applyingSuggestion, setApplyingSuggestion] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await api.getResume(id);
        if (!cancelled) setResume(res.resume);
      } catch (e) {
        if (!cancelled) setError(e.message || "Failed to load resume.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  function set(key, value) {
    setResume((r) => ({ ...r, [key]: value }));
  }
  function setContact(key, value) {
    setResume((r) => ({ ...r, contact: { ...r.contact, [key]: value } }));
  }
  function addEntry(key, entry) {
    setResume((r) => ({ ...r, [key]: [...r[key], entry] }));
  }
  function updateEntry(key, index, patch) {
    setResume((r) => ({ ...r, [key]: r[key].map((it, i) => (i === index ? { ...it, ...patch } : it)) }));
  }
  function removeEntry(key, index) {
    setResume((r) => ({ ...r, [key]: r[key].filter((_, i) => i !== index) }));
  }
  function moveEntry(key, index, dir) {
    setResume((r) => {
      const list = [...r[key]];
      const target = index + dir;
      if (target < 0 || target >= list.length) return r;
      [list[index], list[target]] = [list[target], list[index]];
      return { ...r, [key]: list };
    });
  }
  function moveSection(index, dir) {
    setResume((r) => {
      const order = [...r.sectionOrder];
      const target = index + dir;
      if (target < 0 || target >= order.length) return r;
      [order[index], order[target]] = [order[target], order[index]];
      return { ...r, sectionOrder: order };
    });
  }

  // A newly added custom section has no _id yet (the server assigns one on
  // first save) and isn't in sectionOrder yet either — it renders in a
  // separate "pending" area below until saved, after which the backend's
  // reconcileSectionOrder appends it and it joins the normal reorderable list.
  function addCustomSection() {
    setResume((r) => ({
      ...r,
      customSections: [...r.customSections, { title: "New Section", items: [], clientKey: `tmp-${Date.now()}-${Math.random().toString(36).slice(2)}` }],
    }));
  }
  function updateCustomSection(index, patch) {
    setResume((r) => ({ ...r, customSections: r.customSections.map((c, i) => (i === index ? { ...c, ...patch } : c)) }));
  }
  function removeCustomSection(index) {
    setResume((r) => {
      const removed = r.customSections[index];
      const removedKey = removed._id ? `custom:${removed._id}` : null;
      return {
        ...r,
        customSections: r.customSections.filter((_, i) => i !== index),
        sectionOrder: removedKey ? r.sectionOrder.filter((k) => k !== removedKey) : r.sectionOrder,
      };
    });
  }
  function moveCustomItem(sectionIndex, itemIndex, dir) {
    setResume((r) => {
      const section = r.customSections[sectionIndex];
      const items = [...section.items];
      const target = itemIndex + dir;
      if (target < 0 || target >= items.length) return r;
      [items[itemIndex], items[target]] = [items[target], items[itemIndex]];
      const customSections = r.customSections.map((c, i) => (i === sectionIndex ? { ...c, items } : c));
      return { ...r, customSections };
    });
  }

  async function save() {
    setSaving(true);
    setToast("");
    setError("");
    try {
      const res = await api.updateResume(id, resume);
      setResume(res.resume);
      setToast("Resume saved.");
      setTimeout(() => setToast(""), 3000);
      return res.resume;
    } catch (e) {
      setError(e.message || "Failed to save resume.");
      throw e;
    } finally {
      setSaving(false);
    }
  }

  async function exportPdf() {
    try {
      const blob = await api.exportResumePdf(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${resume.title || "resume"}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setToast(e.message || "Failed to export PDF.");
      setTimeout(() => setToast(""), 4500);
    }
  }

  async function openTailor() {
    setTailorOpen(true);
    setTailorLoading(true);
    try {
      const [i, p] = await Promise.all([api.listInternships({ status: "open" }), api.listProjects({ status: "open" })]);
      setTailorItems([
        ...(i.items || []).map((x) => ({ ...x, kind: "internship" })),
        ...(p.items || []).map((x) => ({ ...x, kind: "project" })),
      ]);
    } catch (e) {
      setToast(e.message || "Failed to load listings.");
    } finally {
      setTailorLoading(false);
    }
  }

  async function tailorFor(item) {
    try {
      const res = await api.tailorResume(id, { jobKind: item.kind, jobId: item._id });
      setResume(res.resume);
      setMissingSkills(res.missingSkills || []);
      setTailorOpen(false);

      // Best-effort AI content tailoring on top of the deterministic tagging
      // above — if AI isn't configured, the tag/missing-skills result still
      // stands on its own.
      try {
        const saved = await save();
        const ai = await api.tailorResumeContent({ resumeId: id, jobDescription: item.description, jobTitle: item.title });
        setSummarySuggestion(ai.tailoredSummary);
        if (ai.missingSkills?.length) setMissingSkills((prev) => Array.from(new Set([...(prev || []), ...ai.missingSkills])));
        void saved;
      } catch {
        // AI tailoring is a bonus on top of the deterministic tag — ignore silently if unavailable
      }
    } catch (e) {
      setToast(e.message || "Failed to tailor resume.");
      setTimeout(() => setToast(""), 4500);
    }
  }

  async function improveSummary() {
    setImprovingSummary(true);
    setToast("");
    try {
      await save();
      const res = await api.improveSummary(id);
      setSummarySuggestion(res.improved);
    } catch (e) {
      setToast(e.message || "Failed to get AI suggestion.");
      setTimeout(() => setToast(""), 4500);
    } finally {
      setImprovingSummary(false);
    }
  }

  async function applySummarySuggestion() {
    setApplyingSuggestion(true);
    try {
      const res = await api.applyResumeSuggestions(id, { summary: summarySuggestion });
      setResume(res.resume);
      setSummarySuggestion("");
      setToast("Summary updated.");
      setTimeout(() => setToast(""), 3000);
    } catch (e) {
      setToast(e.message || "Failed to apply suggestion.");
      setTimeout(() => setToast(""), 4500);
    } finally {
      setApplyingSuggestion(false);
    }
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />;
  }
  if (error && !resume) {
    return <Alert tone="error">{error}</Alert>;
  }
  if (!resume) return null;

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0 flex-1">
          <button onClick={() => nav("..")} className="text-xs font-semibold text-slate-500 hover:underline dark:text-slate-400">
            ← Back to resumes
          </button>
          <Input value={resume.title} onChange={(e) => set("title", e.target.value)} className="mt-1 !text-lg !font-bold" />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={resume.templateId}
            onChange={(e) => set("templateId", e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
          >
            <option value="modern">Modern</option>
            <option value="classic">Classic</option>
            <option value="minimal">Minimal</option>
          </select>
          <IconButton onClick={openTailor}>Tailor for a job</IconButton>
          <IconButton onClick={exportPdf}>Export PDF</IconButton>
          <PrimaryButton onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</PrimaryButton>
        </div>
      </div>

      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}
      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      {resume.tailoredForJobTitle ? (
        <div className="mt-4">
          <Alert>Tailored for: <span className="font-semibold">{resume.tailoredForJobTitle}</span></Alert>
        </div>
      ) : null}
      {missingSkills && missingSkills.length > 0 ? (
        <div className="mt-2">
          <Alert tone="error">
            This listing also asks for: {missingSkills.join(", ")}. Add these to your Skills section if they genuinely apply to you.
          </Alert>
        </div>
      ) : null}
      {summarySuggestion ? (
        <div className="mt-4">
          <SummarySuggestionPanel
            current={resume.summary}
            suggestion={summarySuggestion}
            onApply={applySummarySuggestion}
            onDiscard={() => setSummarySuggestion("")}
            applying={applyingSuggestion}
          />
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
            <div className="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Contact</div>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <Field label="Name"><Input value={resume.contact.name} onChange={(e) => setContact("name", e.target.value)} /></Field>
              <Field label="Email"><Input value={resume.contact.email} onChange={(e) => setContact("email", e.target.value)} /></Field>
              <Field label="Phone"><Input value={resume.contact.phone} onChange={(e) => setContact("phone", e.target.value)} /></Field>
              <Field label="Location"><Input value={resume.contact.location} onChange={(e) => setContact("location", e.target.value)} /></Field>
              <Field label="Portfolio"><Input value={resume.contact.portfolio} onChange={(e) => setContact("portfolio", e.target.value)} /></Field>
              <Field label="GitHub"><Input value={resume.contact.github} onChange={(e) => setContact("github", e.target.value)} /></Field>
              <Field label="LinkedIn"><Input value={resume.contact.linkedin} onChange={(e) => setContact("linkedin", e.target.value)} /></Field>
            </div>
          </div>

          {resume.sectionOrder.map((key, index) => (
            <SectionShell
              key={key}
              title={sectionLabel(resume, key)}
              onMoveUp={() => moveSection(index, -1)}
              onMoveDown={() => moveSection(index, 1)}
              canUp={index > 0}
              canDown={index < resume.sectionOrder.length - 1}
            >
              {key === "summary" ? (
                <div>
                  <Textarea value={resume.summary} onChange={(e) => set("summary", e.target.value)} rows={4} placeholder="One or two sentences on who you are and what you're looking for." />
                  <div className="mt-2">
                    <IconButton onClick={improveSummary} disabled={improvingSummary}>
                      {improvingSummary ? "Thinking…" : "✨ Improve with AI"}
                    </IconButton>
                  </div>
                </div>
              ) : null}

              {key === "skills" ? (
                <Field label="Skills" hint="Comma-separated">
                  <Input value={csv(resume.skills)} onChange={(e) => set("skills", parseCsv(e.target.value))} />
                </Field>
              ) : null}

              {key === "experience" ? (
                <EntryList
                  items={resume.experience}
                  onMove={(i, dir) => moveEntry("experience", i, dir)}
                  onRemove={(i) => removeEntry("experience", i)}
                  addLabel="+ Add experience"
                  onAdd={() => addEntry("experience", { company: "", title: "", startDate: "", endDate: "", current: false, bullets: [] })}
                  renderItem={(ex, i) => (
                    <div>
                      <div className="grid gap-3 md:grid-cols-2">
                        <Field label="Company"><Input value={ex.company} onChange={(e) => updateEntry("experience", i, { company: e.target.value })} /></Field>
                        <Field label="Title"><Input value={ex.title} onChange={(e) => updateEntry("experience", i, { title: e.target.value })} /></Field>
                        <Field label="Start"><Input value={ex.startDate} onChange={(e) => updateEntry("experience", i, { startDate: e.target.value })} /></Field>
                        <Field label="End"><Input value={ex.endDate} disabled={ex.current} onChange={(e) => updateEntry("experience", i, { endDate: e.target.value })} /></Field>
                      </div>
                      <label className="mt-2 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                        <input type="checkbox" checked={ex.current} onChange={(e) => updateEntry("experience", i, { current: e.target.checked })} />
                        Current role
                      </label>
                      <div className="mt-2">
                        <div className="mb-1 text-xs font-medium text-slate-500 dark:text-slate-400">Bullet points</div>
                        <BulletEditor bullets={ex.bullets || []} onChange={(b) => updateEntry("experience", i, { bullets: b })} />
                      </div>
                    </div>
                  )}
                />
              ) : null}

              {key === "projects" ? (
                <EntryList
                  items={resume.projects}
                  onMove={(i, dir) => moveEntry("projects", i, dir)}
                  onRemove={(i) => removeEntry("projects", i)}
                  addLabel="+ Add project"
                  onAdd={() => addEntry("projects", { title: "", link: "", skills: [], bullets: [] })}
                  renderItem={(pr, i) => (
                    <div>
                      <div className="grid gap-3 md:grid-cols-2">
                        <Field label="Title"><Input value={pr.title} onChange={(e) => updateEntry("projects", i, { title: e.target.value })} /></Field>
                        <Field label="Link"><Input value={pr.link} onChange={(e) => updateEntry("projects", i, { link: e.target.value })} /></Field>
                        <Field label="Skills" hint="Comma-separated"><Input value={csv(pr.skills)} onChange={(e) => updateEntry("projects", i, { skills: parseCsv(e.target.value) })} /></Field>
                      </div>
                      <div className="mt-2">
                        <div className="mb-1 text-xs font-medium text-slate-500 dark:text-slate-400">Bullet points</div>
                        <BulletEditor bullets={pr.bullets || []} onChange={(b) => updateEntry("projects", i, { bullets: b })} />
                      </div>
                    </div>
                  )}
                />
              ) : null}

              {key === "education" ? (
                <EntryList
                  items={resume.education}
                  onMove={(i, dir) => moveEntry("education", i, dir)}
                  onRemove={(i) => removeEntry("education", i)}
                  addLabel="+ Add education"
                  onAdd={() => addEntry("education", { school: "", degree: "", fieldOfStudy: "", startDate: "", endDate: "" })}
                  renderItem={(ed, i) => (
                    <div className="grid gap-3 md:grid-cols-2">
                      <Field label="School"><Input value={ed.school} onChange={(e) => updateEntry("education", i, { school: e.target.value })} /></Field>
                      <Field label="Degree"><Input value={ed.degree} onChange={(e) => updateEntry("education", i, { degree: e.target.value })} /></Field>
                      <Field label="Field of study"><Input value={ed.fieldOfStudy} onChange={(e) => updateEntry("education", i, { fieldOfStudy: e.target.value })} /></Field>
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Start"><Input value={ed.startDate} onChange={(e) => updateEntry("education", i, { startDate: e.target.value })} /></Field>
                        <Field label="End"><Input value={ed.endDate} onChange={(e) => updateEntry("education", i, { endDate: e.target.value })} /></Field>
                      </div>
                    </div>
                  )}
                />
              ) : null}

              {key === "certifications" ? (
                <EntryList
                  items={resume.certifications}
                  onMove={(i, dir) => moveEntry("certifications", i, dir)}
                  onRemove={(i) => removeEntry("certifications", i)}
                  addLabel="+ Add certification"
                  onAdd={() => addEntry("certifications", { name: "", issuer: "", issueDate: "" })}
                  renderItem={(c, i) => (
                    <div className="grid gap-3 md:grid-cols-2">
                      <Field label="Name"><Input value={c.name} onChange={(e) => updateEntry("certifications", i, { name: e.target.value })} /></Field>
                      <Field label="Issuer"><Input value={c.issuer} onChange={(e) => updateEntry("certifications", i, { issuer: e.target.value })} /></Field>
                      <Field label="Issue date"><Input value={c.issueDate} onChange={(e) => updateEntry("certifications", i, { issueDate: e.target.value })} /></Field>
                    </div>
                  )}
                />
              ) : null}

              {key === "achievements" ? (
                <EntryList
                  items={resume.achievements}
                  onMove={(i, dir) => moveEntry("achievements", i, dir)}
                  onRemove={(i) => removeEntry("achievements", i)}
                  addLabel="+ Add achievement"
                  onAdd={() => addEntry("achievements", { title: "", description: "" })}
                  renderItem={(a, i) => (
                    <div className="grid gap-3 md:grid-cols-2">
                      <Field label="Title"><Input value={a.title} onChange={(e) => updateEntry("achievements", i, { title: e.target.value })} /></Field>
                      <Field label="Description"><Input value={a.description} onChange={(e) => updateEntry("achievements", i, { description: e.target.value })} /></Field>
                    </div>
                  )}
                />
              ) : null}

              {key === "languages" ? (
                <EntryList
                  items={resume.languages}
                  onMove={(i, dir) => moveEntry("languages", i, dir)}
                  onRemove={(i) => removeEntry("languages", i)}
                  addLabel="+ Add language"
                  onAdd={() => addEntry("languages", { name: "", proficiency: "conversational" })}
                  renderItem={(l, i) => (
                    <div className="grid gap-3 md:grid-cols-2">
                      <Field label="Language"><Input value={l.name} onChange={(e) => updateEntry("languages", i, { name: e.target.value })} /></Field>
                      <Field label="Proficiency">
                        <select
                          value={l.proficiency}
                          onChange={(e) => updateEntry("languages", i, { proficiency: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
                        >
                          <option value="basic">Basic</option>
                          <option value="conversational">Conversational</option>
                          <option value="professional">Professional</option>
                          <option value="fluent">Fluent</option>
                          <option value="native">Native</option>
                        </select>
                      </Field>
                    </div>
                  )}
                />
              ) : null}

              {key === "links" ? (
                <EntryList
                  items={resume.links}
                  onMove={(i, dir) => moveEntry("links", i, dir)}
                  onRemove={(i) => removeEntry("links", i)}
                  addLabel="+ Add link"
                  onAdd={() => addEntry("links", { label: "", url: "" })}
                  renderItem={(l, i) => (
                    <div className="grid gap-3 md:grid-cols-2">
                      <Field label="Label"><Input value={l.label} onChange={(e) => updateEntry("links", i, { label: e.target.value })} placeholder="Behance, Kaggle…" /></Field>
                      <Field label="URL"><Input value={l.url} onChange={(e) => updateEntry("links", i, { url: e.target.value })} placeholder="https://…" /></Field>
                    </div>
                  )}
                />
              ) : null}

              {isCustomKey(key) ? (() => {
                const id = key.slice("custom:".length);
                const csIndex = resume.customSections.findIndex((c) => c._id === id);
                if (csIndex === -1) return <Alert tone="error">This section is out of sync — try reloading.</Alert>;
                return (
                  <CustomSectionFields
                    section={resume.customSections[csIndex]}
                    onUpdate={(patch) => updateCustomSection(csIndex, patch)}
                    onMoveItem={(ii, dir) => moveCustomItem(csIndex, ii, dir)}
                    onRemove={() => removeCustomSection(csIndex)}
                  />
                );
              })() : null}
            </SectionShell>
          ))}

          {resume.customSections.filter((c) => !c._id).map((section) => {
            const csIndex = resume.customSections.indexOf(section);
            return (
              <SectionShell key={section.clientKey} title={`${section.title || "New section"} (unsaved — save to reorder)`} onMoveUp={() => {}} onMoveDown={() => {}} canUp={false} canDown={false}>
                <CustomSectionFields
                  section={section}
                  onUpdate={(patch) => updateCustomSection(csIndex, patch)}
                  onMoveItem={(ii, dir) => moveCustomItem(csIndex, ii, dir)}
                  onRemove={() => removeCustomSection(csIndex)}
                />
              </SectionShell>
            );
          })}

          <IconButton onClick={addCustomSection}>+ Add custom section</IconButton>
        </div>

        <div className="lg:sticky lg:top-4 lg:self-start">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Preview</div>
          <div className="mt-2 max-h-[80vh] overflow-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950">
            <div className="text-2xl font-bold">{resume.contact.name || "Your name"}</div>
            <div className="mt-1 text-xs text-slate-500">
              {[resume.contact.email, resume.contact.phone, resume.contact.location].filter(Boolean).join("   |   ")}
            </div>
            <div className="mt-4 space-y-4">
              {resume.sectionOrder.map((key) => <PreviewSection key={key} resume={resume} sectionKey={key} />)}
            </div>
          </div>
        </div>
      </div>

      <Modal open={tailorOpen} title="Tailor for a job" subtitle="Pick an open listing" onClose={() => setTailorOpen(false)}>
        {tailorLoading ? (
          <div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
        ) : tailorItems.length === 0 ? (
          <Alert>No open listings right now.</Alert>
        ) : (
          <div className="max-h-96 space-y-2 overflow-auto">
            {tailorItems.map((item) => (
              <button
                key={item._id}
                onClick={() => tailorFor(item)}
                className="block w-full rounded-xl border border-slate-200 p-3 text-left text-sm hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900"
              >
                <div className="font-semibold">{item.title}</div>
                <div className="text-xs text-slate-500">{item.companyName || item.clientName} • {item.kind}</div>
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
