import { useEffect, useState } from "react";
import Alert from "../../../ui/Alert";
import { api } from "../../../utils/api";

function GapBar({ skill, count, max, listings }) {
  const pct = max > 0 ? Math.max(8, Math.round((count / max) * 100)) : 8;
  return (
    <div className="group relative">
      <div className="mb-1 flex items-center justify-between text-sm">
        <span className="font-semibold capitalize">{skill}</span>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          asked for in {count} listing{count === 1 ? "" : "s"}
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-900">
        <div
          className="h-full rounded-full bg-accent-500 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      {listings?.length ? (
        <div className="pointer-events-none absolute left-0 top-full z-10 mt-1 hidden w-72 rounded-xl border border-slate-200 bg-white p-2 text-xs shadow-lg group-hover:block dark:border-slate-800 dark:bg-slate-950">
          <div className="font-semibold text-slate-500 dark:text-slate-400">Seen in:</div>
          <ul className="mt-1 list-inside list-disc">
            {listings.map((l, i) => (
              <li key={i} className="truncate">{l}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function MatchRing({ percent }) {
  const color =
    percent >= 70 ? "text-emerald-500" : percent >= 40 ? "text-amber-500" : "text-rose-500";
  return (
    <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-current text-xs font-bold ${color}`}>
      {percent}%
    </div>
  );
}

export default function StudentSkillGap() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await api.getSkillGap();
        if (!cancelled) setData(res);
      } catch (e) {
        if (!cancelled) setError(e.message || "Failed to load skill gap analysis.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const maxCount = data?.topGaps?.[0]?.count || 0;

  return (
    <div>
      <h2 className="text-xl font-bold">Skill Gap Analyzer</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Scans every open internship and freelance listing, compares them to your profile skills,
        and tells you exactly what to learn next to unlock the most opportunities.
      </p>

      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      {loading ? (
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <div className="h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
          <div className="h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
        </div>
      ) : data ? (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">
              Top skills to learn ({data.totalListingsAnalyzed} listings analyzed)
            </div>
            <div className="mt-4 space-y-4">
              {data.topGaps.length === 0 ? (
                <Alert>
                  No gaps found — your profile already covers what's being asked for, or add more
                  skills to your profile for a sharper analysis.
                </Alert>
              ) : (
                data.topGaps.map((g) => (
                  <GapBar key={g.skill} skill={g.skill} count={g.count} max={maxCount} listings={g.listings} />
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">
              Closest matches for you right now
            </div>
            <div className="mt-4 space-y-3">
              {data.breakdown.slice(0, 8).map((b) => (
                <div
                  key={`${b.kind}-${b._id}`}
                  className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                >
                  <MatchRing percent={b.matchPercent} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold">{b.title}</div>
                    <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {b.companyName} • {b.kind === "internship" ? "Internship" : "Freelance project"}
                    </div>
                    {b.missing.length ? (
                      <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        Missing: <span className="font-semibold">{b.missing.join(", ")}</span>
                      </div>
                    ) : (
                      <div className="mt-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        You match every required skill!
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
