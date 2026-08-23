export default function LoadingScreen() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-black">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="animate-pulse rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950">
          <div className="h-4 w-44 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-3 h-8 w-96 max-w-full rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      </div>
    </div>
  );
}

