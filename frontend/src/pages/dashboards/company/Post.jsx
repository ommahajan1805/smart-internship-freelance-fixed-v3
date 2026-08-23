import { useState } from "react";
import Alert from "../../../ui/Alert";
import { Field, Input, PrimaryButton, Textarea } from "../../../ui/Form";
import { api } from "../../../utils/api";

export default function CompanyPost() {
  const [kind, setKind] = useState("internship");
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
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
  });

  function update(key, val) {
    setForm((f) => ({ ...f, [key]: val }));
  }

  async function submit(e) {
    e.preventDefault();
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
        });
      } else {
        await api.companyCreateProject({
          title: form.title,
          clientName: form.clientName,
          budget: form.budget,
          timeline: form.timeline,
          skills,
          description: form.description,
        });
      }

      setToast("Posted successfully.");
      setForm({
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
      });
      setTimeout(() => setToast(""), 3500);
    } catch (e2) {
      setError(e2.message || "Failed to post.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h2 className="text-xl font-bold">Post new</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Post an internship or a freelance project.
      </p>

      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}
      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      <form onSubmit={submit} className="mt-5 space-y-4">
        <Field label="Post type">
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value)}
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

        <Field label="Skills" hint="Comma-separated">
          <Input value={form.skills} onChange={(e) => update("skills", e.target.value)} placeholder="React, Node, MongoDB" />
        </Field>

        <Field label="Description">
          <Textarea value={form.description} onChange={(e) => update("description", e.target.value)} rows={6} required />
        </Field>

        <PrimaryButton disabled={loading} className="w-full">
          {loading ? "Posting…" : "Post"}
        </PrimaryButton>
      </form>
    </div>
  );
}

