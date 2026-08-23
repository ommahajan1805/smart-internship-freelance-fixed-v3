import { useEffect, useMemo, useState } from "react";
import Alert from "../../../ui/Alert";
import { Input, PrimaryButton } from "../../../ui/Form";
import { api } from "../../../utils/api";
import { useAuth } from "../../../state/auth";
import { useRealtime } from "../../../state/realtime";
import { useSearchParams } from "react-router-dom";

function ThreadButton({ active, title, subtitle, onClick }) {
  return (
    <button
      onClick={onClick}
      className={
        "w-full rounded-2xl border p-3 text-left transition " +
        (active
          ? "border-accent-200 bg-accent-50 dark:border-accent-900/50 dark:bg-accent-950/30"
          : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-900")
      }
    >
      <div className="truncate text-sm font-bold">{title}</div>
      <div className="truncate text-xs text-slate-600 dark:text-slate-400">{subtitle}</div>
    </button>
  );
}

export default function StudentChat() {
  const { user } = useAuth();
  const { joinThread, lastMessage, clearLastMessage } = useRealtime();
  const [searchParams, setSearchParams] = useSearchParams();

  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeThreadId, setActiveThreadId] = useState("");
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  async function loadThreads() {
    setLoading(true);
    setError("");
    try {
      const res = await api.listChatThreads();
      setThreads(res.items || []);
      const threadFromUrl = searchParams.get("threadId") || "";
      if (threadFromUrl) {
        setActiveThreadId(String(threadFromUrl));
        setSearchParams({});
      } else if (!activeThreadId && (res.items || []).length) {
        setActiveThreadId(String(res.items[0]._id));
      }
    } catch (e) {
      setError(e.message || "Failed to load threads.");
    } finally {
      setLoading(false);
    }
  }

  async function loadMessages(threadId) {
    if (!threadId) return;
    setError("");
    try {
      const res = await api.listChatMessages(threadId);
      setMessages(res.items || []);
      joinThread(threadId);
    } catch (e) {
      setError(e.message || "Failed to load messages.");
    }
  }

  useEffect(() => {
    loadThreads();
  }, []);

  useEffect(() => {
    if (activeThreadId) loadMessages(activeThreadId);
  }, [activeThreadId]);

  useEffect(() => {
    if (!lastMessage) return;
    if (String(lastMessage.threadId) === String(activeThreadId) && lastMessage.message) {
      setMessages((m) => [...m, lastMessage.message]);
      clearLastMessage();
    }
  }, [lastMessage, activeThreadId, clearLastMessage]);

  const activeThread = useMemo(
    () => threads.find((t) => String(t._id) === String(activeThreadId)) || null,
    [threads, activeThreadId]
  );

  async function send() {
    if (!activeThreadId || !text.trim()) return;
    setSending(true);
    try {
      const res = await api.sendChatMessage(activeThreadId, { text });
      setMessages((m) => [...m, res.message]);
      setText("");
    } catch (e) {
      setError(e.message || "Failed to send.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <h2 className="text-xl font-bold">Chat</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Message companies for interview scheduling and questions.
      </p>

      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      <div className="mt-5 grid gap-4 md:grid-cols-[320px_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Threads</div>
          {loading ? (
            <div className="mt-3 space-y-2">
              <div className="h-16 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
              <div className="h-16 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
            </div>
          ) : threads.length === 0 ? (
            <div className="mt-3">
              <Alert>No threads yet. (Next: “Message company” button on listings.)</Alert>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {threads.map((t) => (
                <ThreadButton
                  key={t._id}
                  active={String(t._id) === String(activeThreadId)}
                  title={t.company?.name || "Company"}
                  subtitle={t.subject || "Conversation"}
                  onClick={() => setActiveThreadId(String(t._id))}
                />
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Chat</div>
              <div className="truncate text-sm font-bold">
                {activeThread ? `With ${activeThread.company?.name || "Company"}` : "Select a thread"}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">You: {user?.name}</div>
            </div>
            <PrimaryButton onClick={() => loadMessages(activeThreadId)} disabled={!activeThreadId}>
              Refresh
            </PrimaryButton>
          </div>

          <div className="mt-3 h-72 overflow-auto rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-black">
            {messages.length === 0 ? (
              <div className="text-slate-500 dark:text-slate-400">No messages yet.</div>
            ) : (
              <div className="space-y-2">
                {messages.map((m) => {
                  const mine = String(m.senderId) === String(user?.id);
                  return (
                    <div key={m._id} className={mine ? "text-right" : "text-left"}>
                      <div
                        className={
                          "inline-block max-w-[80%] rounded-2xl px-3 py-2 " +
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
              </div>
            )}
          </div>

          <div className="mt-3 flex gap-2">
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a message…"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  send();
                }
              }}
              disabled={!activeThreadId}
            />
            <PrimaryButton onClick={send} disabled={!activeThreadId || sending}>
              {sending ? "Sending…" : "Send"}
            </PrimaryButton>
          </div>
        </div>
      </div>
    </div>
  );
}

