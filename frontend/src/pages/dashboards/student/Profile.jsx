import { useEffect, useState } from "react";
import Alert from "../../../ui/Alert";
import { Field, Input, PrimaryButton, Textarea } from "../../../ui/Form";
import { api } from "../../../utils/api";
import { useAuth } from "../../../state/auth";

const TABS = [
  { id: "basics", label: "Basics" },
  { id: "preferences", label: "Preferences" },
  { id: "freelance", label: "Freelance", freelancerOnly: true },
  { id: "education", label: "Education" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "certifications", label: "Certifications" },
];

const EMPTY_PROFILE = {
  headline: "",
  about: "",
  avatarUrl: "",
  phone: "",
  skills: [],
  location: "",
  portfolio: "",
  website: "",
  github: "",
  linkedin: "",
  workMode: "any",
  expectedCompensation: "",
  hourlyRate: "",
  pricingType: "",
  languages: [],
  availability: "",
  preferredRoles: [],
  preferredLocations: [],
  preferredProjectTypes: [],
  education: [],
  experience: [],
  projects: [],
  certifications: [],
};

function normalizeProfile(sp) {
  const merged = { ...EMPTY_PROFILE, ...sp };
  if (merged.hourlyRate === null || merged.hourlyRate === undefined) merged.hourlyRate = "";
  return merged;
}

function csv(list) {
  return (list || []).join(", ");
}

function parseCsv(text) {
  return text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function IconButton({ onClick, children, tone = "neutral" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "rounded-xl border px-3 py-2 text-xs font-semibold " +
        (tone === "danger"
          ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
          : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900")
      }
    >
      {children}
    </button>
  );
}

function EntryCard({ onRemove, children }) {
  return (
    <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
      <div className="grid gap-3 md:grid-cols-2">{children}</div>
      <div className="mt-3 flex justify-end">
        <IconButton tone="danger" onClick={onRemove}>
          Remove
        </IconButton>
      </div>
    </div>
  );
}

export default function StudentProfile() {
  const { refreshUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [tab, setTab] = useState("basics");
  const [role, setRole] = useState("");
  const [profile, setProfile] = useState(EMPTY_PROFILE);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await api.getProfile();
        if (cancelled) return;
        setRole(res.role);
        setProfile(normalizeProfile(res.studentProfile));
      } catch (e) {
        if (!cancelled) setError(e.message || "Failed to load profile.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  function set(key, value) {
    setProfile((p) => ({ ...p, [key]: value }));
  }

  function addEntry(key, entry) {
    setProfile((p) => ({ ...p, [key]: [...p[key], entry] }));
  }

  function updateEntry(key, index, patch) {
    setProfile((p) => ({
      ...p,
      [key]: p[key].map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  }

  function removeEntry(key, index) {
    setProfile((p) => ({ ...p, [key]: p[key].filter((_, i) => i !== index) }));
  }

  async function save() {
    setSaving(true);
    setToast("");
    setError("");
    try {
      const payload = { ...profile, hourlyRate: profile.hourlyRate === "" ? null : profile.hourlyRate };
      const res = await api.updateProfile(payload);
      setProfile(normalizeProfile(res.studentProfile));
      await refreshUser();
      setToast("Profile saved.");
      setTimeout(() => setToast(""), 3000);
    } catch (e) {
      setError(e.message || "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-8 w-40 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-900" />
        <div className="h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-xl font-bold">Smart Profile</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Keep this up to date — it powers your match scores, recommendations, and skill gap analysis.
          </p>
        </div>
        <PrimaryButton onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save profile"}
        </PrimaryButton>
      </div>

      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}
      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      <div className="mt-5 flex flex-wrap gap-2 rounded-2xl bg-slate-100 p-1 dark:bg-slate-900">
        {TABS.filter((t) => !t.freelancerOnly || role === "freelancer").map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={
              "rounded-xl px-3 py-2 text-sm font-semibold transition " +
              (tab === t.id
                ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white")
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {tab === "basics" ? (
          <div className="grid gap-3 md:grid-cols-2">
            <div className="md:col-span-2 flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt=""
                  className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 object-cover dark:border-slate-800"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-accent-600 text-lg font-extrabold text-white">
                  •
                </div>
              )}
              <div className="min-w-0 flex-1">
                <Field label="Profile photo URL" hint="Paste a link to an image (optional)">
                  <Input value={profile.avatarUrl} onChange={(e) => set("avatarUrl", e.target.value)} placeholder="https://..." />
                </Field>
              </div>
            </div>
            <Field label="Headline" hint="e.g. Frontend developer, CS undergrad">
              <Input value={profile.headline} onChange={(e) => set("headline", e.target.value)} />
            </Field>
            <Field label="Phone">
              <Input value={profile.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+91 98765 43210" />
            </Field>
            <div className="md:col-span-2">
              <Field label="About" hint="A short bio — shown on your public portfolio if you're a freelancer">
                <Textarea value={profile.about} onChange={(e) => set("about", e.target.value)} rows={3} />
              </Field>
            </div>
            <Field label="Location">
              <Input value={profile.location} onChange={(e) => set("location", e.target.value)} placeholder="Bengaluru" />
            </Field>
            <Field label="Skills" hint="Comma-separated">
              <Input value={csv(profile.skills)} onChange={(e) => set("skills", parseCsv(e.target.value))} placeholder="React, Node, SQL" />
            </Field>
            <Field label="Work mode / remote preference">
              <select
                value={profile.workMode}
                onChange={(e) => set("workMode", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
              >
                <option value="any">Any</option>
                <option value="remote">Remote</option>
                <option value="onsite">Onsite</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </Field>
            <Field label="Portfolio">
              <Input value={profile.portfolio} onChange={(e) => set("portfolio", e.target.value)} placeholder="https://..." />
            </Field>
            <Field label="Personal website">
              <Input value={profile.website} onChange={(e) => set("website", e.target.value)} placeholder="https://..." />
            </Field>
            <Field label="GitHub">
              <Input value={profile.github} onChange={(e) => set("github", e.target.value)} placeholder="https://github.com/..." />
            </Field>
            <Field label="LinkedIn">
              <Input value={profile.linkedin} onChange={(e) => set("linkedin", e.target.value)} placeholder="https://linkedin.com/in/..." />
            </Field>
            <Field label="Availability">
              <Input value={profile.availability} onChange={(e) => set("availability", e.target.value)} placeholder="Immediately, or from June" />
            </Field>
            <Field label={role === "freelancer" ? "Expected rate" : "Expected stipend"}>
              <Input
                value={profile.expectedCompensation}
                onChange={(e) => set("expectedCompensation", e.target.value)}
                placeholder={role === "freelancer" ? "$30/hr" : "₹15k/month"}
              />
            </Field>
          </div>
        ) : null}

        {tab === "preferences" ? (
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Preferred roles" hint="Comma-separated">
              <Input
                value={csv(profile.preferredRoles)}
                onChange={(e) => set("preferredRoles", parseCsv(e.target.value))}
                placeholder="Frontend Developer, Data Analyst"
              />
            </Field>
            <Field label="Preferred locations" hint="Comma-separated">
              <Input
                value={csv(profile.preferredLocations)}
                onChange={(e) => set("preferredLocations", parseCsv(e.target.value))}
                placeholder="Remote, Bengaluru"
              />
            </Field>
            {role === "freelancer" ? (
              <Field label="Preferred project types" hint="Comma-separated">
                <Input
                  value={csv(profile.preferredProjectTypes)}
                  onChange={(e) => set("preferredProjectTypes", parseCsv(e.target.value))}
                  placeholder="Web apps, Landing pages, API integrations"
                />
              </Field>
            ) : null}
          </div>
        ) : null}

        {tab === "freelance" && role === "freelancer" ? (
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Hourly rate (₹)">
              <Input
                type="number"
                min={0}
                value={profile.hourlyRate}
                onChange={(e) => set("hourlyRate", e.target.value === "" ? "" : Number(e.target.value))}
                placeholder="1500"
              />
            </Field>
            <Field label="Pricing type">
              <select
                value={profile.pricingType}
                onChange={(e) => set("pricingType", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
              >
                <option value="">Not set</option>
                <option value="hourly">Hourly</option>
                <option value="fixed">Fixed price</option>
                <option value="both">Both</option>
              </select>
            </Field>
            <div className="md:col-span-2">
              <Field label="Languages" hint="Comma-separated">
                <Input
                  value={csv(profile.languages)}
                  onChange={(e) => set("languages", parseCsv(e.target.value))}
                  placeholder="English, Hindi"
                />
              </Field>
            </div>
          </div>
        ) : null}

        {tab === "education" ? (
          <div className="space-y-3">
            {profile.education.length === 0 ? <Alert>No education added yet.</Alert> : null}
            {profile.education.map((ed, i) => (
              <EntryCard key={ed._id || i} onRemove={() => removeEntry("education", i)}>
                <Field label="School">
                  <Input value={ed.school} onChange={(e) => updateEntry("education", i, { school: e.target.value })} />
                </Field>
                <Field label="Degree">
                  <Input value={ed.degree} onChange={(e) => updateEntry("education", i, { degree: e.target.value })} />
                </Field>
                <Field label="Field of study">
                  <Input value={ed.fieldOfStudy} onChange={(e) => updateEntry("education", i, { fieldOfStudy: e.target.value })} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Start">
                    <Input value={ed.startDate} onChange={(e) => updateEntry("education", i, { startDate: e.target.value })} placeholder="2021" />
                  </Field>
                  <Field label="End">
                    <Input value={ed.endDate} onChange={(e) => updateEntry("education", i, { endDate: e.target.value })} placeholder="2025" />
                  </Field>
                </div>
                <div className="md:col-span-2">
                  <Field label="Description">
                    <Textarea value={ed.description} onChange={(e) => updateEntry("education", i, { description: e.target.value })} rows={2} />
                  </Field>
                </div>
              </EntryCard>
            ))}
            <IconButton onClick={() => addEntry("education", { school: "", degree: "", fieldOfStudy: "", startDate: "", endDate: "", description: "" })}>
              + Add education
            </IconButton>
          </div>
        ) : null}

        {tab === "experience" ? (
          <div className="space-y-3">
            {profile.experience.length === 0 ? <Alert>No experience added yet.</Alert> : null}
            {profile.experience.map((ex, i) => (
              <EntryCard key={ex._id || i} onRemove={() => removeEntry("experience", i)}>
                <Field label="Company">
                  <Input value={ex.company} onChange={(e) => updateEntry("experience", i, { company: e.target.value })} />
                </Field>
                <Field label="Title">
                  <Input value={ex.title} onChange={(e) => updateEntry("experience", i, { title: e.target.value })} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Start">
                    <Input value={ex.startDate} onChange={(e) => updateEntry("experience", i, { startDate: e.target.value })} placeholder="Jan 2023" />
                  </Field>
                  <Field label="End">
                    <Input
                      value={ex.endDate}
                      onChange={(e) => updateEntry("experience", i, { endDate: e.target.value })}
                      placeholder="Present"
                      disabled={ex.current}
                    />
                  </Field>
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                  <input type="checkbox" checked={ex.current} onChange={(e) => updateEntry("experience", i, { current: e.target.checked })} />
                  I currently work here
                </label>
                <div className="md:col-span-2">
                  <Field label="Description">
                    <Textarea value={ex.description} onChange={(e) => updateEntry("experience", i, { description: e.target.value })} rows={2} />
                  </Field>
                </div>
              </EntryCard>
            ))}
            <IconButton onClick={() => addEntry("experience", { company: "", title: "", startDate: "", endDate: "", current: false, description: "" })}>
              + Add experience
            </IconButton>
          </div>
        ) : null}

        {tab === "projects" ? (
          <div className="space-y-3">
            {profile.projects.length === 0 ? <Alert>No projects added yet.</Alert> : null}
            {profile.projects.map((pr, i) => (
              <EntryCard key={pr._id || i} onRemove={() => removeEntry("projects", i)}>
                <Field label="Title">
                  <Input value={pr.title} onChange={(e) => updateEntry("projects", i, { title: e.target.value })} />
                </Field>
                <Field label="Link">
                  <Input value={pr.link} onChange={(e) => updateEntry("projects", i, { link: e.target.value })} placeholder="https://..." />
                </Field>
                <Field label="Skills used" hint="Comma-separated">
                  <Input value={csv(pr.skills)} onChange={(e) => updateEntry("projects", i, { skills: parseCsv(e.target.value) })} />
                </Field>
                <div className="md:col-span-2">
                  <Field label="Description">
                    <Textarea value={pr.description} onChange={(e) => updateEntry("projects", i, { description: e.target.value })} rows={2} />
                  </Field>
                </div>
              </EntryCard>
            ))}
            <IconButton onClick={() => addEntry("projects", { title: "", description: "", link: "", skills: [] })}>+ Add project</IconButton>
          </div>
        ) : null}

        {tab === "certifications" ? (
          <div className="space-y-3">
            {profile.certifications.length === 0 ? <Alert>No certifications added yet.</Alert> : null}
            {profile.certifications.map((c, i) => (
              <EntryCard key={c._id || i} onRemove={() => removeEntry("certifications", i)}>
                <Field label="Name">
                  <Input value={c.name} onChange={(e) => updateEntry("certifications", i, { name: e.target.value })} />
                </Field>
                <Field label="Issuer">
                  <Input value={c.issuer} onChange={(e) => updateEntry("certifications", i, { issuer: e.target.value })} />
                </Field>
                <Field label="Issue date">
                  <Input value={c.issueDate} onChange={(e) => updateEntry("certifications", i, { issueDate: e.target.value })} placeholder="2024" />
                </Field>
                <Field label="Credential URL">
                  <Input value={c.credentialUrl} onChange={(e) => updateEntry("certifications", i, { credentialUrl: e.target.value })} placeholder="https://..." />
                </Field>
              </EntryCard>
            ))}
            <IconButton onClick={() => addEntry("certifications", { name: "", issuer: "", issueDate: "", credentialUrl: "" })}>
              + Add certification
            </IconButton>
          </div>
        ) : null}
      </div>
    </div>
  );
}
