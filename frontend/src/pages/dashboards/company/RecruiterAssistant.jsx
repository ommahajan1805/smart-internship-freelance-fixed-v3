import { useEffect, useRef, useState } from "react";
import Alert from "../../../ui/Alert";
import { Input, PrimaryButton } from "../../../ui/Form";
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

export default function RecruiterAssistant() {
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
        const res = await api.getRecruiterChat();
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
      const res = await api.sendRecruiterChat(outgoing);
      setMessages((m) => [...m.filter((x) => !x._pending), res.userMessage, res.assistantMessage]);
    } catch (e) {
      setMessages((m) => m.filter((x) => !x._pending));
      setError(e);
    } finally {
      setSending(false);
    }
  }

  const suggestions = [
    "Write a job description for a backend intern who knows Node.js and MongoDB.",
    "What screening questions should I ask a React freelancer?",
    "Help me write a message to a shortlisted candidate.",
    "How do I improve my opportunity's application rate?",
  ];

  return (
    <div>
      <h2 className="text-xl font-bold">AI Hiring Assistant</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Ask for help writing job descriptions, interview/screening questions, candidate communication, or
        understanding your hiring analytics. It assists — it never makes hiring decisions for you.
      </p>

      <AiFeedback error={error} />

      <div className="mt-3 h-[420px] overflow-auto rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-black">
        {loading ? (
          <div className="h-20 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
        ) : messages.length === 0 ? (
          <div className="space-y-2">
            <div className="text-sm text-slate-500 dark:text-slate-400">Try asking:</div>
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => setText(s)}
                className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-900"
              >
                {s}
              </button>
            ))}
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
                      (mine ? "bg-accent-600 text-white" : "bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100")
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
