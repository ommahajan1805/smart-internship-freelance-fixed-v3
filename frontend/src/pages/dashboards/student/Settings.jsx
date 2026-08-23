import { useState } from "react";
import Alert from "../../../ui/Alert";
import { Field, Input, PrimaryButton } from "../../../ui/Form";
import { api } from "../../../utils/api";
import { useAuth } from "../../../state/auth";
import { useTheme } from "../../../state/theme";

export default function Settings() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  async function changePassword(e) {
    e.preventDefault();
    setError("");
    setToast("");
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation don't match.");
      return;
    }
    setSaving(true);
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setToast("Password updated.");
      setTimeout(() => setToast(""), 3000);
    } catch (e2) {
      setError(e2.message || "Failed to update password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h2 className="text-xl font-bold">Settings</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Manage your account, security, and appearance preferences.
      </p>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Account</h3>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Name</dt>
              <dd className="font-semibold">{user?.name}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Email</dt>
              <dd className="truncate font-semibold">{user?.email}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Role</dt>
              <dd className="font-semibold capitalize">{user?.role}</dd>
            </div>
          </dl>

          <h3 className="mt-6 text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Appearance
          </h3>
          <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <div>
              <div className="text-sm font-semibold">Theme</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Currently using {theme === "dark" ? "dark" : "light"} mode.
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              Switch to {theme === "dark" ? "light" : "dark"}
            </button>
          </div>

          <button
            type="button"
            onClick={logout}
            className="mt-6 w-full rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
          >
            Log out
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Change password
          </h3>

          {toast ? <div className="mt-3"><Alert tone="success">{toast}</Alert></div> : null}
          {error ? <div className="mt-3"><Alert tone="error">{error}</Alert></div> : null}

          <form onSubmit={changePassword} className="mt-3 space-y-3">
            <Field label="Current password">
              <Input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </Field>
            <Field label="New password" hint="Min 6 characters">
              <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
            </Field>
            <Field label="Confirm new password">
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </Field>
            <PrimaryButton disabled={saving} className="w-full">
              {saving ? "Updating…" : "Update password"}
            </PrimaryButton>
          </form>
        </div>
      </div>
    </div>
  );
}
