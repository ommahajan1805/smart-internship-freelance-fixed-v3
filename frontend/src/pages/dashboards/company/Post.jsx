import { useState } from "react";
import Alert from "../../../ui/Alert";
import { Field, Input, PrimaryButton, SecondaryButton, Textarea } from "../../../ui/Form";
import { api } from "../../../utils/api";

const EMPTY_FORM = {
  title: "",
  companyName: "",
  location: "",
  mode: "Remote",
  stipend: "",
  duration: "",
  clientName: "",
  budget: "",
  timeline: "",
  skills: "",
  description: "",
};

function AiFeedback({ error }) {
  if (!error) return null;
  if (error.code === "AI_NOT_CONFIGURED") {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
        AI features aren't turned on yet — fill in the fields below manually.
      </div>
    );
  }
  return <Alert tone="error">{error.message || "Something went wrong."}</Alert>;
}

export default function CompanyPost() {
  const [kind, setKind] = useState("internship");
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(false);

  const [aiPrompt, setAiPrompt] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [aiExtras, setAiExtras] = useState(null);

  const [form, setForm] = useState(EMPTY_FORM);

  function update(key, val) {
    setForm((f) => ({ ...f, [key]: val }));
    setPreview(false);
  }

  async function generateWithAi() {
    if (!aiPrompt.trim()) return;
    setAiGenerating(true);
    setAiError(null);
    try {
      const res = await api.generateJobDescription({ prompt: aiPrompt, kind });
      const r = res.result || {};
      setForm((f) => ({
        ...f,
        title: r.title || f.title,
        description: [
          r.description,
          r.responsibilities?.length ? `\nResponsibilities:\n${r.responsibilities.map((x) => `- ${x}`).join("\n")}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
        skills: (r.requiredSkills || []).join(", "),
      }));
      setAiExtras({
        preferredSkills: r.preferredSkills || [],
        interviewQuestions: r.interviewQuestions || [],
        screeningQuestions: r.screeningQuestions || [],
      });
    } catch (e) {
      setAiError(e);
    } finally {
      setAiGenerating(false);
    }
  }

  async function submit(status) {
    setToast("");
    setError("");
    setLoading(true);
    try {
      const skills = form.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 30);

      if (kind === "internship") {
        await api.companyCreateInternship({
          title: form.title,
          companyName: form.companyName,
          location: form.location,
          mode: form.mode,
          stipend: form.stipend,
          duration: form.duration,
          skills,
          description: form.description,
          status,
        });
      } else {
        await api.companyCreateProject({
          title: form.title,
          clientName: form.clientName,
          budget: form.budget,
          timeline: form.timeline,
          skills,
          description: form.description,
          status,
        });
      }

      setToast(status === "draft" ? "Saved as draft." : "Posted successfully.");
      setForm(EMPTY_FORM);
      setAiExtras(null);
      setAiPrompt("");
      setPreview(false);
      setTimeout(() => setToast(""), 3500);
    } catch (e2) {
      setError(e2.message || "Failed to post.");
    } finally {
      setLoading(false);
    }
  }

  const skillsList = form.skills.split(",").map((s) => s.trim()).filter(Boolean);

  return (
    <div>
      <h2 className="text-xl font-bold">Post new</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Post an internship or a freelance project — or describe it in a sentence and let AI draft it for you.
      </p>

      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}
      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      <div className="mt-5 rounded-2xl border border-accent-200 bg-accent-50 p-4 dark:border-accent-900/50 dark:bg-accent-950/30">
        <div className="text-sm font-bold text-accent-800 dark:text-accent-300">✨ AI Job Description Builder</div>
        <p className="mt-1 text-xs text-accent-700 dark:text-accent-400">
          Describe the role in plain language — AI drafts a title, description, and required skills. Always review
          before publishing.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Input
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="e.g. Need a frontend intern who knows React and TypeScript"
            className="flex-1"
          />
          <SecondaryButton type="button" onClick={generateWithAi} disabled={aiGenerating || !aiPrompt.trim()}>
            {aiGenerating ? "Generating…" : "Generate"}
          </SecondaryButton>
        </div>
        {aiError ? <div className="mt-3"><AiFeedback error={aiError} /></div> : null}
        {aiExtras ? (
          <div className="mt-3 space-y-2 text-xs text-accent-800 dark:text-accent-300">
            {aiExtras.preferredSkills.length ? (
              <div>
                <span className="font-bold">Preferred (nice-to-have) skills: </span>
                {aiExtras.preferredSkills.join(", ")}
              </div>
            ) : null}
            {aiExtras.screeningQuestions.length ? (
              <div>
                <span className="font-bold">Suggested screening questions:</span>
                <ul className="ml-4 list-disc">
                  {aiExtras.screeningQuestions.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {aiExtras.interviewQuestions.length ? (
              <div>
                <span className="font-bold">Suggested interview questions:</span>
                <ul className="ml-4 list-disc">
                  {aiExtras.interviewQuestions.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-5 space-y-4">
        <Field label="Post type">
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value);
              setPreview(false);
            }}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
          >
            <option value="internship">Internship</option>
            <option value="project">Freelance project</option>
          </select>
        </Field>

        <Field label="Title">
          <Input value={form.title} onChange={(e) => update("title", e.target.value)} required />
        </Field>

        {kind === "internship" ? (
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Company name">
              <Input value={form.companyName} onChange={(e) => update("companyName", e.target.value)} required />
            </Field>
            <Field label="Location">
              <Input value={form.location} onChange={(e) => update("location", e.target.value)} placeholder="Bengaluru" />
            </Field>
            <Field label="Mode">
              <select
                value={form.mode}
                onChange={(e) => update("mode", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
              >
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Onsite">Onsite</option>
              </select>
            </Field>
            <Field label="Stipend">
              <Input value={form.stipend} onChange={(e) => update("stipend", e.target.value)} placeholder="₹10k/month" />
            </Field>
            <Field label="Duration">
              <Input value={form.duration} onChange={(e) => update("duration", e.target.value)} placeholder="8 weeks" />
            </Field>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Client name">
              <Input value={form.clientName} onChange={(e) => update("clientName", e.target.value)} required />
            </Field>
            <Field label="Budget">
              <Input value={form.budget} onChange={(e) => update("budget", e.target.value)} placeholder="₹50k" />
            </Field>
            <Field label="Timeline">
              <Input value={form.timeline} onChange={(e) => update("timeline", e.target.value)} placeholder="4 weeks" />
            </Field>
          </div>
        )}

        <Field label="Required skills" hint="Comma-separated">
          <Input value={form.skills} onChange={(e) => update("skills", e.target.value)} placeholder="React, Node, MongoDB" />
        </Field>

        <Field label="Description">
          <Textarea value={form.description} onChange={(e) => update("description", e.target.value)} rows={8} required />
        </Field>

        {preview ? (
          <div className="rounded-2xl border-2 border-accent-300 bg-white p-4 shadow-sm dark:border-accent-800 dark:bg-slate-950">
            <div className="text-xs font-bold uppercase tracking-wide text-accent-600 dark:text-accent-400">Preview — how candidates will see this</div>
            <div className="mt-2 text-lg font-bold">{form.title || "Untitled"}</div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              {kind === "internship" ? `${form.companyName || "—"} • ${form.mode} • ${form.location || "—"}` : `${form.clientName || "—"} • ${form.timeline || "—"} • ${form.budget || "—"}`}
            </div>
            {skillsList.length ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {skillsList.map((s) => (
                  <span key={s} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                    {s}
                  </span>
                ))}
              </div>
            ) : null}
            <p className="mt-3 whitespace-pre-line text-sm text-slate-700 dark:text-slate-300">{form.description || "No description yet."}</p>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <SecondaryButton type="button" onClick={() => setPreview((v) => !v)}>
            {preview ? "Hide preview" : "Preview"}
          </SecondaryButton>
          <SecondaryButton type="button" onClick={() => submit("draft")} disabled={loading || !form.title || !form.description}>
            {loading ? "Saving…" : "Save as draft"}
          </SecondaryButton>
          <PrimaryButton type="button" onClick={() => submit("open")} disabled={loading || !form.title || !form.description} className="flex-1">
            {loading ? "Posting…" : "Publish"}
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}
