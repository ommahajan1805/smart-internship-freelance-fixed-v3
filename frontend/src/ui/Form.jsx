export function Field({ label, children, hint }) {
  return (
    <label className="block">
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
          {label}
        </div>
        {hint ? (
          <div className="text-xs text-slate-500 dark:text-slate-400">{hint}</div>
        ) : null}
      </div>
      {children}
    </label>
  );
}

export function Input(props) {
  return (
    <input
      {...props}
      className={
        "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-accent-500 dark:focus:ring-accent-500/20 " +
        (props.className || "")
      }
    />
  );
}

export function Textarea(props) {
  return (
    <textarea
      {...props}
      className={
        "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-accent-500 dark:focus:ring-accent-500/20 " +
        (props.className || "")
      }
    />
  );
}

export function PrimaryButton({ children, ...props }) {
  return (
    <button
      {...props}
      className={
        "rounded-xl bg-gradient-to-b from-accent-500 to-accent-600 px-3 py-2 text-sm font-semibold text-white shadow-md shadow-accent-600/25 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-accent-600/35 active:translate-y-0 active:shadow-sm disabled:cursor-not-allowed disabled:translate-y-0 disabled:opacity-60 disabled:shadow-none dark:from-accent-400 dark:to-accent-500 " +
        (props.className || "")
      }
    >
      {children}
    </button>
  );
}

export function SecondaryButton({ children, ...props }) {
  return (
    <button
      {...props}
      className={
        "rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-accent-200 hover:bg-accent-50 hover:shadow-md active:translate-y-0 disabled:cursor-not-allowed disabled:translate-y-0 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-accent-900/50 dark:hover:bg-accent-950/30 " +
        (props.className || "")
      }
    >
      {children}
    </button>
  );
}
