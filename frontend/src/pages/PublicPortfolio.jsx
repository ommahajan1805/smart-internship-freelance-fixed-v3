import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Alert from "../ui/Alert";
import { api } from "../utils/api";

export default function PublicPortfolio() {
  const { userId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await api.getPublicPortfolio(userId);
        if (!cancelled) setData(res);
      } catch (e) {
        if (!cancelled) setError(e.message || "Portfolio not found.");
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
      <div className="mx-auto max-w-5xl px-4 py-10">
        {loading ? (
          <div className="h-64 animate-pulse rounded-3xl bg-slate-100 dark:bg-slate-900" />
        ) : error ? (
          <Alert tone="error">{error}</Alert>
        ) : data ? (
          <>
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center gap-4">
                {data.user.avatarUrl ? (
                  <img src={data.user.avatarUrl} alt="" className="h-16 w-16 rounded-2xl object-cover" />
                ) : (
                  <div className="grid h-16 w-16 place-items-center rounded-2xl bg-accent-600 text-xl font-extrabold text-white">
                    {data.user.name?.[0]?.toUpperCase() || "•"}
                  </div>
                )}
                <div>
                  <h1 className="text-2xl font-extrabold">{data.user.name}</h1>
                  {data.user.headline ? <div className="text-sm text-slate-600 dark:text-slate-400">{data.user.headline}</div> : null}
                  {data.user.location ? <div className="text-xs text-slate-500 dark:text-slate-500">{data.user.location}</div> : null}
                </div>
              </div>
              {data.user.about ? <p className="mt-4 text-sm leading-6 text-slate-700 dark:text-slate-300">{data.user.about}</p> : null}
              {data.user.skills?.length ? (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {data.user.skills.map((s) => (
                    <span key={s} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                      {s}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-3 text-sm">
                {data.user.website ? <a href={data.user.website} target="_blank" rel="noreferrer" className="text-accent-600 underline dark:text-accent-400">Website</a> : null}
                {data.user.github ? <a href={data.user.github} target="_blank" rel="noreferrer" className="text-accent-600 underline dark:text-accent-400">GitHub</a> : null}
                {data.user.linkedin ? <a href={data.user.linkedin} target="_blank" rel="noreferrer" className="text-accent-600 underline dark:text-accent-400">LinkedIn</a> : null}
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {data.items.length === 0 ? (
                <Alert>No portfolio projects published yet.</Alert>
              ) : (
                data.items.map((item) => (
                  <div
                    key={item._id}
                    className={
                      "overflow-hidden rounded-2xl border bg-white p-4 shadow-sm dark:bg-slate-950 " +
                      (item.highlighted ? "border-accent-300 dark:border-accent-700" : "border-slate-200 dark:border-slate-800")
                    }
                  >
                    {item.screenshots?.[0] ? (
                      <img src={item.screenshots[0]} alt="" className="mb-3 h-40 w-full rounded-xl object-cover" />
                    ) : null}
                    <div className="text-lg font-bold">{item.title}</div>
                    {item.category ? <div className="text-xs text-slate-500 dark:text-slate-400">{item.category}</div> : null}
                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{item.description}</p>
                    {item.problem ? (
                      <div className="mt-2 text-sm">
                        <span className="font-semibold">Problem: </span>
                        {item.problem}
                      </div>
                    ) : null}
                    {item.solution ? (
                      <div className="mt-1 text-sm">
                        <span className="font-semibold">Solution: </span>
                        {item.solution}
                      </div>
                    ) : null}
                    {item.results ? (
                      <div className="mt-1 text-sm text-emerald-700 dark:text-emerald-400">
                        <span className="font-semibold">Results: </span>
                        {item.results}
                      </div>
                    ) : null}
                    {item.technologies?.length ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {item.technologies.map((t) => (
                          <span key={t} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                            {t}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    <div className="mt-3 flex gap-3 text-sm">
                      {item.githubUrl ? <a href={item.githubUrl} target="_blank" rel="noreferrer" className="text-accent-600 underline dark:text-accent-400">GitHub</a> : null}
                      {item.liveUrl ? <a href={item.liveUrl} target="_blank" rel="noreferrer" className="text-accent-600 underline dark:text-accent-400">Live demo</a> : null}
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        ) : null}
      </div>
      <Footer />
    </div>
  );
}
