import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../state/auth";
import { useTheme } from "../state/theme";
import Logo from "./Logo";

export default function Navbar() {
  const { user, isAuthed, logout } = useAuth();
  const nav = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const dashPath =
    user?.role === "student"
      ? "/student"
      : user?.role === "freelancer"
      ? "/freelancer"
      : user?.role === "company"
      ? "/company"
      : "/admin";

  return (
    <div className="sticky top-0 z-40 border-b border-slate-200 bg-white/70 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/60">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Logo size="md" withTagline to="/" />

        <div className="hidden items-center gap-2 md:flex">
          <button
            onClick={() =>
              window.dispatchEvent(
                new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true })
              )
            }
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-500 shadow-sm hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400 dark:hover:bg-slate-900"
            title="Quick search (⌘K)"
          >
            <span>Search…</span>
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-500 dark:bg-slate-900 dark:text-slate-400">
              ⌘K
            </span>
          </button>
          <NavLink
            to="/"
            className={({ isActive }) =>
              "rounded-xl px-3 py-2 text-sm font-semibold " +
              (isActive
                ? "bg-accent-50 text-accent-700 dark:bg-accent-950/40 dark:text-accent-300"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white")
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/#features"
            className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            Features
          </NavLink>
          <button
            onClick={toggleTheme}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
            title="Toggle theme"
          >
            {theme === "dark" ? "Light" : "Dark"}
          </button>
          {isAuthed ? (
            <button
              onClick={() => nav(dashPath)}
              className="rounded-xl bg-accent-600 px-3 py-2 text-sm font-semibold text-white shadow-sm shadow-accent-600/20 hover:bg-accent-500"
            >
              Dashboard
            </button>
          ) : (
            <>
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  "rounded-xl px-3 py-2 text-sm font-semibold " +
                  (isActive
                    ? "bg-accent-50 text-accent-700 dark:bg-accent-950/40 dark:text-accent-300"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white")
                }
              >
                Login
              </NavLink>
              <NavLink
                to="/signup"
                className="rounded-xl bg-accent-600 px-3 py-2 text-sm font-semibold text-white shadow-sm shadow-accent-600/20 hover:opacity-95"
              >
                Sign up
              </NavLink>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <button
            onClick={toggleTheme}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
          >
            {theme === "dark" ? "Light" : "Dark"}
          </button>
          {isAuthed ? (
            <>
              <button
                onClick={() => nav(dashPath)}
                className="rounded-xl bg-accent-600 px-3 py-2 text-sm font-semibold text-white hover:bg-accent-500"
              >
                Dashboard
              </button>
              <button
                onClick={logout}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800 dark:border-slate-800 dark:text-slate-200"
              >
                Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-xl bg-accent-600 px-3 py-2 text-sm font-semibold text-white shadow-sm"
            >
              Login
            </Link>
          )}
        </div>
      </div>

      {isAuthed ? (
        <div className="mx-auto max-w-6xl px-4 pb-3 text-xs text-slate-500 dark:text-slate-400">
          Signed in as <span className="font-semibold">{user?.name}</span> ({user?.role})
          <button
            onClick={logout}
            className="ml-3 rounded-lg px-2 py-1 font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            Logout
          </button>
        </div>
      ) : null}
    </div>
  );
}
