"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FiKey, FiLogOut } from "react-icons/fi";
import { changePasswordAction, logoutAction } from "@/app/dashboard/(app)/actions";
import { useEditor } from "../EditorContext";
import { Button, Card, PageHeader, TextInput } from "../fields";

export function Account() {
  const { user, dirty, confirm } = useEditor();
  const [leaving, setLeaving] = useState(false);

  const signOut = async () => {
    const ok = await confirm({
      title: "Sign out?",
      body: dirty ? "You have unsaved changes. They are lost if you sign out now." : "You will need your email and password to get back in.",
      confirmLabel: "Sign out",
      danger: dirty,
    });
    if (!ok) return;
    setLeaving(true);
    await logoutAction();
  };

  return (
    <div>
      <PageHeader title="Account" description="This dashboard has a single owner account. There is no sign-up page." />
      <div className="space-y-5">
        <Card title="Signed in as">
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[8rem_1fr]">
            <dt className="text-slate-500">Name</dt><dd className="text-slate-200">{user.displayName || "—"}</dd>
            <dt className="text-slate-500">Email</dt><dd className="break-all text-slate-200">{user.email}</dd>
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            To change the email or reset a forgotten password, run <code className="rounded bg-slate-950/60 px-1.5 py-0.5 text-slate-300">npm run admin:set -- &lt;email&gt; &lt;password&gt;</code> on the server.
          </p>
        </Card>
        <Card title="Password" description="Changing it signs out every other device.">
          <Button href="/dashboard/account/password"><FiKey /> Change password</Button>
        </Card>
        <Card title="Session" description="Sessions expire after 7 days.">
          <Button variant="danger" disabled={leaving} onClick={() => { void signOut(); }}><FiLogOut /> {leaving ? "Signing out…" : "Sign out"}</Button>
        </Card>
      </div>
    </div>
  );
}

export function AccountPassword() {
  const { notify } = useEditor();
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const back = { href: "/dashboard/account", label: "Account" };

  const rules = [
    { ok: next.length >= 12, text: "At least 12 characters" },
    { ok: /[a-z]/.test(next) && /[A-Z]/.test(next), text: "Upper and lower case letters" },
    { ok: /\d/.test(next), text: "A number" },
    { ok: next !== "" && next === repeat, text: "Both entries match" },
  ];
  const ready = Boolean(current) && rules.every((r) => r.ok);

  const submit = async () => {
    setError(null);
    setPending(true);
    try {
      const res = await changePasswordAction(current, next);
      if (!res.ok) return setError(res.error);
      notify("Password changed. Other devices were signed out.", "success");
      router.push(back.href);
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (ready && !pending) void submit(); }}>
      <PageHeader back={back} title="Change password" description="You stay signed in here; every other session is signed out." />
      <Card className="max-w-md space-y-4">
        <TextInput label="Current password" type="password" autoComplete="current-password" value={current} onChange={setCurrent} />
        <TextInput label="New password" type="password" autoComplete="new-password" value={next} onChange={setNext} />
        <TextInput label="Repeat new password" type="password" autoComplete="new-password" value={repeat} onChange={setRepeat} />
        <ul className="space-y-1 text-xs">
          {rules.map((r) => (
            <li key={r.text} className={r.ok ? "text-emerald-300" : "text-slate-500"}>{r.ok ? "✓" : "○"} {r.text}</li>
          ))}
        </ul>
        {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        <div className="flex gap-2">
          <Button type="submit" variant="primary" disabled={!ready || pending}>{pending ? "Updating…" : "Update password"}</Button>
          <Button href={back.href} variant="ghost">Cancel</Button>
        </div>
      </Card>
    </form>
  );
}
