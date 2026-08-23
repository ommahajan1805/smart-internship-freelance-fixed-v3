import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../state/auth";
import { useTheme } from "../state/theme";
import { api } from "../utils/api";

function useDebounced(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function CommandPalette() {
  const nav = useNavigate();
  const { isAuthed, user, logout } = useAuth();
  const { toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState({ internships: [], projects: [] });
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const debouncedQuery = useDebounced(query, 250);

  const dashPath =
    user?.role === "student"
      ? "/student"
      : user?.role === "freelancer"
      ? "/freelancer"
      : user?.role === "company"
      ? "/company"
      : "/admin";

  const staticCommands = useMemo(() => {
    const cmds = [
      { id: "home", label: "Go to Home", hint: "Page", run: () => nav("/") },
      { id: "theme", label: "Toggle dark / light theme", hint: "Appearance", run: () => toggleTheme() },
    ];
    if (isAuthed) {
      cmds.push({ id: "dash", label: "Go to my Dashboard", hint: "Page", run: () => nav(dashPath) });
      if (user?.role === "student") {
        cmds.push(
          { id: "profile", label: "My profile", hint: "Student", run: () => nav("/student/profile") },
          { id: "resumes", label: "My resumes", hint: "Student", run: () => nav("/student/resumes") },
          { id: "ats", label: "ATS Resume Checker", hint: "Student", run: () => nav("/student/ats-checker") },
          { id: "career", label: "AI Career Assistant", hint: "Student", run: () => nav("/student/career-assistant") },
          { id: "recommended", label: "Recommended for you", hint: "Student", run: () => nav("/student/recommended") },
          { id: "skillgap", label: "Skill Gap Analyzer", hint: "Student", run: () => nav("/student/skill-gap") },
          { id: "internships", label: "Browse internships", hint: "Student", run: () => nav("/student/internships") },
          { id: "projects", label: "Browse freelance projects", hint: "Student", run: () => nav("/student/projects") },
          { id: "assessments", label: "Assessments", hint: "Student", run: () => nav("/student/assessments") },
          { id: "bookmarks", label: "Saved / bookmarks", hint: "Student", run: () => nav("/student/bookmarks") },
          { id: "chat", label: "Chat", hint: "Student", run: () => nav("/student/chat") }
        );
      }
      if (user?.role === "freelancer") {
        cmds.push(
          { id: "f-profile", label: "My profile", hint: "Freelancer", run: () => nav("/freelancer/profile") },
          { id: "f-resumes", label: "My resumes", hint: "Freelancer", run: () => nav("/freelancer/resumes") },
          { id: "f-ats", label: "ATS Resume Checker", hint: "Freelancer", run: () => nav("/freelancer/ats-checker") },
          { id: "f-career", label: "AI Career Assistant", hint: "Freelancer", run: () => nav("/freelancer/career-assistant") },
          { id: "f-recommended", label: "Recommended for you", hint: "Freelancer", run: () => nav("/freelancer/recommended") },
          { id: "f-skillgap", label: "Skill Gap Analyzer", hint: "Freelancer", run: () => nav("/freelancer/skill-gap") },
          { id: "f-projects", label: "Browse freelance projects", hint: "Freelancer", run: () => nav("/freelancer/projects") },
          { id: "f-assessments", label: "Assessments", hint: "Freelancer", run: () => nav("/freelancer/assessments") },
          { id: "f-bookmarks", label: "Saved / bookmarks", hint: "Freelancer", run: () => nav("/freelancer/bookmarks") },
          { id: "f-chat", label: "Chat", hint: "Freelancer", run: () => nav("/freelancer/chat") }
        );
      }
      if (user?.role === "company") {
        cmds.push(
          { id: "cprofile", label: "Company profile", hint: "Company", run: () => nav("/company/profile") },
          { id: "post", label: "Post a new listing", hint: "Company", run: () => nav("/company/post") },
          { id: "listings", label: "My listings", hint: "Company", run: () => nav("/company/listings") },
          { id: "applicants", label: "View applicants", hint: "Company", run: () => nav("/company/applicants") },
          { id: "cchat", label: "Chat", hint: "Company", run: () => nav("/company/chat") }
        );
      }
      cmds.push({ id: "logout", label: "Log out", hint: "Account", run: () => logout() });
    } else {
      cmds.push(
        { id: "login", label: "Log in", hint: "Account", run: () => nav("/login") },
        { id: "signup", label: "Sign up", hint: "Account", run: () => nav("/signup") }
      );
    }
    return cmds;
  }, [isAuthed, user, nav, toggleTheme, logout, dashPath]);

  useEffect(() => {
    function onKeyDown(e) {
      const isK = e.key?.toLowerCase() === "k";
      if ((e.metaKey || e.ctrlKey) && isK) {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    let cancelled = false;
    async function search() {
      const q = debouncedQuery.trim();
      if (q.length < 2) {
        setResults({ internships: [], projects: [] });
        return;
      }
      try {
        const [ints, projs] = await Promise.all([
          api.listInternships({ q }),
          api.listProjects({ q }),
        ]);
        if (!cancelled) {
          setResults({
            internships: (ints.items || []).slice(0, 5),
            projects: (projs.items || []).slice(0, 5),
          });
        }
      } catch {
        if (!cancelled) setResults({ internships: [], projects: [] });
      }
    }
    search();
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return staticCommands;
    return staticCommands.filter((c) => c.label.toLowerCase().includes(q));
  }, [query, staticCommands]);

  const flatItems = useMemo(() => {
    const items = [];
    filteredCommands.forEach((c) => items.push({ type: "command", ...c }));
    const projectsPath = user?.role === "freelancer" ? "/freelancer/projects" : "/student/projects";
    results.internships.forEach((it) =>
      items.push({
        type: "internship",
        id: it._id,
        label: it.title,
        hint: it.companyName,
        run: () => nav(isAuthed ? "/student/internships" : "/login"),
      })
    );
    results.projects.forEach((p) =>
      items.push({
        type: "project",
        id: p._id,
        label: p.title,
        hint: p.clientName,
        run: () => nav(isAuthed ? projectsPath : "/login"),
      })
    );
    return items;
  }, [filteredCommands, results, nav, isAuthed, user]);

  const close = useCallback(() => setOpen(false), []);

  function onKeyDownInput(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, flatItems.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = flatItems[activeIndex];
      if (item) {
        item.run();
        close();
      }
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100]">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={close} />
      <div className="absolute inset-x-0 top-16 mx-auto w-[92%] max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <span className="text-slate-400">⌘K</span>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={onKeyDownInput}
            placeholder="Search internships, projects, or jump to a page…"
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400 dark:text-slate-100"
          />
          <button
            onClick={close}
            className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900"
          >
            Esc
          </button>
        </div>
        <div className="max-h-[60vh] overflow-auto p-2">
          {flatItems.length === 0 ? (
            <div className="px-3 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No matches. Try a skill, role, or company name.
            </div>
          ) : (
            flatItems.map((item, i) => (
              <button
                key={`${item.type}-${item.id || item.label}`}
                onClick={() => {
                  item.run();
                  close();
                }}
                onMouseEnter={() => setActiveIndex(i)}
                className={
                  "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm " +
                  (i === activeIndex
                    ? "bg-slate-100 dark:bg-slate-900"
                    : "hover:bg-slate-50 dark:hover:bg-slate-900/60")
                }
              >
                <span className="truncate font-medium">{item.label}</span>
                <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                  {item.type === "command" ? item.hint : item.type === "internship" ? "Internship" : "Project"}
                </span>
              </button>
            ))
          )}
        </div>
        <div className="border-t border-slate-200 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
          ↑↓ to navigate • Enter to select • Esc to close
        </div>
      </div>
    </div>
  );
}
