"use client";

import { useActionState } from "react";
import { FiLock } from "react-icons/fi";
import { loginAction } from "./actions";

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 outline-none transition hover:border-white/20 focus:border-primary focus:ring-2 focus:ring-primary/25";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, null);

  return (
    <form action={formAction} className="glass-effect w-full max-w-sm space-y-5 rounded-3xl p-8">
      <div className="space-y-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-500 text-slate-950">
          <FiLock size={22} />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-foreground/60">Owner access only.</p>
      </div>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-foreground/80">Email</span>
        <input
          name="email"
          type="email"
          // React resets the form after each submit; keep the email that was typed.
          key={state?.email}
          defaultValue={state?.email ?? ""}
          autoComplete="username"
          required
          className={inputCls}
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-foreground/80">Password</span>
        <input name="password" type="password" autoComplete="current-password" required className={inputCls} />
      </label>

      {state?.error && (
        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-white py-3 font-semibold text-slate-900 shadow-lg shadow-indigo-500/20 transition hover:bg-blue-50 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
