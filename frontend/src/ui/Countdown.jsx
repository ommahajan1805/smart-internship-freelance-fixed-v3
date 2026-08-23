import { useEffect, useMemo, useState } from "react";

function format(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  return { days, hours, mins };
}

export default function Countdown({ deadlineAt }) {
  const target = useMemo(() => (deadlineAt ? new Date(deadlineAt).getTime() : 0), [deadlineAt]);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!target) return;
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, [target]);

  if (!deadlineAt || !target) return null;
  const ms = target - now;
  if (ms <= 0) {
    return (
      <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200">
        Deadline passed
      </span>
    );
  }

  const { days, hours, mins } = format(ms);
  return (
    <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/40 dark:text-amber-200">
      Ends in {days}d {hours}h {mins}m
    </span>
  );
}

