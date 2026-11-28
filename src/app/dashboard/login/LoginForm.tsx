"use client";

import { useActionState } from "react";
import { FiAlertCircle } from "react-icons/fi";
import { loginAction } from "./actions";

const inputCls =
  "w-full rounded-xl border border-line-strong bg-raised px-3.5 py-3 text-[15px] text-ink outline-none transition " +
  "hover:border-ink/30 focus:border-ink focus:ring-[3px] focus:ring-signal/20 aria-[invalid=true]:border-err";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, null);
  const invalid = state?.error ? true : undefined;

  return (
    <form action={formAction} className="w-full max-w-[400px]">
      <div className="text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-[13px] bg-ink font-display text-xl font-bold text-paper" aria-hidden>
          C
        </span>
        <h1 className="display mt-[18px] text-[30px]">Dashboard</h1>
        <p className="mt-1.5 text-sm text-ink-soft">Owner access only.</p>
      </div>

      <div className="mt-8 space-y-4">
        {state?.error && (
          <p role="alert" className="flex items-center gap-2.5 rounded-xl bg-err-bg px-4 py-3 text-sm font-semibold text-err">
            <FiAlertCircle className="shrink-0" size={17} />
            {state.error}
          </p>
        )}

        <label className="block space-y-[7px]">
          <span className="text-[13px] font-semibold">Username or email</span>
          <input
            name="username"
            type="text"
            // React resets the form after each submit; keep the username that was typed.
            key={state?.username}
            defaultValue={state?.username ?? ""}
            autoCapitalize="none"
            spellCheck={false}
            autoComplete="username"
            required
            aria-invalid={invalid}
            className={inputCls}
          />
        </label>
        <label className="block space-y-[7px]">
          <span className="text-[13px] font-semibold">Password</span>
          <input name="password" type="password" autoComplete="current-password" required aria-invalid={invalid} className={inputCls} />
        </label>

        <button
          type="submit"
          disabled={pending}
          className="h-[46px] w-full rounded-xl bg-ink text-[15px] font-semibold text-paper transition-colors hover:bg-ink-hover disabled:opacity-60"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </div>
      <p className="mt-6 text-center text-xs text-muted">There is no sign-up. Ask the site owner for access.</p>
    </form>
  );
}
