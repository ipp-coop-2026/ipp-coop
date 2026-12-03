/**
 * P06 page parts in Launchpad's look (Group 2's kit in src/components/p02/ui.tsx and AppShell's status
 * colours). Nothing here stores data.
 */
import { Link, useRouterState } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";
import { Status } from "@/components/AppShell";
import { focus } from "@/components/p02/ui";
import { STUDENTS } from "@/lib/p06";

export { focus, inputCls, Panel, primaryBtn, quietBtn } from "@/components/p02/ui";

/** One colour per word across P06. */
export function P06Status({ children }: { children: string }) {
  const t = children.toLowerCase();
  const tone = /(not demonstrated)/.test(t)
    ? "red"
    : /(not started|^demo$)/.test(t)
      ? "gray"
      : /(demonstrated|resolved|completed|shared)/.test(t)
        ? "green"
        : /(revision|pending|training|acknowledged|in progress|desirable)/.test(t)
          ? "amber"
          : /(sent|new|mandatory)/.test(t)
            ? "blue"
            : "green";
  return <Status tone={tone}>{children}</Status>;
}

export const outcomeLabel = (o: string) =>
  ({
    pending: "Pending review",
    revision_requested: "Revision requested",
    demonstrated: "Demonstrated",
    not_demonstrated: "Not demonstrated",
  })[o] ?? o;
export const gapLabel = (s: string) =>
  ({ sent: "New from P05", acknowledged: "Training started", resolved: "Resolved" })[s] ?? s;

const AREAS = [
  { to: "/p06", label: "Student", match: (p: string) => p === "/p06" || p === "/p06/" },
  { to: "/p06/review", label: "P06 reviewer", match: (p: string) => p.startsWith("/p06/review") },
] as const;

export function P06Header({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="mb-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Skills training · viewing as:
        </span>
        <nav
          aria-label="Skills training roles"
          className="flex flex-wrap rounded-full border border-border bg-muted p-0.5"
        >
          {AREAS.map((a) => (
            <Link
              key={a.to}
              to={a.to}
              aria-current={a.match(path) ? "page" : undefined}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${focus} ${a.match(path) ? "bg-card text-heading shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              {a.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary">
            Internship preparation · Team 6
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-heading md:text-4xl">
            {title}
          </h1>
          <p className="mt-2 max-w-3xl text-muted-foreground">{subtitle}</p>
        </div>
        {actions}
      </div>
    </div>
  );
}

export type Flash = { ok: boolean; msg: string } | null;

export function FlashBar({ flash }: { flash: Flash }) {
  if (!flash) return null;
  return (
    <p
      role="status"
      className={`mb-4 flex items-start gap-2 rounded-xl px-4 py-3 text-sm ${flash.ok ? "bg-status text-status-foreground" : "bg-danger text-danger-foreground"}`}
    >
      {flash.ok ? (
        <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
      ) : (
        <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
      )}
      {flash.msg}
    </p>
  );
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: [T, string][];
  value: T;
  onChange: (t: T) => void;
  label: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="mb-4 flex flex-wrap gap-1 border-b border-border"
    >
      {tabs.map(([id, text]) => (
        <button
          key={id}
          role="tab"
          type="button"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold ${focus} ${value === id ? "border-primary text-heading" : "border-transparent text-muted-foreground hover:text-foreground"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="mb-3">
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-heading">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p
          id={`${id}-err`}
          role="alert"
          className="mt-1 text-xs font-medium text-danger-foreground"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export const errProps = (id: string, error?: string | undefined) =>
  error ? { "aria-invalid": true as const, "aria-describedby": `${id}-err` } : {};

export function ProgressBar({ pct, label }: { pct: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2 w-full overflow-hidden rounded-full bg-muted"
    >
      <span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function StudentSelect({
  value,
  onChange,
  id = "p06-student",
}: {
  value: string;
  onChange: (id: string) => void;
  id?: string;
}) {
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-sm">
      <span className="font-medium text-heading">Student</span>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`rounded-lg border border-input bg-card px-3 py-1.5 text-sm ${focus}`}
      >
        {STUDENTS.map((s) => (
          <option key={s.student_id} value={s.student_id}>
            {s.name} ({s.student_id})
          </option>
        ))}
      </select>
    </label>
  );
}

export function Loading() {
  return (
    <p role="status" className="text-sm text-muted-foreground">
      Loading…
    </p>
  );
}

export const fmtDay = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "—";

/** Downloads JSON from the browser (readiness export). */
export function downloadJson(data: unknown, name: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
