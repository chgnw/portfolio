"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { FiArrowDown, FiArrowLeft, FiArrowUp, FiChevronDown, FiChevronUp, FiPlus, FiTrash2 } from "react-icons/fi";
import { useEditor } from "./EditorContext";

export const inputCls =
  "w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 transition " +
  "hover:border-slate-600 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/25";
export const labelCls = "block text-[13px] font-medium text-slate-300";

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelCls}>{label}</label>
      {children(id)}
      {hint && <p className="text-xs leading-relaxed text-slate-500">{hint}</p>}
    </div>
  );
}

export function TextInput({
  label, value, onChange, placeholder, hint, type = "text", maxLength, autoComplete,
}: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; hint?: ReactNode; type?: string;
  maxLength?: number; autoComplete?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      {(id) => (
        <input id={id} type={type} className={inputCls} value={value} placeholder={placeholder} maxLength={maxLength}
          autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

export function TextArea({
  label, value, onChange, placeholder, hint, rows = 4, maxLength,
}: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; hint?: ReactNode; rows?: number; maxLength?: number }) {
  return (
    <Field label={label} hint={hint ?? (maxLength && value.length > maxLength * 0.8 ? `${value.length} / ${maxLength}` : undefined)}>
      {(id) => (
        <textarea id={id} rows={rows} className={`${inputCls} resize-y leading-relaxed`} value={value} placeholder={placeholder}
          maxLength={maxLength} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 shrink-0 rounded-full transition disabled:opacity-40 ${checked ? "bg-emerald-500" : "bg-slate-600"}`}
    >
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? "left-[18px]" : "left-0.5"}`} />
    </button>
  );
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <div className="flex items-center gap-3">
      <Switch checked={checked} onChange={onChange} label={label} />
      <div>
        <button type="button" className="text-left text-sm text-slate-200" onClick={() => onChange(!checked)}>{label}</button>
        {hint && <p className="text-xs text-slate-500">{hint}</p>}
      </div>
    </div>
  );
}

export function Select({
  label, value, onChange, options, hint,
}: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; hint?: ReactNode }) {
  return (
    <Field label={label} hint={hint}>
      {(id) => (
        <select id={id} className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      )}
    </Field>
  );
}

type Variant = "primary" | "secondary" | "danger" | "ghost" | "success";
const variants: Record<Variant, string> = {
  primary: "bg-sky-500 text-slate-950 hover:bg-sky-400 shadow-sm shadow-sky-500/20",
  success: "bg-emerald-400 text-slate-950 hover:bg-emerald-300 shadow-sm shadow-emerald-500/20",
  secondary: "border border-slate-700 bg-slate-800 text-slate-100 hover:border-slate-600 hover:bg-slate-700",
  danger: "border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20",
  ghost: "text-slate-300 hover:bg-slate-800 hover:text-slate-100",
};
const sizes = { sm: "px-2.5 py-1.5 text-[13px]", md: "px-3.5 py-2 text-sm", icon: "h-8 w-8 text-sm" };

export function Button({
  children, onClick, variant = "secondary", size = "md", disabled, type = "button", title, className = "", href, external, autoFocus,
}: {
  children: ReactNode; onClick?: () => void; variant?: Variant; size?: keyof typeof sizes; disabled?: boolean;
  type?: "button" | "submit"; title?: string; className?: string;
  /** Renders a link instead of a button. */
  href?: string; external?: boolean; autoFocus?: boolean;
}) {
  const cls = `inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg font-medium transition disabled:cursor-not-allowed disabled:opacity-45 ${variants[variant]} ${sizes[size]} ${className}`;
  if (href && !disabled) {
    return external
      ? <a href={href} target="_blank" rel="noopener noreferrer" title={title} aria-label={size === "icon" ? title : undefined} className={cls}>{children}</a>
      : <Link href={href} title={title} aria-label={size === "icon" ? title : undefined} className={cls} onClick={onClick}>{children}</Link>;
  }
  return (
    <button type={type} title={title} aria-label={size === "icon" ? title : undefined} onClick={onClick} disabled={disabled} autoFocus={autoFocus} className={cls}>
      {children}
    </button>
  );
}

const badgeTones = {
  neutral: "border-slate-700 bg-slate-800 text-slate-300",
  success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  warning: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  info: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  danger: "border-red-500/30 bg-red-500/10 text-red-300",
};
export function Badge({ children, tone = "neutral", className = "" }: { children: ReactNode; tone?: keyof typeof badgeTones; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${badgeTones[tone]} ${className}`}>
      {children}
    </span>
  );
}

/** Page title block: optional back link, title, description and actions on the right. */
export function PageHeader({
  title, description, actions, back, badge,
}: { title: ReactNode; description?: ReactNode; actions?: ReactNode; back?: { href: string; label: string }; badge?: ReactNode }) {
  return (
    <div className="mb-6">
      {back && (
        <Link href={back.href} className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-slate-400 transition hover:text-sky-300">
          <FiArrowLeft /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-100">{title}</h1>
            {badge}
          </div>
          {description && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-400">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Card({ children, className = "", title, description }: { children: ReactNode; className?: string; title?: string; description?: ReactNode }) {
  return (
    <section className={`rounded-xl border border-slate-800 bg-slate-900/60 p-5 ${className}`}>
      {title && (
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-slate-100">{title}</h2>
          {description && <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-700 px-6 py-12 text-center">
      {icon && <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-800 text-lg text-slate-400">{icon}</div>}
      <p className="font-medium text-slate-200">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-slate-500">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/**
 * Inline list editor for small nested lists (project links, detail sections):
 * add / remove / reorder / collapse.
 */
export function ListEditor<T extends { id: string }>({
  items, onChange, renderItem, title, create, addLabel = "Add", empty = "Nothing here yet.",
}: {
  items: T[];
  onChange: (items: T[]) => void;
  renderItem: (item: T, update: (patch: Partial<T>) => void, index: number) => ReactNode;
  title: (item: T) => string;
  create: () => T;
  addLabel?: string;
  empty?: string;
}) {
  const { confirm } = useEditor();
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setOpen((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-2">
      {items.length === 0 && <p className="text-sm italic text-slate-500">{empty}</p>}
      {items.map((item, i) => {
        const isOpen = open.has(item.id);
        return (
          <div key={item.id} className="rounded-lg border border-slate-800 bg-slate-950/40">
            <div className="flex items-center gap-1 px-2 py-1.5">
              <button type="button" onClick={() => toggle(item.id)} aria-expanded={isOpen}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1 py-1 text-left text-sm font-medium text-slate-200">
                {isOpen ? <FiChevronUp className="shrink-0 text-slate-500" /> : <FiChevronDown className="shrink-0 text-slate-500" />}
                <span className="truncate">{title(item) || <span className="italic text-slate-500">Untitled</span>}</span>
              </button>
              <Button variant="ghost" size="icon" title="Move up" onClick={() => move(i, -1)} disabled={i === 0}><FiArrowUp /></Button>
              <Button variant="ghost" size="icon" title="Move down" onClick={() => move(i, 1)} disabled={i === items.length - 1}><FiArrowDown /></Button>
              <Button variant="ghost" size="icon" title="Remove" onClick={async () => {
                if (await confirm({ title: `Remove "${title(item) || "this item"}"?`, confirmLabel: "Remove", danger: true })) {
                  onChange(items.filter((x) => x.id !== item.id));
                }
              }}><FiTrash2 className="text-red-400" /></Button>
            </div>
            {isOpen && (
              <div className="space-y-4 border-t border-slate-800 p-4">
                {renderItem(item, (patch) => onChange(items.map((x) => (x.id === item.id ? { ...x, ...patch } : x))), i)}
              </div>
            )}
          </div>
        );
      })}
      <Button size="sm" onClick={() => {
        const item = create();
        onChange([...items, item]);
        setOpen((prev) => new Set(prev).add(item.id));
      }}>
        <FiPlus /> {addLabel}
      </Button>
    </div>
  );
}
