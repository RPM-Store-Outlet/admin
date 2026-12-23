"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";

function safeNext(v) {
  return typeof v === "string" && v.startsWith("/") && !v.startsWith("//") && v !== "/login" ? v : "/";
}

function LoginForm() {
  const { user, isLoaded, login } = useAuth();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isLoaded && user) router.replace(next);
  }, [isLoaded, user, next, router]);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!identifier.trim() || !password) return setError("Enter your mobile number and password.");
    setBusy(true);
    try {
      await login(identifier, password);
      router.replace(next);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-900 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="RPM Sports Outlet" className="h-16 w-16 rounded-full ring-4 ring-brand-red/40" />
          <h1 className="mt-4 text-2xl font-extrabold">RPM Sports Admin</h1>
          <p className="mt-1 text-sm text-gray-400">Manage orders, products and customers</p>
        </div>
        <form onSubmit={submit} noValidate className="card space-y-4 p-6">
          <label className="block">
            <span className="label">Mobile number or email</span>
            <input className="input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" placeholder="98765 43210" autoFocus />
          </label>
          <label className="block">
            <span className="label">Password</span>
            <span className="relative block">
              <input
                className="input pr-16"
                type={show ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-500">
                {show ? "Hide" : "Show"}
              </button>
            </span>
          </label>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full py-2.5">
            {busy ? "Logging in…" : "Log in"}
          </button>
        </form>
        <p className="mt-4 text-center text-xs text-gray-500">Only accounts with admin access can log in here.</p>
        <details className="mt-3 rounded-lg bg-white/5 px-4 py-3 text-xs text-gray-400">
          <summary className="cursor-pointer text-center font-semibold text-gray-300">Forgot password?</summary>
          <div className="mt-3 space-y-2 leading-relaxed">
            <p>Another admin can set a new one: Customers → open your name → Reset password.</p>
            <p>
              Or, on the computer running the shop, stop the backend and run this in the <span className="font-mono">backend</span> folder:
            </p>
            <code className="block break-all rounded bg-black/40 px-2 py-1.5 font-mono text-[11px] text-gray-200">
              npm run create-admin -- --phone YOUR_NUMBER --password NEW_PASSWORD
            </code>
          </div>
        </details>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
