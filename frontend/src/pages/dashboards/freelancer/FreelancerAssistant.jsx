import { useEffect, useRef, useState } from "react";
import Alert from "../../../ui/Alert";
import { Field, Input, PrimaryButton } from "../../../ui/Form";
import { api } from "../../../utils/api";
import { useAuth } from "../../../state/auth";

function AiFeedback({ error }) {
  if (!error) return null;
  if (error.code === "AI_NOT_CONFIGURED") {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm dark:border-amber-900/50 dark:bg-amber-950/30">
        <div className="font-bold text-amber-900 dark:text-amber-200">AI features aren't turned on yet</div>
        <p className="mt-1 text-amber-800 dark:text-amber-300">
          The site owner hasn't added an AI provider key yet — everything else works normally.
        </p>
      </div>
    );
  }
  return <Alert tone="error">{error.message || "Something went wrong."}</Alert>;
}

export default function FreelancerAssistant() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [projectId, setProjectId] = useState("");
  const [verdict, setVerdict] = useState("");
  const [checking, setChecking] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await api.getFreelancerChat();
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
      const res = await api.sendFreelancerChat(outgoing);
      setMessages((m) => [...m.filter((x) => !x._pending), res.userMessage, res.assistantMessage]);
    } catch (e) {
      setMessages((m) => m.filter((x) => !x._pending));
      setError(e);
    } finally {
      setSending(false);
    }
  }

  async function checkFit() {
    if (!projectId.trim()) return;
    setChecking(true);
    setVerdict("");
    setError(null);
    try {
      const res = await api.checkProjectFit(projectId.trim());
      setVerdict(res.verdict);
    } catch (e) {
      setError(e);
    } finally {
      setChecking(false);
    }
  }

  return (
    <div>
      <h2 className="text-xl font-bold">AI Freelancer Assistant</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Ask about pricing, proposals, portfolio, client communication, or whether a project is worth applying to —
        grounded in your real profile, never invented.
      </p>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_300px]">
        <div>
          <AiFeedback error={error} />
          <div className="mt-3 h-96 overflow-auto rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-black">
            {loading ? (
              <div className="h-20 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
            ) : messages.length === 0 ? (
              <div className="text-sm text-slate-500 dark:text-slate-400">
                Try: "How can I improve my freelancer profile?" or "Improve my proposal."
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

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
          <div className="text-sm font-bold">Is this project worth applying to?</div>
          <div className="mt-3">
            <Field label="Project ID" hint="Copy from a project's URL or listing">
              <Input value={projectId} onChange={(e) => setProjectId(e.target.value)} placeholder="Paste project ID" />
            </Field>
          </div>
          <PrimaryButton onClick={checkFit} disabled={checking} className="mt-2 w-full">
            {checking ? "Checking…" : "Check fit"}
          </PrimaryButton>
          {verdict ? (
            <div className="mt-3 rounded-xl border border-accent-200 bg-accent-50 p-3 text-sm text-accent-800 dark:border-accent-900/50 dark:bg-accent-950/40 dark:text-accent-300">
              {verdict}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
