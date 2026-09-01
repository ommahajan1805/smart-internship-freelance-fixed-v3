import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../state/auth";
import Logo from "../components/Logo";

const ICONS = {
  dashboard: "M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm10 0h6V11h-6v9Zm0-16v5h6V4h-6Z",
  profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0",
  resume: "M7 3h7l4 4v14H7V3Zm7 0v4h4M9 12h6M9 15h6M9 9h2",
  ats: "M9 11.5 11 13.5 15.5 8.5M12 3l7 3v6c0 5-3.5 8.2-7 9-3.5-.8-7-4-7-9V6l7-3Z",
  career: "M12 3v3m0 12v3m9-9h-3M6 12H3m14.5-6.5-2 2m-9 9-2 2m0-13 2 2m9 9 2 2M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
  interview: "M8 10h.01M12 10h.01M16 10h.01M21 12c0 4-4 7-9 7a10 10 0 0 1-3-.4L3 20l1.3-4A7 7 0 0 1 3 12c0-4 4-7 9-7s9 3 9 7Z",
  recommended: "m12 3 2.6 5.6 6.2.6-4.6 4.2 1.3 6.1L12 16.7 6.5 19.5l1.3-6.1L3.2 9.2l6.2-.6L12 3Z",
  gap: "M4 19V9m6 10V5m6 14v-7m6 7V3",
  internships: "M4 8h16v11H4V8Zm4 0V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M4 12h16",
  projects: "M13 3 4 14h7l-1 7 9-11h-7l1-7Z",
  assessments: "M9 12.5 11 14.5 15.5 9.5M5 4h14v16H5V4Z",
  saved: "M6 3h12v18l-6-4-6 4V3Z",
  notifications: "M15 17H5l1.4-2.1A4 4 0 0 0 7 12.7V10a5 5 0 0 1 10 0v2.7c0 .8.2 1.5.6 2.2L19 17h-4Zm-5 2a2 2 0 0 0 4 0",
  chat: "M4 5h16v10H8l-4 4V5Z",
  listings: "M4 6h16M4 12h16M4 18h10",
  post: "M12 5v14M5 12h14",
  applicants: "M9 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-6 8a6 6 0 0 1 12 0M17 8a3 3 0 1 1 3 3m-1 5a5 5 0 0 1 3 4.5",
  settings:
    "M10.3 4.3c.3-1.7 2.9-1.7 3.2 0a1.7 1.7 0 0 0 2.5 1.1c1.5-.9 3.2.8 2.3 2.3a1.7 1.7 0 0 0 1.1 2.5c1.7.3 1.7 2.9 0 3.2a1.7 1.7 0 0 0-1.1 2.5c.9 1.5-.8 3.2-2.3 2.3a1.7 1.7 0 0 0-2.5 1.1c-.3 1.7-2.9 1.7-3.2 0a1.7 1.7 0 0 0-2.5-1.1c-1.5.9-3.2-.8-2.3-2.3a1.7 1.7 0 0 0-1.1-2.5c-1.7-.3-1.7-2.9 0-3.2a1.7 1.7 0 0 0 1.1-2.5c-.9-1.5.8-3.2 2.3-2.3.9.5 2.1.2 2.5-1.1ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  applications: "M4 6h16v14H4V6Zm0 0 8-3 8 3M8 12h8M8 16h5",
  proposals: "M9 12.5 11 14.5 15.5 9.5M7 3h10a2 2 0 0 1 2 2v14l-4-3-3 3-3-3-4 3V5a2 2 0 0 1 2-2Z",
  contracts: "M9 12.5 11 14.5 15.5 9.5M7 3h10v18l-5-3-5 3V3Z",
  portfolio: "M4 7h16v13H4V7Zm4 0V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M4 12h16",
  earnings: "M12 2v20M7 7h6.5a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6H17",
  talent: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.35-4.35",
  shortlist: "M9 12.5 11 14.5 15.5 9.5M7 3h10a2 2 0 0 1 2 2v14l-4-3-3 3-3-3-4 3V5a2 2 0 0 1 2-2Z",
  analytics: "M4 19V9m6 10V5m6 14v-7m6 7V3",
  opportunities: "M4 6h16M4 12h16M4 18h10",
};

function iconPathForLabel(label) {
  const l = label.toLowerCase();
  if (l.includes("dashboard")) return ICONS.dashboard;
  if (l.includes("profile")) return ICONS.profile;
  if (l.includes("resume")) return ICONS.resume;
  if (l.includes("ats")) return ICONS.ats;
  if (l.includes("interview")) return ICONS.interview;
  if (l.includes("career") || l.includes("assistant")) return ICONS.career;
  if (l.includes("recommended")) return ICONS.recommended;
  if (l.includes("talent")) return ICONS.talent;
  if (l.includes("shortlist")) return ICONS.shortlist;
  if (l.includes("analytics")) return ICONS.analytics;
  if (l.includes("opportunit")) return ICONS.opportunities;
  if (l.includes("proposal")) return ICONS.proposals;
  if (l.includes("contract")) return ICONS.contracts;
  if (l.includes("portfolio")) return ICONS.portfolio;
  if (l.includes("earning")) return ICONS.earnings;
  if (l.includes("skill")) return ICONS.gap;
  if (l.includes("internship")) return ICONS.internships;
  if (l.includes("freelance") || l.includes("find projects") || l === "projects") return ICONS.projects;
  if (l.includes("assessment")) return ICONS.assessments;
  if (l.includes("saved") || l.includes("bookmark")) return ICONS.saved;
  if (l.includes("notification")) return ICONS.notifications;
  if (l.includes("chat") || l.includes("message")) return ICONS.chat;
  if (l.includes("listing")) return ICONS.listings;
  if (l.includes("post")) return ICONS.post;
  if (l.includes("applicant") || l.includes("bid")) return ICONS.applicants;
  if (l.includes("setting")) return ICONS.settings;
  if (l.includes("application")) return ICONS.applications;
  if (l.includes("project")) return ICONS.projects;
  return ICONS.dashboard;
}

function NavIcon({ label }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 shrink-0" aria-hidden>
      <path d={iconPathForLabel(label)} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SideLink({ to, children }) {
  const location = useLocation();
  const [toPath, toQuery] = to.split("?");
  const toParams = new URLSearchParams(toQuery || "");
  const hereParams = new URLSearchParams(location.search);
  const isActive =
    location.pathname === toPath &&
    (toQuery
      ? [...toParams.entries()].every(([k, v]) => hereParams.get(k) === v)
      : !location.search);

  return (
    <NavLink
      to={to}
      className={
        "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition " +
        (isActive
          ? "bg-accent-600 text-white shadow-sm shadow-accent-600/20"
          : "text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-950 dark:hover:text-white")
      }
    >
      <NavIcon label={children} />
      {children}
    </NavLink>
  );
}

export default function DashboardLayout({ title, links }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-black dark:text-slate-100">
      <div className="border-b border-slate-200 bg-white/80 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <Logo size="sm" withText={false} />
            <div className="hidden h-8 w-px shrink-0 bg-slate-200 dark:bg-slate-800 sm:block" />
            {user?.studentProfile?.avatarUrl ? (
              <img
                src={user.studentProfile.avatarUrl}
                alt=""
                className="h-10 w-10 shrink-0 rounded-2xl border border-slate-200 object-cover dark:border-slate-800"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-accent-600 text-sm font-extrabold text-white shadow-sm shadow-accent-600/30">
                {user?.name?.[0]?.toUpperCase() || "•"}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="hidden truncate text-xs font-semibold uppercase tracking-wide text-accent-600 dark:text-accent-400 sm:block">
                {title}
              </div>
              <div className="truncate text-base font-bold sm:text-lg">{user?.name}</div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setSidebarOpen((s) => !s)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900 sm:px-3 sm:py-2 sm:text-sm md:hidden"
            >
              Menu
            </button>
            <button
              onClick={() => nav("/")}
              className="hidden rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900 sm:inline-flex"
            >
              Home
            </button>
            <button
              onClick={logout}
              className="rounded-xl bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 sm:px-3 sm:py-2 sm:text-sm"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6 md:grid-cols-[260px_1fr]">
        <aside
          className={
            "rounded-3xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-950 " +
            (sidebarOpen ? "block" : "hidden md:block")
          }
        >
          <div className="rounded-2xl bg-slate-100 p-2 dark:bg-slate-900">
            <div className="space-y-0.5">
              {links.map((l) => (
                <SideLink key={l.to} to={l.to}>
                  {l.label}
                </SideLink>
              ))}
            </div>
          </div>
          <div className="mt-3 rounded-2xl border border-slate-200 p-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
            Role: <span className="font-semibold capitalize text-accent-600 dark:text-accent-400">{user?.role}</span>
          </div>
        </aside>

        <main className="min-w-0 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
