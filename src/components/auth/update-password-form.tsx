"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Check, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const passwordRules = [
  { label: "At least 8 characters", test: (value: string) => value.length >= 8 },
  { label: "One uppercase letter (A–Z)", test: (value: string) => /[A-Z]/.test(value) },
  { label: "One lowercase letter (a–z)", test: (value: string) => /[a-z]/.test(value) },
  { label: "One number (0–9)", test: (value: string) => /\d/.test(value) },
  { label: "One special character (!@#$...)", test: (value: string) => /[^A-Za-z0-9]/.test(value) },
];

export default function UpdatePasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const passwordIsValid = passwordRules.every((rule) => rule.test(password));

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!passwordIsValid) {
      setError("Please meet all password requirements.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setMessage("Your password has been updated. Redirecting to your dashboard...");
    window.setTimeout(() => router.replace("/dashboard"), 1200);
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8 shadow-xl">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-white">Choose a new password</h1>
        <p className="mt-2 text-slate-400">Create a password that meets all five security requirements.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="new-password" className="mb-2 block text-sm text-slate-300">New password</label>
          <div className="relative">
            <input id="new-password" type={showPassword ? "text" : "password"} autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-800 py-3 pl-4 pr-12 text-white outline-none focus:border-cyan-400" />
            <button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Hide new password" : "Show new password"} aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-400 hover:text-cyan-300">
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
          <div className="mt-3 rounded-lg border border-slate-700 bg-slate-800/60 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Password must contain</p>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {passwordRules.map((rule) => {
                const passed = rule.test(password);
                return <li key={rule.label} className={`flex items-center gap-2 text-xs ${passed ? "text-emerald-400" : "text-slate-400"}`}>{passed ? <Check size={14} /> : <X size={14} />}{rule.label}</li>;
              })}
            </ul>
          </div>
        </div>

        <div>
          <label htmlFor="confirm-password" className="mb-2 block text-sm text-slate-300">Confirm new password</label>
          <div className="relative">
            <input id="confirm-password" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-800 py-3 pl-4 pr-12 text-white outline-none focus:border-cyan-400" />
            <button type="button" onClick={() => setShowConfirmPassword((shown) => !shown)} aria-label={showConfirmPassword ? "Hide confirmation password" : "Show confirmation password"} aria-pressed={showConfirmPassword} className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-400 hover:text-cyan-300">
              {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>

        {error && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}
        {message && <p role="status" className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-400">{message}</p>}

        <button type="submit" disabled={loading || !passwordIsValid || password !== confirmPassword} className="w-full rounded-lg bg-cyan-500 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50">
          {loading ? "Updating password..." : "Update password"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        <Link href="/login" className="font-semibold text-cyan-400 hover:text-cyan-300">Return to login</Link>
      </p>
    </div>
  );
}
