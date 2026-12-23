"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

const inputCls =
  "w-full rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200";

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [success, setSuccess] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    if (!String(form.get("email")).includes("@") || !form.get("password")) {
      setError("Enter your company email and password.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Unable to sign in.");
        setLoading(false);
        return;
      }
      // Show the check mark briefly before leaving the page.
      setSuccess(true);
      await new Promise((resolve) => setTimeout(resolve, 900));
      router.replace(data.mustChangePassword ? "/change-password" : "/home");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-10">
        <span aria-hidden="true" className="flex h-20 w-20 animate-[pop_0.4s_ease-out] items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg motion-reduce:animate-none">
          <svg viewBox="0 0 24 24" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 13l4 4L19 7" />
          </svg>
        </span>
        <p className="text-base font-semibold text-emerald-900">Signed in</p>
        <style>{"@keyframes pop{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.1);opacity:1}100%{transform:scale(1)}}"}</style>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">Company email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className={inputCls} placeholder="you@atlanticgrains.com" />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
        <div className="relative">
          <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required className={inputCls + " pr-16"}
            onKeyUp={(e) => setCapsLock(e.getModifierState("CapsLock"))} onBlur={() => setCapsLock(false)} />
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-3 text-xs font-medium text-emerald-700 hover:text-emerald-700">
            {show ? "Hide" : "Show"}
          </button>
        </div>
        {capsLock && <p role="status" className="mt-1.5 text-xs font-medium text-amber-700">Caps Lock is on.</p>}
      </div>
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow transition hover:-translate-y-0.5 hover:bg-emerald-800 hover:shadow-lg active:translate-y-0 motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading && <span aria-hidden="true" className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent align-[-3px]" />}
        {loading ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
