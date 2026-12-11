"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { FiArrowLeft, FiChevronDown, FiChevronUp, FiPlus, FiTrash2 } from "react-icons/fi";
import { useEditor } from "./EditorContext";
import { GripIcon, moveItem, useSortable } from "./sortable";

export const inputCls =
  "w-full rounded-[10px] border border-line-strong bg-paper px-3 py-2.5 text-sm text-ink placeholder:text-muted transition " +
  "hover:border-ink/30 focus:border-ink focus:outline-none focus:ring-[3px] focus:ring-signal/20 disabled:opacity-50";
export const labelCls = "block text-[13px] font-semibold text-ink";

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelCls}>{label}</label>
      {children(id)}
      {hint && <p className="text-xs leading-relaxed text-muted">{hint}</p>}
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

/** Row-selection checkbox; `indeterminate` shows a dash (some selected). */
export function Checkbox({ checked, indeterminate = false, onChange, label }: { checked: boolean; indeterminate?: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      title={label}
      checked={checked}
      ref={(el) => { if (el) el.indeterminate = indeterminate && !checked; }}
      onChange={(e) => onChange(e.target.checked)}
      className="h-4 w-4 shrink-0 cursor-pointer rounded accent-[var(--color-ink)]"
    />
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
      className={`relative h-[22px] w-[38px] shrink-0 rounded-full transition disabled:opacity-40 ${checked ? "bg-ink" : "bg-sand-deep"}`}
    >
      <span className={`absolute top-[3px] h-4 w-4 rounded-full bg-paper shadow-sm transition-all ${checked ? "left-[19px]" : "left-[3px]"}`} />
    </button>
  );
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <div className="flex items-center gap-3">
      <Switch checked={checked} onChange={onChange} label={label} />
      <div>
        <button type="button" className="text-left text-sm font-semibold text-ink" onClick={() => onChange(!checked)}>{label}</button>
        {hint && <p className="text-xs text-muted">{hint}</p>}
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

type Variant = "primary" | "secondary" | "danger" | "destructive" | "ghost" | "success";
/** "success" is the publish action: the one button in signal orange. */
const variants: Record<Variant, string> = {
  primary: "bg-ink text-paper hover:bg-ink-hover",
  success: "bg-signal text-ink hover:bg-[#d94d22]",
  secondary: "bg-sand text-ink hover:bg-sand-deep",
  danger: "border border-err/25 text-err hover:bg-err-bg",
  destructive: "bg-err text-paper hover:bg-[#8c1c1c]",
  ghost: "text-ink-soft hover:bg-sand hover:text-ink",
};
const sizes = { sm: "h-8 rounded-[9px] px-3 text-[13px]", md: "h-[38px] rounded-[10px] px-4 text-sm", icon: "h-8 w-8 rounded-lg text-[15px]" };

export function Button({
  children, onClick, variant = "secondary", size = "md", disabled, type = "button", title, className = "", href, external, autoFocus,
}: {
  children: ReactNode; onClick?: () => void; variant?: Variant; size?: keyof typeof sizes; disabled?: boolean;
  type?: "button" | "submit"; title?: string; className?: string;
  /** Renders a link instead of a button. */
  href?: string; external?: boolean; autoFocus?: boolean;
}) {
  const cls = `inline-flex shrink-0 items-center justify-center gap-1.5 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${variants[variant]} ${sizes[size]} ${className}`;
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
  neutral: "bg-sand text-muted",
  success: "bg-ok-bg text-ok",
  warning: "bg-warn-bg text-warn",
  info: "bg-sand text-ink-soft",
  danger: "bg-err-bg text-err",
};
export function Badge({ children, tone = "neutral", className = "" }: { children: ReactNode; tone?: keyof typeof badgeTones; className?: string }) {
  return (
    <span className={`inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold ${badgeTones[tone]} ${className}`}>
      {children}
    </span>
  );
}

/** Page title block: optional back link, title, description and actions on the right. */
export function PageHeader({
  title, description, actions, back, badge,
}: { title: ReactNode; description?: ReactNode; actions?: ReactNode; back?: { href: string; label: string }; badge?: ReactNode }) {
  return (
    <div className="mb-7">
      {back && (
        <Link href={back.href} className="mb-3.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-soft transition hover:text-ink">
          <FiArrowLeft /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="display text-[28px] tracking-[-0.03em] sm:text-[32px]">{title}</h1>
            {badge}
          </div>
          {description && <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-ink-soft">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Card({ children, className = "", title, description }: { children: ReactNode; className?: string; title?: string; description?: ReactNode }) {
  return (
    <section className={`rounded-2xl border border-line bg-raised p-5 sm:p-6 ${className}`}>
      {title && (
        <div className="mb-[18px]">
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          {description && <p className="mt-1 text-[13px] leading-relaxed text-muted">{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center">
      {icon && <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-full bg-sand text-lg text-ink-soft">{icon}</div>}
      <p className="text-base font-semibold text-ink">{title}</p>
      {body && <p className="mt-1.5 max-w-[44ch] text-sm leading-relaxed text-ink-soft">{body}</p>}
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
  const sortable = useSortable(items.length, (from, to) => onChange(moveItem(items, from, to)));

  return (
    <div className="space-y-2">
      {items.length === 0 && <p className="text-sm italic text-muted">{empty}</p>}
      {items.map((item, i) => {
        const isOpen = open.has(item.id);
        return (
          <div key={item.id} {...sortable.itemProps(i)}
            className="group/item relative rounded-xl border border-line bg-paper data-[dragging]:shadow-[0_18px_36px_-16px_rgb(29_28_26/0.45)]">
            {sortable.dropAt(i) && <span aria-hidden className={`pointer-events-none absolute inset-x-2 h-0.5 rounded-full bg-signal ${sortable.dropAt(i) === "before" ? "-top-1.5" : "-bottom-1.5"}`} />}
            <div className="flex items-center gap-1 px-2 py-1.5">
              {items.length > 1 && (
                <button {...sortable.handleProps(i, `Drag "${title(item) || "this item"}" to reorder`)}
                  className="flex h-8 w-6 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:text-ink group-data-[dragging]/item:text-ink">
                  <GripIcon size={18} />
                </button>
              )}
              <button type="button" onClick={() => toggle(item.id)} aria-expanded={isOpen}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1 py-1 text-left text-sm font-medium text-ink">
                {isOpen ? <FiChevronUp className="shrink-0 text-muted" /> : <FiChevronDown className="shrink-0 text-muted" />}
                <span className="truncate">{title(item) || <span className="italic text-muted">Untitled</span>}</span>
              </button>
              <Button variant="ghost" size="icon" title="Remove" onClick={async () => {
                if (await confirm({ title: `Remove "${title(item) || "this item"}"?`, confirmLabel: "Remove", danger: true })) {
                  onChange(items.filter((x) => x.id !== item.id));
                }
              }}><FiTrash2 className="text-err" /></Button>
            </div>
            {isOpen && (
              <div className="space-y-4 border-t border-line p-4">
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
