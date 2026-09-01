import { useEffect, useState } from "react";
import Alert from "../../../ui/Alert";
import { Field, Input, PrimaryButton, Textarea } from "../../../ui/Form";
import { api } from "../../../utils/api";
import { useAuth } from "../../../state/auth";

const EMPTY = {
  companyName: "",
  logoUrl: "",
  website: "",
  industry: "",
  companySize: "",
  location: "",
  about: "",
  benefits: [],
  culture: "",
  linkedin: "",
  twitter: "",
};

function csv(list) {
  return (list || []).join(", ");
}
function parseCsv(text) {
  return text.split(",").map((s) => s.trim()).filter(Boolean);
}

export default function CompanyProfile() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [profile, setProfile] = useState(EMPTY);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await api.getProfile();
        if (!cancelled) setProfile({ ...EMPTY, ...res.companyProfile });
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

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setToast("");
    setError("");
    try {
      const res = await api.updateProfile(profile);
      setProfile({ ...EMPTY, ...res.companyProfile });
      setToast("Profile saved.");
      setTimeout(() => setToast(""), 3000);
    } catch (e2) {
      setError(e2.message || "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />;
  }

  const publicUrl = user ? `${window.location.origin}/companies/${user.id}` : "";

  return (
    <div>
      <h2 className="text-xl font-bold">Company profile</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Shown to candidates when they view your listings, and on your public company page.
      </p>

      {user ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
          <span className="font-semibold text-slate-600 dark:text-slate-400">Public profile:</span>
          <a href={publicUrl} target="_blank" rel="noreferrer" className="truncate text-accent-600 underline dark:text-accent-400">
            {publicUrl}
          </a>
        </div>
      ) : null}

      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}
      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      <form onSubmit={save} className="mt-5 grid gap-3 md:grid-cols-2">
        <div className="md:col-span-2 flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
          {profile.logoUrl ? (
            <img
              src={profile.logoUrl}
              alt=""
              className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 object-cover dark:border-slate-800"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-accent-600 text-lg font-extrabold text-white">
              {profile.companyName?.[0]?.toUpperCase() || "•"}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <Field label="Logo URL" hint="Paste a link to your logo (optional)">
              <Input value={profile.logoUrl} onChange={(e) => set("logoUrl", e.target.value)} placeholder="https://..." />
            </Field>
          </div>
        </div>

        <Field label="Company name">
          <Input value={profile.companyName} onChange={(e) => set("companyName", e.target.value)} required />
        </Field>
        <Field label="Website">
          <Input value={profile.website} onChange={(e) => set("website", e.target.value)} placeholder="https://..." />
        </Field>
        <Field label="Industry">
          <Input value={profile.industry} onChange={(e) => set("industry", e.target.value)} placeholder="SaaS, Fintech…" />
        </Field>
        <Field label="Company size">
          <Input value={profile.companySize} onChange={(e) => set("companySize", e.target.value)} placeholder="1-10, 11-50, 51-200…" />
        </Field>
        <Field label="Location">
          <Input value={profile.location} onChange={(e) => set("location", e.target.value)} placeholder="Bengaluru" />
        </Field>
        <Field label="LinkedIn">
          <Input value={profile.linkedin} onChange={(e) => set("linkedin", e.target.value)} placeholder="https://linkedin.com/company/..." />
        </Field>
        <Field label="Twitter / X">
          <Input value={profile.twitter} onChange={(e) => set("twitter", e.target.value)} placeholder="https://x.com/..." />
        </Field>
        <Field label="Benefits" hint="Comma-separated">
          <Input value={csv(profile.benefits)} onChange={(e) => set("benefits", parseCsv(e.target.value))} placeholder="Remote-first, Health insurance, Learning budget" />
        </Field>
        <div className="md:col-span-2">
          <Field label="About">
            <Textarea value={profile.about} onChange={(e) => set("about", e.target.value)} rows={4} />
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field label="Culture" hint="What's it like to work here?">
            <Textarea value={profile.culture} onChange={(e) => set("culture", e.target.value)} rows={4} />
          </Field>
        </div>
        <div className="md:col-span-2">
          <PrimaryButton disabled={saving} className="w-full">
            {saving ? "Saving…" : "Save profile"}
          </PrimaryButton>
        </div>
      </form>
    </div>
  );
}
