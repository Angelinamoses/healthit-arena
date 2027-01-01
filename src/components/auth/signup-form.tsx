"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Check, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const passwordRules = [
  { label: "At least 8 characters", test: (value: string) => value.length >= 8 },
  { label: "One uppercase letter (A–Z)", test: (value: string) => /[A-Z]/.test(value) },
  { label: "One lowercase letter (a–z)", test: (value: string) => /[a-z]/.test(value) },
  { label: "One number (0–9)", test: (value: string) => /\d/.test(value) },
  { label: "One special character (!@#$...)", test: (value: string) => /[^A-Za-z0-9]/.test(value) },
];

export default function SignupForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const passwordIsValid = passwordRules.every((rule) => rule.test(password));

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!passwordIsValid) {
      setError("Please meet all password requirements before creating your account.");
      return;
    }

    setLoading(true);
    const supabase = createClient();

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    if (data.user && !data.session) {
      setMessage("Account created! Check your email and click the verification link to activate your account.");
      return;
    }

    window.location.href = "/dashboard";
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8 shadow-xl">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-white">Join HealthIT Arena</h1>
        <p className="mt-2 text-slate-400">Create your account and start learning.</p>
      </div>

      <form onSubmit={handleSignup} className="space-y-5">
        <div>
          <label htmlFor="signup-name" className="mb-2 block text-sm text-slate-300">Full name</label>
          <input id="signup-name" type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-cyan-400" />
        </div>

        <div>
          <label htmlFor="signup-email" className="mb-2 block text-sm text-slate-300">Email address</label>
          <input id="signup-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-cyan-400" />
        </div>

        <div>
          <label htmlFor="signup-password" className="mb-2 block text-sm text-slate-300">Password</label>
          <div className="relative">
            <input id="signup-password" type={showPassword ? "text" : "password"} required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Create a strong password" aria-describedby="password-rules" className="w-full rounded-lg border border-slate-700 bg-slate-800 py-3 pl-4 pr-12 text-white outline-none focus:border-cyan-400" />
            <button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-400 hover:text-cyan-300">
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          <div id="password-rules" className="mt-3 rounded-lg border border-slate-700 bg-slate-800/60 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Password must contain</p>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {passwordRules.map((rule) => {
                const passed = rule.test(password);
                return (
                  <li key={rule.label} className={`flex items-center gap-2 text-xs ${passed ? "text-emerald-400" : "text-slate-400"}`}>
                    {passed ? <Check size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />}
                    {rule.label}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {error && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}
        {message && <p role="status" className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-400">{message}</p>}

        <button type="submit" disabled={loading || !passwordIsValid} className="w-full rounded-lg bg-cyan-500 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50">
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-cyan-400 hover:text-cyan-300">Log in</Link>
      </p>
    </div>
  );
}
