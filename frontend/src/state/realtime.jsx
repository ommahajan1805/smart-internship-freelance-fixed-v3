import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./auth";

const Ctx = createContext(null);

const API_BASE = (import.meta.env.VITE_API_BASE || "http://localhost:8787").replace(/\/$/, "");

export function RealtimeProvider({ children }) {
  const { token, isAuthed } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [lastNotification, setLastNotification] = useState(null);
  const [lastMessage, setLastMessage] = useState(null);

  useEffect(() => {
    if (!isAuthed || !token) {
      if (socket) socket.disconnect();
      setSocket(null);
      setConnected(false);
      return;
    }

    const s = io(API_BASE, {
      auth: { token },
      transports: ["websocket"],
    });
    setSocket(s);

    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));
    s.on("notification:new", (payload) => setLastNotification(payload?.notification || null));
    s.on("chat:message", (payload) => setLastMessage(payload));

    return () => {
      s.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthed, token]);

  const value = useMemo(
    () => ({
      socket,
      connected,
      lastNotification,
      lastMessage,
      joinThread(threadId) {
        if (!socket || !threadId) return;
        socket.emit("thread:join", threadId);
      },
      clearLastNotification() {
        setLastNotification(null);
      },
      clearLastMessage() {
        setLastMessage(null);
      },
    }),
    [socket, connected, lastNotification, lastMessage]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRealtime() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useRealtime must be used within RealtimeProvider");
  return ctx;
}

