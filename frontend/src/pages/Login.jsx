import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Alert from "../ui/Alert";
import { Field, Input, PrimaryButton } from "../ui/Form";
import { useAuth } from "../state/auth";
import Logo from "../components/Logo";

export default function LoginPage() {
  const { login, sessionExpired } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login({ email, password });
      nav("/", { replace: true });
    } catch (e2) {
      setError(e2.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-black dark:text-slate-100">
      <Navbar />
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950">
          <div className="flex justify-center">
            <Logo size="lg" withText={false} to={null} />
          </div>
          <h1 className="mt-4 text-2xl font-bold">Login</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Sign in to access your dashboard.
          </p>

          {sessionExpired && !error ? (
            <div className="mt-4">
              <Alert tone="error">Your session expired. Please log in again.</Alert>
            </div>
          ) : null}
          {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

          <form onSubmit={onSubmit} className="mt-5 space-y-3">
            <Field label="Email">
              <Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
            </Field>
            <Field label="Password">
              <Input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
            </Field>
            <PrimaryButton disabled={loading} className="w-full">
              {loading ? "Signing in…" : "Login"}
            </PrimaryButton>
          </form>

          <div className="mt-4 text-sm text-slate-600 dark:text-slate-400">
            New here?{" "}
            <Link className="font-semibold text-slate-900 underline dark:text-slate-100" to="/signup">
              Create an account
            </Link>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

