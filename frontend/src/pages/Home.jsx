import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Alert from "../ui/Alert";
import { api } from "../utils/api";
import { useAuth } from "../state/auth";
import { Field, Input, PrimaryButton, Textarea } from "../ui/Form";
import iconInternship from "../assets/icon-internship.svg";
import iconFreelance from "../assets/icon-freelance.svg";
import Modal from "../ui/Modal";

const heroCelebrate = "/photos/hero-celebrate.jpg";

const COLLAGE = [
  { src: "/photos/team-laptops.jpg", caption: "Build your profile with your crew", rotate: "-rotate-2" },
  { src: "/photos/coding-group.jpg", caption: "Ship real projects", rotate: "rotate-2" },
  { src: "/photos/brainstorm.jpg", caption: "Plan your next move", rotate: "-rotate-1" },
  { src: "/photos/handshake.jpg", caption: "Seal the deal", rotate: "rotate-3" },
  { src: "/photos/mentoring.jpg", caption: "Get guidance that sticks", rotate: "-rotate-2" },
  { src: "/photos/workspace.jpg", caption: "Work from anywhere", rotate: "rotate-1" },
  { src: "/photos/focused-coders.jpg", caption: "Lock in and grind", rotate: "-rotate-3" },
];

const FEATURES = [
  {
    title: "Smart Profile",
    description: "Education, experience, projects, and certifications in one place — it powers every match score and recommendation you get.",
    icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0",
    gradient: "from-accent-500 to-indigo-600",
    path: "profile",
    plan: "free",
  },
  {
    title: "Resume Builder",
    description: "Generate a polished resume from your profile, pick a template, reorder sections, and export to PDF instantly.",
    icon: "M7 3h7l4 4v14H7V3Zm7 0v4h4M9 12h6M9 15h6M9 9h2",
    gradient: "from-fuchsia-500 to-accent-600",
    path: "resumes",
    plan: "free",
  },
  {
    title: "ATS Resume Checker",
    description: "Upload any resume and a job description to get a real compatibility score, missing keywords, and concrete fixes.",
    icon: "M9 11.5 11 13.5 15.5 8.5M12 3l7 3v6c0 5-3.5 8.2-7 9-3.5-.8-7-4-7-9V6l7-3Z",
    gradient: "from-emerald-500 to-teal-600",
    path: "ats-checker",
    plan: "free",
  },
  {
    title: "AI Career Assistant",
    description: "Cover letters, a career roadmap grounded in real skill demand, LinkedIn feedback, and resume suggestions — all from your real data.",
    icon: "M12 3v3m0 12v3m9-9h-3M6 12H3m14.5-6.5-2 2m-9 9-2 2m0-13 2 2m9 9 2 2M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
    gradient: "from-amber-500 to-orange-600",
    path: "career-assistant",
    plan: "pro",
  },
  {
    title: "Mock Interview",
    description: "Practice with an AI interviewer that asks one question at a time and gives STAR-format feedback on every answer.",
    icon: "M8 10h.01M12 10h.01M16 10h.01M21 12c0 4-4 7-9 7a10 10 0 0 1-3-.4L3 20l1.3-4A7 7 0 0 1 3 12c0-4 4-7 9-7s9 3 9 7Z",
    gradient: "from-sky-500 to-blue-600",
    path: "career-assistant",
    plan: "pro",
  },
  {
    title: "Skill Gap Analyzer",
    description: "See exactly which in-demand skills you're missing, ranked by how many open listings ask for them.",
    icon: "M4 19V9m6 10V5m6 14v-7m6 7V3",
    gradient: "from-rose-500 to-pink-600",
    path: "skill-gap",
    plan: "pro",
  },
];

function Badge({ children }) {
  return (
    <span className="inline-flex items-center rounded-full border border-slate-200 bg-white/60 px-2 py-0.5 text-xs font-medium text-slate-700 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-200">
      {children}
    </span>
  );
}

function Card({
  title,
  subtitle,
  metaLeft,
  metaRight,
  skills,
  description,
  actionLabel,
  onAction,
  onDetails,
  onMessage,
  iconSrc,
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-accent-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-950 dark:hover:border-accent-800">
      <div className="absolute inset-x-0 top-0 h-1 bg-accent-500/0 transition group-hover:bg-accent-500" />
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 gap-3">
          {iconSrc ? (
            <img
              src={iconSrc}
              alt=""
              className="h-11 w-11 shrink-0 rounded-2xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-black"
            />
          ) : null}
          <div className="min-w-0">
          <button
            type="button"
            onClick={onDetails}
            className="block w-full text-left"
            title="View details"
          >
            <h3 className="truncate text-lg font-semibold text-slate-900 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-500 dark:text-slate-100 dark:decoration-slate-700 dark:hover:decoration-slate-400">
              {title}
            </h3>
          </button>
          <p className="truncate text-sm text-slate-600 dark:text-slate-400">
            {subtitle}
          </p>
          </div>
        </div>
        {actionLabel ? (
          <button
            onClick={onAction}
            className="shrink-0 rounded-xl bg-accent-600 px-3 py-2 text-sm font-semibold text-white shadow-sm shadow-accent-600/20 transition hover:bg-accent-500"
          >
            {actionLabel}
          </button>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {metaLeft ? <Badge>{metaLeft}</Badge> : null}
        {metaRight ? <Badge>{metaRight}</Badge> : null}
        {skills ? <Badge>{skills}</Badge> : null}
      </div>

      <p className="mt-4 line-clamp-4 text-sm leading-6 text-slate-700 dark:text-slate-300">
        {description}
      </p>

      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onDetails}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
        >
          View details
        </button>
        <div className="flex items-center gap-2">
          {onMessage ? (
            <button
              type="button"
              onClick={onMessage}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              Message
            </button>
          ) : null}
          <div className="hidden text-xs text-slate-500 dark:text-slate-400 md:block">Opens full description</div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { isAuthed, user } = useAuth();
  const nav = useNavigate();
  const [tab, setTab] = useState("internships");
  const [q, setQ] = useState("");
  const [mode, setMode] = useState("");

  const [internships, setInternships] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [open, setOpen] = useState(false);
  const [openDetails, setOpenDetails] = useState(false);
  const [activeKind, setActiveKind] = useState("internship");
  const [activeItem, setActiveItem] = useState(null);
  const [message, setMessage] = useState("");
  const [portfolio, setPortfolio] = useState("");
  const [amount, setAmount] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const items = useMemo(() => (tab === "internships" ? internships : projects), [tab, internships, projects]);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [i, p] = await Promise.all([
        api.listInternships({ q: q || undefined, mode: tab === "internships" ? mode || undefined : undefined }),
        api.listProjects({ q: q || undefined }),
      ]);
      setInternships(i.items || []);
      setProjects(p.items || []);
    } catch (e) {
      setError(e.message || "Failed to load.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openAction(kind, item) {
    setActiveKind(kind);
    setActiveItem(item);
    setMessage("");
    setPortfolio("");
    setAmount(0);
    setOpen(true);
  }

  function openDetailsModal(kind, item) {
    setActiveKind(kind);
    setActiveItem(item);
    setOpenDetails(true);
  }

  async function messageCompany(kind, item) {
    try {
      if (!isAuthed) return nav("/login");
      if (kind === "internship" && user.role !== "student") {
        throw new Error("Only students can message companies about internships.");
      }
      if (kind === "project" && !["student", "freelancer"].includes(user.role)) {
        throw new Error("Only students or freelancers can message companies about projects.");
      }
      const res = await api.createChatThread({
        companyId: String(item.companyId),
        subject: item.title,
        internshipId: kind === "internship" ? String(item._id) : "",
        projectId: kind === "project" ? String(item._id) : "",
      });
      const chatPath = user.role === "freelancer" ? "/freelancer/chat" : "/student/chat";
      nav(`${chatPath}?threadId=${res.thread._id}`);
    } catch (e) {
      setToast(e.message || "Failed to start chat.");
      setTimeout(() => setToast(""), 4500);
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (!activeItem) return;
    setSubmitting(true);
    try {
      if (!isAuthed) throw new Error("Please login first.");
      if (activeKind === "internship" && user.role !== "student") {
        throw new Error("Only students can apply to internships.");
      }
      if (activeKind === "project" && !["student", "freelancer"].includes(user.role)) {
        throw new Error("Only students or freelancers can bid on projects.");
      }
      if (activeKind === "internship") {
        await api.applyInternship(activeItem._id, { message, portfolio });
        setToast("Application submitted.");
      } else {
        await api.bidProject(activeItem._id, { amount: Number(amount), message });
        setToast("Bid submitted.");
      }
      setOpen(false);
      setTimeout(() => setToast(""), 3500);
    } catch (e2) {
      setToast(e2.message || "Failed.");
      setTimeout(() => setToast(""), 4500);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-black dark:text-slate-100">
      <Navbar />

      <section className="relative overflow-hidden border-b border-brand-800 bg-brand-900">
        <img
          src={heroCelebrate}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-70"
          loading="eager"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-950/80 via-brand-900/70 to-brand-900" />
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-accent-500 via-fuchsia-500 to-accent-600" />
        <div className="relative mx-auto max-w-3xl px-4 py-20 text-center md:py-28">
          <div className="animate-fade-in-up inline-flex items-center gap-2 rounded-full border border-brand-700 bg-brand-800/80 px-3 py-1 text-xs font-semibold text-slate-300 backdrop-blur-sm">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-accent-400" />
            Your whole career toolkit, in one place
          </div>
          <h1 className="animate-fade-in-up mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl" style={{ animationDelay: "80ms" }}>
            Find the role.
            <br />
            Build the resume.
            <br />
            <span className="bg-gradient-to-r from-accent-400 via-accent-300 to-fuchsia-400 bg-clip-text text-transparent">Land the offer.</span>
          </h1>
          <p className="animate-fade-in-up mx-auto mt-5 max-w-xl text-base leading-7 text-slate-400" style={{ animationDelay: "160ms" }}>
            Discover internships and freelance projects, then use a Smart Profile, AI-assisted Resume Builder,
            ATS Checker, and AI Career Assistant — with mock interviews — to actually get hired.
          </p>
          <div className="animate-fade-in-up mt-8 flex flex-wrap items-center justify-center gap-3" style={{ animationDelay: "240ms" }}>
            <a
              href="/signup"
              className="rounded-xl bg-gradient-to-b from-accent-500 to-accent-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-accent-600/30 transition-all duration-200 hover:-translate-y-0.5 hover:from-accent-400 hover:to-accent-500 hover:shadow-lg hover:shadow-accent-600/40 active:translate-y-0"
            >
              Get started free
            </a>
            <a
              href="#browse"
              className="rounded-xl border border-brand-700 bg-brand-800/40 px-6 py-3 text-sm font-semibold text-slate-200 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-800 active:translate-y-0"
            >
              Browse listings
            </a>
            <a
              href="#features"
              className="rounded-xl border border-brand-700 bg-brand-800/40 px-6 py-3 text-sm font-semibold text-slate-200 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-800 active:translate-y-0"
            >
              See all features
            </a>
          </div>

          <div className="animate-fade-in-up mx-auto mt-14 grid max-w-2xl grid-cols-1 gap-6 border-t border-brand-800 pt-8 sm:grid-cols-3" style={{ animationDelay: "320ms" }}>
            <div>
              <div className="text-2xl font-extrabold text-white">6</div>
              <div className="mt-1 text-xs font-medium text-slate-500">AI-powered career tools</div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-white">2</div>
              <div className="mt-1 text-xs font-medium text-slate-500">Tracks — internships &amp; freelance</div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-white">0</div>
              <div className="mt-1 text-xs font-medium text-slate-500">Invented content — grounded in your data</div>
            </div>
          </div>
        </div>
      </section>

      <section className="overflow-hidden bg-white py-14 dark:bg-black">
        <div className="mx-auto max-w-6xl px-4">
          <div className="text-center">
            <div className="text-xs font-bold uppercase tracking-widest text-accent-600 dark:text-accent-400">
              Real people, real momentum
            </div>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight md:text-3xl">
              This is what landing the offer actually looks like
            </h2>
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-5">
            {COLLAGE.map((c) => (
              <div
                key={c.src}
                className={`group w-40 shrink-0 transition duration-300 hover:z-10 hover:-translate-y-2 hover:rotate-0 sm:w-48 ${c.rotate}`}
              >
                <div className="overflow-hidden rounded-2xl border-4 border-white shadow-lg shadow-slate-900/10 dark:border-slate-900">
                  <img
                    src={c.src}
                    alt={c.caption}
                    loading="lazy"
                    className="h-40 w-full object-cover transition duration-300 group-hover:scale-110 sm:h-48"
                  />
                </div>
                <div className="mt-2 text-center text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {c.caption}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8">
        <section id="features" className="scroll-mt-20">
          <div className="text-center">
            <div className="text-xs font-bold uppercase tracking-widest text-accent-600 dark:text-accent-400">
              Everything you need
            </div>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight md:text-3xl">
              Built for the whole job search, not just listings
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600 dark:text-slate-400">
              These tools live inside your dashboard — create a free account to unlock them.
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const base =
                user?.role === "freelancer" ? "/freelancer" : user?.role === "company" ? "/company" : "/student";
              const href = !isAuthed ? "/signup" : `${base}/${f.path}`;
              const locked = isAuthed && f.plan === "pro" && user?.plan !== "pro";
              const cta = !isAuthed
                ? "Unlock with a free account →"
                : locked
                ? "Unlock with Pro →"
                : "Open →";
              return (
                <a
                  key={f.title}
                  href={href}
                  className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-accent-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-950 dark:hover:border-accent-800"
                >
                  <div
                    className={`absolute inset-x-0 top-0 h-1 scale-x-0 bg-gradient-to-r ${f.gradient} transition group-hover:scale-x-100`}
                  />
                  <div
                    className={`grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br ${f.gradient} text-white shadow-sm transition group-hover:scale-110`}
                  >
                    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                      <path d={f.icon} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{f.title}</h3>
                    {f.plan === "pro" ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                        Pro
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                        Free
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm leading-6 text-slate-600 dark:text-slate-400">{f.description}</p>
                  <div className="mt-3 text-xs font-semibold text-accent-600 group-hover:underline dark:text-accent-400">
                    {cta}
                  </div>
                </a>
              );
            })}
          </div>
        </section>

        <section id="browse" className="mt-8">
          {toast ? <Alert tone="success">{toast}</Alert> : null}
          {error ? <div className="mt-3"><Alert tone="error">{error}</Alert></div> : null}

          <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div className="flex gap-2 rounded-2xl bg-slate-100 p-1 dark:bg-slate-900">
                <button
                  onClick={() => setTab("internships")}
                  className={
                    "flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition " +
                    (tab === "internships"
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white")
                  }
                >
                  Internships
                </button>
                <button
                  onClick={() => setTab("projects")}
                  className={
                    "flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition " +
                    (tab === "projects"
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white")
                  }
                >
                  Freelance projects
                </button>
              </div>

              <div className="grid w-full gap-3 md:max-w-2xl md:grid-cols-3">
                <Field label="Search">
                  <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="React, Node, UI…" />
                </Field>
                <Field label="Mode" hint="Internships only">
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
                  >
                    <option value="">Any</option>
                    <option value="Remote">Remote</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Onsite">Onsite</option>
                  </select>
                </Field>
                <div className="flex items-end">
                  <PrimaryButton onClick={load} className="w-full">
                    Search
                  </PrimaryButton>
                </div>
              </div>
            </div>

            <div className="mt-5">
              {loading ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="h-32 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
                  <div className="h-32 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
                </div>
              ) : items.length === 0 ? (
                <Alert>No listings found.</Alert>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {tab === "internships"
                    ? items.map((it) => (
                        <Card
                          key={it._id}
                          iconSrc={iconInternship}
                          title={it.title}
                          subtitle={it.companyName}
                          metaLeft={`${it.mode} • ${it.location || "—"}`}
                          metaRight={[it.duration, it.stipend].filter(Boolean).join(" • ")}
                          skills={(it.skills || []).slice(0, 6).join(", ")}
                          description={it.description}
                          actionLabel="Apply"
                          onAction={() => openAction("internship", it)}
                          onDetails={() => openDetailsModal("internship", it)}
                          onMessage={() => messageCompany("internship", it)}
                        />
                      ))
                    : items.map((p) => (
                        <Card
                          key={p._id}
                          iconSrc={iconFreelance}
                          title={p.title}
                          subtitle={p.clientName}
                          metaLeft={p.timeline || "—"}
                          metaRight={p.budget || "—"}
                          skills={(p.skills || []).slice(0, 6).join(", ")}
                          description={p.description}
                          actionLabel="Bid"
                          onAction={() => openAction("project", p)}
                          onDetails={() => openDetailsModal("project", p)}
                          onMessage={() => messageCompany("project", p)}
                        />
                      ))}
                </div>
              )}
            </div>

          </div>
        </section>
      </div>

      <Footer />

      <Modal
        open={open}
        title={activeItem ? activeItem.title : tab === "internships" ? "Apply" : "Bid"}
        subtitle={activeKind === "internship" ? "Internship application" : "Freelance bid"}
        onClose={() => setOpen(false)}
      >
        <form onSubmit={submit} className="space-y-3">
          {activeKind === "project" ? (
            <Field label="Bid amount (₹)">
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min={0}
                required
              />
            </Field>
          ) : null}
          {activeKind === "internship" ? (
            <Field label="Portfolio (optional)">
              <Input value={portfolio} onChange={(e) => setPortfolio(e.target.value)} placeholder="https://..." />
            </Field>
          ) : null}
          <Field label="Message">
            <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} required />
          </Field>
          <PrimaryButton disabled={submitting} className="w-full">
            {submitting ? "Submitting…" : activeKind === "internship" ? "Submit application" : "Submit bid"}
          </PrimaryButton>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Tip: Login as a <span className="font-semibold">student</span> to apply to internships, or a{" "}
            <span className="font-semibold">student/freelancer</span> to bid on projects.
          </div>
        </form>
      </Modal>

      <Modal
        open={openDetails}
        title={activeItem ? activeItem.title : "Details"}
        subtitle={activeKind === "internship" ? "Internship details" : "Project details"}
        onClose={() => setOpenDetails(false)}
      >
        {activeItem ? (
          <div className="space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-black dark:text-slate-300">
              {activeItem.description}
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Skills</div>
                <div className="mt-1 text-sm">{(activeItem.skills || []).join(", ") || "—"}</div>
              </div>
              <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Status</div>
                <div className="mt-1 text-sm">{activeItem.status || "—"}</div>
              </div>
            </div>
            <PrimaryButton
              className="w-full"
              onClick={() => {
                setOpenDetails(false);
                openAction(activeKind, activeItem);
              }}
            >
              {activeKind === "internship" ? "Apply now" : "Bid now"}
            </PrimaryButton>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

