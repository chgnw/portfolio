"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FiKey, FiLogOut, FiTrash2, FiUserPlus } from "react-icons/fi";
import { addLoginAction, changePasswordAction, logoutAction, removeLoginAction } from "@/app/dashboard/(app)/actions";
import type { LoginSummary } from "@/lib/auth/users";
import { useEditor } from "../EditorContext";
import { Badge, Button, Card, PageHeader, TextInput } from "../fields";

const formatDate = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export function Account({ logins, currentUserId }: { logins: LoginSummary[]; currentUserId: string }) {
  const { user, dirty, confirm, notify } = useEditor();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);

  const signOut = async () => {
    const ok = await confirm({
      title: "Sign out?",
      body: dirty ? "You have unsaved changes. They are lost if you sign out now." : "You will need your username and password to get back in.",
      confirmLabel: "Sign out",
      danger: dirty,
    });
    if (!ok) return;
    setLeaving(true);
    await logoutAction();
  };

  const remove = async (login: LoginSummary) => {
    const ok = await confirm({
      title: `Remove ${login.username}?`,
      body: "This login stops working right away and is signed out everywhere. This can't be undone.",
      confirmLabel: "Remove login",
      danger: true,
    });
    if (!ok) return;
    setRemoving(login.id);
    try {
      const res = await removeLoginAction(login.id);
      if (!res.ok) return notify(res.error, "error");
      notify(`${login.username} removed.`, "success");
      router.refresh();
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div>
      <PageHeader title="Account" description="Everyone with a login here can edit and publish the portfolio. There is no sign-up page." />
      <div className="space-y-5">
        <Card
          title="Logins"
          description="Each login has its own password. Add your own e-mail, check it works, then remove the default administrator login."
        >
          <ul className="divide-y divide-line">
            {logins.map((login) => (
              <li key={login.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 break-all text-sm font-medium text-ink">
                    {login.username}
                    {login.id === currentUserId && <Badge tone="success">You</Badge>}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {login.lastLoginAt ? `Last signed in ${formatDate(login.lastLoginAt)}` : "Never signed in"}
                  </p>
                </div>
                {login.id !== currentUserId && (
                  <Button variant="ghost" size="icon" title={`Remove ${login.username}`} disabled={removing === login.id} onClick={() => { void remove(login); }}>
                    <FiTrash2 />
                  </Button>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <Button href="/dashboard/account/new-login"><FiUserPlus /> Add login</Button>
          </div>
        </Card>
        <Card title="Your password" description={`For ${user.username}. Changing it signs out every other device.`}>
          <Button href="/dashboard/account/password"><FiKey /> Change password</Button>
        </Card>
        <Card title="Session" description="Sessions expire after 7 days.">
          <Button variant="danger" disabled={leaving} onClick={() => { void signOut(); }}><FiLogOut /> {leaving ? "Signing out…" : "Sign out"}</Button>
        </Card>
      </div>
    </div>
  );
}

const passwordRules = (next: string, repeat: string) => [
  { ok: next.length >= 12, text: "At least 12 characters" },
  { ok: /[a-z]/.test(next) && /[A-Z]/.test(next), text: "Upper and lower case letters" },
  { ok: /\d/.test(next), text: "A number" },
  { ok: next !== "" && next === repeat, text: "Both entries match" },
];

function RuleList({ rules }: { rules: { ok: boolean; text: string }[] }) {
  return (
    <ul className="space-y-1 text-xs">
      {rules.map((r) => (
        <li key={r.text} className={r.ok ? "text-ok" : "text-muted"}>{r.ok ? "✓" : "○"} {r.text}</li>
      ))}
    </ul>
  );
}

export function AccountNewLogin() {
  const { notify } = useEditor();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const back = { href: "/dashboard/account", label: "Account" };
  const rules = passwordRules(password, repeat);
  const ready = username.trim().length >= 3 && rules.every((r) => r.ok);

  const submit = async () => {
    setError(null);
    setPending(true);
    try {
      const res = await addLoginAction(username, password);
      if (!res.ok) return setError(res.error);
      notify(`${username.trim().toLowerCase()} can now sign in.`, "success");
      router.push(back.href);
      router.refresh();
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (ready && !pending) void submit(); }}>
      <PageHeader back={back} title="Add login" description="Usually an e-mail address. It signs in with its own password." />
      <Card className="max-w-md space-y-4">
        <TextInput label="E-mail or username" autoComplete="off" value={username} maxLength={320} onChange={setUsername} />
        <TextInput label="Password" type="password" autoComplete="new-password" value={password} onChange={setPassword} />
        <TextInput label="Repeat password" type="password" autoComplete="new-password" value={repeat} onChange={setRepeat} />
        <RuleList rules={rules} />
        {error && <p role="alert" className="rounded-lg border border-err/30 bg-err-bg p-3 text-sm text-err">{error}</p>}
        <div className="flex gap-2">
          <Button type="submit" variant="primary" disabled={!ready || pending}>{pending ? "Adding…" : "Add login"}</Button>
          <Button href={back.href} variant="ghost">Cancel</Button>
        </div>
      </Card>
    </form>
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

  const rules = passwordRules(next, repeat);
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
        <RuleList rules={rules} />
        {error && <p role="alert" className="rounded-lg border border-err/30 bg-err-bg p-3 text-sm text-err">{error}</p>}
        <div className="flex gap-2">
          <Button type="submit" variant="primary" disabled={!ready || pending}>{pending ? "Updating…" : "Update password"}</Button>
          <Button href={back.href} variant="ghost">Cancel</Button>
        </div>
      </Card>
    </form>
  );
}
