import { useEffect, useState } from "react";
import Alert from "../../../ui/Alert";
import { Field, Input, PrimaryButton, Textarea } from "../../../ui/Form";
import { api } from "../../../utils/api";

const EMPTY = { companyName: "", website: "", industry: "", location: "", about: "" };

export default function CompanyProfile() {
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

  return (
    <div>
      <h2 className="text-xl font-bold">Company profile</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Shown to candidates when they view your listings.
      </p>

      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}
      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      <form onSubmit={save} className="mt-5 grid gap-3 md:grid-cols-2">
        <Field label="Company name">
          <Input value={profile.companyName} onChange={(e) => set("companyName", e.target.value)} required />
        </Field>
        <Field label="Website">
          <Input value={profile.website} onChange={(e) => set("website", e.target.value)} placeholder="https://..." />
        </Field>
        <Field label="Industry">
          <Input value={profile.industry} onChange={(e) => set("industry", e.target.value)} placeholder="SaaS, Fintech…" />
        </Field>
        <Field label="Location">
          <Input value={profile.location} onChange={(e) => set("location", e.target.value)} placeholder="Bengaluru" />
        </Field>
        <div className="md:col-span-2">
          <Field label="About">
            <Textarea value={profile.about} onChange={(e) => set("about", e.target.value)} rows={5} />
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
