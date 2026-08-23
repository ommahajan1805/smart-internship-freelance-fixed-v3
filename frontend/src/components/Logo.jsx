import { Link } from "react-router-dom";

const SIZES = {
  sm: { box: 28, text: "text-sm", sub: false },
  md: { box: 36, text: "text-base", sub: true },
  lg: { box: 52, text: "text-xl", sub: true },
};

/**
 * Smart Hub brand mark: three connected nodes tracing an ascending path
 * (career growth / marketplace connections) inside a rounded badge.
 */
function Mark({ box }) {
  return (
    <svg
      width={box}
      height={box}
      viewBox="0 0 40 40"
      fill="none"
      role="img"
      aria-label="Smart Hub"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="sh-badge" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1c355f" />
          <stop offset="1" stopColor="#4f46e5" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#sh-badge)" />
      <path
        d="M10.5 25.5 17 19l5 4 7.5-9"
        stroke="white"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.95"
      />
      <path d="M24.5 12.5H29.5V17.5" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="10.5" cy="25.5" r="2.1" fill="white" />
      <circle cx="17" cy="19" r="2.1" fill="white" />
      <circle cx="22" cy="23" r="2.1" fill="#a5b4fc" />
    </svg>
  );
}

/**
 * Central Smart Hub logo. Renders the mark alone, or the mark with a
 * wordmark, at a fixed set of sizes so every surface (navbar, dashboard
 * header, auth pages) stays visually consistent.
 *
 * @param {"sm"|"md"|"lg"} size
 * @param {boolean} withText - show the "Smart Hub" wordmark next to the mark
 * @param {boolean} withTagline - show the "Internships + Freelance" subline (only with withText, size lg/md)
 * @param {string} to - route to link to; pass null to render a non-link <div>
 */
export default function Logo({ size = "md", withText = true, withTagline = false, to = "/", className = "" }) {
  const cfg = SIZES[size] || SIZES.md;
  const content = (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <Mark box={cfg.box} />
      {withText ? (
        <div className="min-w-0 leading-tight">
          <div className={`font-extrabold tracking-tight text-slate-900 dark:text-white ${cfg.text}`}>
            Smart Hub
          </div>
          {withTagline && cfg.sub ? (
            <div className="hidden truncate text-xs text-slate-500 dark:text-slate-400 sm:block">
              Internships + Freelance
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );

  if (!to) return content;
  return (
    <Link to={to} aria-label="Smart Hub home" className="inline-flex items-center">
      {content}
    </Link>
  );
}
