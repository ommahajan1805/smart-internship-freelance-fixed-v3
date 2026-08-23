import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Alert from "../ui/Alert";
import { Field, Input, PrimaryButton } from "../ui/Form";
import { useAuth } from "../state/auth";
import Logo from "../components/Logo";

export default function SignupPage() {
  const { signup } = useAuth();
  const nav = useNavigate();

  const [role, setRole] = useState("student");
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signup({ role, name, email, password, companyName: role === "company" ? companyName : undefined });
      nav("/", { replace: true });
    } catch (e2) {
      setError(e2.message || "Signup failed.");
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
          <h1 className="mt-4 text-2xl font-bold">Sign up</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Create a student, freelancer, or company account.
          </p>

          {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

          <form onSubmit={onSubmit} className="mt-5 space-y-3">
            <Field label="Account type">
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
              >
                <option value="student">Student</option>
                <option value="freelancer">Freelancer</option>
                <option value="company">Company</option>
              </select>
            </Field>
            <Field label="Name">
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </Field>
            {role === "company" ? (
              <Field label="Company name">
                <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />
              </Field>
            ) : null}
            <Field label="Email">
              <Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
            </Field>
            <Field label="Password" hint="Min 6 characters">
              <Input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
            </Field>
            <PrimaryButton disabled={loading} className="w-full">
              {loading ? "Creating…" : "Create account"}
            </PrimaryButton>
          </form>

          <div className="mt-4 text-sm text-slate-600 dark:text-slate-400">
            Already have an account?{" "}
            <Link className="font-semibold text-slate-900 underline dark:text-slate-100" to="/login">
              Login
            </Link>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

