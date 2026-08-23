import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../utils/api";

const AuthCtx = createContext(null);

function getStored() {
  try {
    const token = localStorage.getItem("token") || "";
    const user = localStorage.getItem("user");
    return { token, user: user ? JSON.parse(user) : null };
  } catch {
    return { token: "", user: null };
  }
}

export function AuthProvider({ children }) {
  const stored = useMemo(() => getStored(), []);
  const [token, setToken] = useState(stored.token);
  const [user, setUser] = useState(stored.user);
  const [booting, setBooting] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    api.setUnauthorizedHandler(() => {
      setToken((prev) => (prev ? "" : prev));
      setUser((prev) => (prev ? null : prev));
      setSessionExpired(true);
    });
  }, []);

  useEffect(() => {
    api.setToken(token);
    if (token) localStorage.setItem("token", token);
    else localStorage.removeItem("token");
  }, [token]);

  useEffect(() => {
    if (user) localStorage.setItem("user", JSON.stringify(user));
    else localStorage.removeItem("user");
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    async function boot() {
      try {
        if (!token) return;
        const me = await api.me();
        if (!cancelled) setUser(me.user);
      } catch {
        if (!cancelled) {
          setToken("");
          setUser(null);
        }
      } finally {
        if (!cancelled) setBooting(false);
      }
    }
    boot();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      booting,
      isAuthed: Boolean(token && user),
      sessionExpired,
      async login({ email, password }) {
        const res = await api.login({ email, password });
        setSessionExpired(false);
        setToken(res.token);
        setUser(res.user);
      },
      async signup(payload) {
        const res = await api.signup(payload);
        setSessionExpired(false);
        setToken(res.token);
        setUser(res.user);
      },
      logout() {
        setSessionExpired(false);
        setToken("");
        setUser(null);
      },
      /** Re-fetches /auth/me so the shared user object (name, avatar, profile
       * fields) reflects a change made on another page — e.g. the Profile
       * editor updating studentProfile — without requiring a full reload. */
      async refreshUser() {
        if (!token) return;
        const me = await api.me();
        setUser(me.user);
      },
    }),
    [token, user, booting, sessionExpired]
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

