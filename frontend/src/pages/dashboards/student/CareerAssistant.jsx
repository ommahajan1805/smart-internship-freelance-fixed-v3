import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Alert from "../../../ui/Alert";
import { Field, Input, PrimaryButton, Textarea } from "../../../ui/Form";
import { api } from "../../../utils/api";
import { useAuth } from "../../../state/auth";

const TABS = [
  { id: "chat", label: "Chat" },
  { id: "interview", label: "Mock Interview" },
  { id: "cover-letter", label: "Cover Letter" },
  { id: "roadmap", label: "Career Roadmap" },
  { id: "linkedin", label: "LinkedIn Review" },
  { id: "resume", label: "Resume Suggestions" },
];

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          // clipboard API unavailable — nothing to fall back to safely
        }
      }}
      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
    >
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}

// Renders a calm, informative panel for "not set up yet" instead of a scary red
// error — this is a configuration state, not something the user did wrong.
function AiFeedback({ error }) {
  if (!error) return null;

  if (error.code === "AI_NOT_CONFIGURED") {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-600 text-white">
          <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
            <path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <div className="font-bold text-amber-900 dark:text-amber-200">AI features aren't turned on yet</div>
          <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
            The site owner hasn't added an AI provider key yet, so this feature can't run. Everything else on the
            platform works normally — check back once it's configured.
          </p>
        </div>
      </div>
    );
  }

  if (error.code === "AI_RATE_LIMITED" || error.code === "AI_PROVIDER_RATE_LIMITED") {
    return <Alert tone="error">You've hit the usage limit for AI features for now — try again in a little while.</Alert>;
  }

  return <Alert tone="error">{error.message || "Something went wrong."}</Alert>;
}

function ChatTab() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await api.getCareerChat();
        if (!cancelled) setMessages(res.items || []);
      } catch (e) {
        if (!cancelled) setError(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);

  async function send() {
    if (!text.trim() || sending) return;
    const outgoing = text;
    setText("");
    setSending(true);
    setError(null);
    setMessages((m) => [...m, { role: "user", text: outgoing, _pending: true }]);
    try {
      const res = await api.sendCareerChat(outgoing);
      setMessages((m) => [...m.filter((x) => !x._pending), res.userMessage, res.assistantMessage]);
    } catch (e) {
      setMessages((m) => m.filter((x) => !x._pending));
      setError(e);
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Ask about career strategy, resume feedback, interview prep, or job search questions.
      </p>
      <div className="mt-3"><AiFeedback error={error} /></div>
      <div className="mt-3 h-96 overflow-auto rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-black">
        {loading ? (
          <div className="h-20 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
        ) : messages.length === 0 ? (
          <div className="text-sm text-slate-500 dark:text-slate-400">
            No messages yet — ask your first career question below.
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((m, i) => {
              const mine = m.role === "user";
              return (
                <div key={m._id || i} className={mine ? "text-right" : "text-left"}>
                  <div
                    className={
                      "inline-block max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-left text-sm " +
                      (mine
                        ? "bg-accent-600 text-white"
                        : "bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100")
                    }
                  >
                    {m.text}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>
      <div className="mt-3 flex gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Ask something, ${user?.name?.split(" ")[0] || "there"}…`}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              send();
            }
          }}
          disabled={sending}
        />
        <PrimaryButton onClick={send} disabled={sending}>
          {sending ? "Thinking…" : "Send"}
        </PrimaryButton>
      </div>
    </div>
  );
}

function MockInterviewTab() {
  const [targetRole, setTargetRole] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [answer, setAnswer] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await api.getMockInterview();
        if (!cancelled) setMessages(res.items || []);
      } catch (e) {
        if (!cancelled) setError(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);

  async function start() {
    setStarting(true);
    setError(null);
    try {
      const res = await api.startMockInterview({ targetRole: targetRole || undefined });
      setMessages([res.assistantMessage]);
    } catch (e) {
      setError(e);
    } finally {
      setStarting(false);
    }
  }

  async function send() {
    if (!answer.trim() || sending) return;
    const outgoing = answer;
    setAnswer("");
    setSending(true);
    setError(null);
    setMessages((m) => [...m, { role: "user", text: outgoing, _pending: true }]);
    try {
      const res = await api.answerMockInterview(outgoing);
      setMessages((m) => [...m.filter((x) => !x._pending), res.userMessage, res.assistantMessage]);
    } catch (e) {
      setMessages((m) => m.filter((x) => !x._pending));
      setError(e);
    } finally {
      setSending(false);
    }
  }

  const active = messages.length > 0;

  return (
    <div>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Practice with an AI interviewer that asks one question at a time and gives STAR-format feedback on each
        answer before moving on.
      </p>
      <div className="mt-3"><AiFeedback error={error} /></div>

      <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-end">
        <div className="flex-1">
          <Field label="Target role" hint="Optional">
            <Input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Frontend Developer" disabled={starting} />
          </Field>
        </div>
        <PrimaryButton onClick={start} disabled={starting}>
          {starting ? "Starting…" : active ? "Restart interview" : "Start mock interview"}
        </PrimaryButton>
      </div>

      <div className="mt-3 h-96 overflow-auto rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-black">
        {loading ? (
          <div className="h-20 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
        ) : !active ? (
          <div className="text-sm text-slate-500 dark:text-slate-400">
            No session yet — optionally set a target role, then start your mock interview.
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((m, i) => {
              const mine = m.role === "user";
              return (
                <div key={m._id || i} className={mine ? "text-right" : "text-left"}>
                  <div
                    className={
                      "inline-block max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-left text-sm " +
                      (mine
                        ? "bg-accent-600 text-white"
                        : "bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100")
                    }
                  >
                    {m.text}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className="mt-3 flex gap-2">
        <Input
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder={active ? "Type your answer…" : "Start the interview above first"}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              send();
            }
          }}
          disabled={!active || sending}
        />
        <PrimaryButton onClick={send} disabled={!active || sending}>
          {sending ? "Thinking…" : "Answer"}
        </PrimaryButton>
      </div>
    </div>
  );
}

function CoverLetterTab() {
  const [resumes, setResumes] = useState([]);
  const [jobTitle, setJobTitle] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [resumeId, setResumeId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState("");

  useEffect(() => {
    api.listResumes().then((res) => setResumes(res.items || [])).catch(() => {});
  }, []);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.generateCoverLetter({ jobTitle, companyName, jobDescription, resumeId: resumeId || undefined });
      setResult(res.coverLetter);
    } catch (e2) {
      setError(e2);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Job title">
          <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} required />
        </Field>
        <Field label="Company name">
          <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />
        </Field>
        {resumes.length > 0 ? (
          <Field label="Base on resume" hint="Optional">
            <select
              value={resumeId}
              onChange={(e) => setResumeId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
            >
              <option value="">Use profile only</option>
              {resumes.map((r) => (
                <option key={r._id} value={r._id}>{r.title}</option>
              ))}
            </select>
          </Field>
        ) : null}
        <Field label="Job description">
          <Textarea value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} rows={10} required minLength={20} />
        </Field>
        <PrimaryButton disabled={loading} className="w-full">
          {loading ? "Writing…" : "Generate cover letter"}
        </PrimaryButton>
      </form>
      <div>
        <AiFeedback error={error} />
        {result ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
            <div className="mb-2 flex justify-end"><CopyButton text={result} /></div>
            <div className="whitespace-pre-wrap text-sm text-slate-800 dark:text-slate-200">{result}</div>
          </div>
        ) : !error ? (
          <Alert>Fill in the job details and generate a draft cover letter.</Alert>
        ) : null}
      </div>
    </div>
  );
}

function RoadmapTab() {
  const [targetRole, setTargetRole] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.generateRoadmap({ targetRole: targetRole || undefined });
      setResult(res);
    } catch (e2) {
      setError(e2);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <form onSubmit={submit} className="flex flex-col gap-3 md:flex-row md:items-end">
        <div className="flex-1">
          <Field label="Target role" hint="Optional">
            <Input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Frontend Developer" />
          </Field>
        </div>
        <PrimaryButton disabled={loading}>{loading ? "Building…" : "Build my roadmap"}</PrimaryButton>
      </form>
      <div className="mt-4">
        <AiFeedback error={error} />
        {result ? (
          <div className="space-y-3">
            {result.groundedSkillGaps?.length ? (
              <div>
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Grounded in real listing data — most in-demand skills you don't list yet:
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {result.groundedSkillGaps.map((g) => (
                    <span key={g.skill} className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
                      {g.skill} ({g.count})
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
              <div className="mb-2 flex justify-end"><CopyButton text={result.roadmap} /></div>
              <div className="whitespace-pre-wrap text-sm text-slate-800 dark:text-slate-200">{result.roadmap}</div>
            </div>
          </div>
        ) : !error ? (
          <Alert>Generate a personalized roadmap grounded in real skill demand from open listings.</Alert>
        ) : null}
      </div>
    </div>
  );
}

function LinkedInTab() {
  const [currentSummary, setCurrentSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState("");

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.reviewLinkedIn({ currentSummary });
      setResult(res.result);
    } catch (e2) {
      setError(e2);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Current LinkedIn About section">
          <Textarea value={currentSummary} onChange={(e) => setCurrentSummary(e.target.value)} rows={12} required minLength={10} />
        </Field>
        <PrimaryButton disabled={loading} className="w-full">
          {loading ? "Reviewing…" : "Review my summary"}
        </PrimaryButton>
      </form>
      <div>
        <AiFeedback error={error} />
        {result ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
            <div className="mb-2 flex justify-end"><CopyButton text={result} /></div>
            <div className="whitespace-pre-wrap text-sm text-slate-800 dark:text-slate-200">{result}</div>
          </div>
        ) : !error ? (
          <Alert>Paste your current LinkedIn "About" text to get feedback and a suggested rewrite.</Alert>
        ) : null}
      </div>
    </div>
  );
}

function ResumeSuggestTab() {
  const [resumes, setResumes] = useState([]);
  const [resumeId, setResumeId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [suggestions, setSuggestions] = useState(null);
  const [applyingIndex, setApplyingIndex] = useState(-1);
  const [appliedIndexes, setAppliedIndexes] = useState(new Set());

  useEffect(() => {
    api.listResumes().then((res) => setResumes(res.items || [])).catch(() => {});
  }, []);

  async function generate() {
    if (!resumeId) return;
    setLoading(true);
    setError(null);
    setSuggestions(null);
    setAppliedIndexes(new Set());
    try {
      const res = await api.getResumeSuggestions(resumeId);
      setSuggestions(res.suggestions || []);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }

  async function applySuggestion(s, index) {
    setApplyingIndex(index);
    setError(null);
    try {
      const res = await api.getResume(resumeId);
      const resume = res.resume;
      const list = [...resume[s.section]];
      const entry = { ...list[s.entryIndex] };
      const bullets = [...entry.bullets];
      bullets[s.bulletIndex] = s.improved;
      entry.bullets = bullets;
      list[s.entryIndex] = entry;
      resume[s.section] = list;
      await api.updateResume(resumeId, resume);
      setAppliedIndexes((prev) => new Set(prev).add(index));
    } catch (e) {
      setError(e);
    } finally {
      setApplyingIndex(-1);
    }
  }

  return (
    <div>
      {resumes.length === 0 ? (
        <Alert>Build a resume first, then come back here for AI bullet-point suggestions.</Alert>
      ) : (
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <div className="flex-1">
            <Field label="Resume">
              <select
                value={resumeId}
                onChange={(e) => setResumeId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
              >
                <option value="">Choose a resume…</option>
                {resumes.map((r) => (
                  <option key={r._id} value={r._id}>{r.title}</option>
                ))}
              </select>
            </Field>
          </div>
          <PrimaryButton onClick={generate} disabled={!resumeId || loading}>
            {loading ? "Analyzing…" : "Suggest improvements"}
          </PrimaryButton>
        </div>
      )}
      <div className="mt-4">
        <AiFeedback error={error} />
        {suggestions ? (
          suggestions.length === 0 ? (
            <Alert>No bullet points found on that resume yet — add some in the Resume Builder first.</Alert>
          ) : (
            <div className="space-y-3">
              {suggestions.map((s, i) => {
                const applied = appliedIndexes.has(i);
                return (
                  <div key={i} className="rounded-2xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {s.section === "experience" ? "Experience" : "Project"} entry {s.entryIndex + 1}
                    </div>
                    <div className="mt-2 grid gap-2 md:grid-cols-2">
                      <div className="rounded-xl border border-rose-200 bg-rose-50 p-2 dark:border-rose-900/50 dark:bg-rose-950/40">
                        <div className="text-xs font-bold text-rose-700 dark:text-rose-300">Original</div>
                        <div className="text-rose-900 dark:text-rose-200">{s.text}</div>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2 dark:border-emerald-900/50 dark:bg-emerald-950/40">
                        <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Suggested</div>
                        <div className="text-emerald-900 dark:text-emerald-200">{s.improved}</div>
                      </div>
                    </div>
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => applySuggestion(s, i)}
                        disabled={applied || applyingIndex === i}
                        className="rounded-xl bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-accent-500 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {applied ? "Applied to resume ✓" : applyingIndex === i ? "Applying…" : "Apply to resume"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : null}
      </div>
    </div>
  );
}

const TAB_IDS = TABS.map((t) => t.id);

export default function CareerAssistant() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = TAB_IDS.includes(searchParams.get("tab")) ? searchParams.get("tab") : "chat";
  const [tab, setTab] = useState(initialTab);

  function selectTab(id) {
    setTab(id);
    setSearchParams(id === "chat" ? {} : { tab: id }, { replace: true });
  }

  return (
    <div>
      <h2 className="text-xl font-bold">AI Career Assistant</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        AI-powered help grounded in your real profile and resume data — it won't invent experience you don't have.
      </p>

      <div className="mt-5 flex flex-wrap gap-2 rounded-2xl bg-slate-100 p-1 dark:bg-slate-900">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => selectTab(t.id)}
            className={
              "rounded-xl px-3 py-2 text-sm font-semibold transition " +
              (tab === t.id
                ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white")
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {tab === "chat" ? <ChatTab /> : null}
        {tab === "interview" ? <MockInterviewTab /> : null}
        {tab === "cover-letter" ? <CoverLetterTab /> : null}
        {tab === "roadmap" ? <RoadmapTab /> : null}
        {tab === "linkedin" ? <LinkedInTab /> : null}
        {tab === "resume" ? <ResumeSuggestTab /> : null}
      </div>
    </div>
  );
}
