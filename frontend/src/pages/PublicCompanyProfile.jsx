import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Alert from "../ui/Alert";
import { api } from "../utils/api";

export default function PublicCompanyProfile() {
  const { userId } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await api.getPublicCompanyProfile(userId);
        if (!cancelled) setProfile(res.companyProfile);
      } catch (e) {
        if (!cancelled) setError(e.message || "Company not found.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-black dark:text-slate-100">
      <Navbar />
      <div className="mx-auto max-w-3xl px-4 py-10">
        {loading ? (
          <div className="h-64 animate-pulse rounded-3xl bg-slate-100 dark:bg-slate-900" />
        ) : error ? (
          <Alert tone="error">{error}</Alert>
        ) : profile ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center gap-4">
              {profile.logoUrl ? (
                <img src={profile.logoUrl} alt="" className="h-16 w-16 rounded-2xl object-cover" />
              ) : (
                <div className="grid h-16 w-16 place-items-center rounded-2xl bg-accent-600 text-xl font-extrabold text-white">
                  {profile.companyName?.[0]?.toUpperCase() || "•"}
                </div>
              )}
              <div>
                <h1 className="text-2xl font-extrabold">{profile.companyName}</h1>
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  {[profile.industry, profile.companySize, profile.location].filter(Boolean).join(" • ")}
                </div>
              </div>
            </div>
            {profile.about ? <p className="mt-4 text-sm leading-6 text-slate-700 dark:text-slate-300">{profile.about}</p> : null}
            {profile.culture ? (
              <div className="mt-4">
                <div className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Culture</div>
                <p className="mt-1 text-sm leading-6 text-slate-700 dark:text-slate-300">{profile.culture}</p>
              </div>
            ) : null}
            {profile.benefits?.length ? (
              <div className="mt-4">
                <div className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Benefits</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {profile.benefits.map((b) => (
                    <span key={b} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                      {b}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-3 text-sm">
              {profile.website ? <a href={profile.website} target="_blank" rel="noreferrer" className="text-accent-600 underline dark:text-accent-400">Website</a> : null}
              {profile.linkedin ? <a href={profile.linkedin} target="_blank" rel="noreferrer" className="text-accent-600 underline dark:text-accent-400">LinkedIn</a> : null}
              {profile.twitter ? <a href={profile.twitter} target="_blank" rel="noreferrer" className="text-accent-600 underline dark:text-accent-400">Twitter</a> : null}
            </div>
          </div>
        ) : null}
      </div>
      <Footer />
    </div>
  );
}
