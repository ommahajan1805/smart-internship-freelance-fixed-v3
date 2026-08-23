export default function Modal({ open, title, subtitle, children, onClose }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute inset-x-0 top-10 mx-auto w-[92%] max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-5 dark:border-slate-800">
          <div className="min-w-0">
            {subtitle ? (
              <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
                {subtitle}
              </div>
            ) : null}
            <h2 className="truncate text-xl font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl px-2 py-1 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            Close
          </button>
        </div>
        <div className="max-h-[70vh] overflow-auto p-5">{children}</div>
      </div>
    </div>
  );
}

