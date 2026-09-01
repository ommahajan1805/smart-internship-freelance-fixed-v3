import { useState } from "react";
import { useAuth } from "../state/auth";
import { api } from "../utils/api";
import { PrimaryButton } from "./Form";

/**
 * Wraps a Pro-only feature page. Shows an upgrade prompt for free-plan
 * users instead of rendering the feature, and renders the feature normally
 * for Pro users.
 *
 * There's no real payment provider connected yet (no Stripe/Razorpay
 * account set up), so "Upgrade" here just flips the account's plan flag
 * via a dev-only endpoint. Swap the button's action for a real checkout
 * redirect once billing is wired up.
 */
export default function ProGate({ feature = "This feature", children }) {
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (user?.plan === "pro") return children;

  async function upgrade() {
    setLoading(true);
    setError("");
    try {
      await api.devUpgrade();
      await refreshUser();
    } catch (e) {
      setError(e.message || "Couldn't upgrade right now.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
        <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6">
          <path
            d="M12 3v3m0 12v3m9-9h-3M6 12H3m14.5-6.5-2 2m-9 9-2 2m0-13 2 2m9 9 2 2M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-slate-100">
        {feature} is a Pro feature
      </h2>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        Smart Profile, the Resume Builder, and the ATS Checker are free for every account. This one
        needs a Pro upgrade.
      </p>
      {error ? (
        <p className="mt-3 text-sm font-medium text-rose-600 dark:text-rose-400">{error}</p>
      ) : null}
      <PrimaryButton className="mt-5 w-full" onClick={upgrade} disabled={loading}>
        {loading ? "Upgrading…" : "Upgrade to Pro"}
      </PrimaryButton>
      <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">
        No payment is collected yet — this is a placeholder upgrade so the feature can be tested.
      </p>
    </div>
  );
}
