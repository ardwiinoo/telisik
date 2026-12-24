import { formatTime } from "@/lib/format";
import { CopyButton } from "./copy-button";

const TONES = { danger: "border-destructive", accent: "border-primary", neutral: "border-input" };

/** A finding or message set apart by a coloured edge. */
export function Notice({
  tone = "accent",
  title,
  children,
  role,
}: {
  tone?: keyof typeof TONES;
  title?: string;
  children?: React.ReactNode;
  role?: "alert" | "status";
}) {
  return (
    <div role={role} className={`border-l-2 pl-4 ${TONES[tone]}`}>
      {title && <p className="font-medium">{title}</p>}
      {children && <div className={title ? "mt-1 text-muted-foreground" : undefined}>{children}</div>}
    </div>
  );
}

export function ResultSection({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <div className="mb-2 flex min-h-8 flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Label and value pairs, each value with its own copy button. */
export function ValueList({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="divide-y border-y">
      {items.map(({ label, value }, index) => (
        <div key={index} className="py-2 sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-x-4">
          <dt className="text-sm leading-7 wrap-anywhere text-muted-foreground">{label}</dt>
          <dd className="flex items-start gap-x-3">
            <span className="min-w-0 flex-1 font-mono text-sm leading-7 wrap-anywhere">{value}</span>
            <CopyButton value={value} what={label} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Plain button for "try an example", set in the hint under a field. */
export function ExampleButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="text-foreground underline underline-offset-4">
      {children}
    </button>
  );
}

/** One value per row, each with its own copy button and an optional note. */
export function RowList({ items, what }: { items: { value: string; note?: React.ReactNode }[]; what: string }) {
  return (
    <ul className="divide-y border-y">
      {items.map(({ value, note }, index) => (
        <li key={index} className="flex flex-wrap items-start justify-end gap-x-3 py-1.5">
          <span className="min-w-0 flex-1 basis-40 font-mono text-sm leading-7 wrap-anywhere">{value}</span>
          {note && <span className="min-w-0 text-xs leading-7 wrap-anywhere text-muted-foreground">{note}</span>}
          <CopyButton value={value} what={`${what} ${value}`} />
        </li>
      ))}
    </ul>
  );
}

export function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-foreground underline underline-offset-4 wrap-anywhere">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** Small print under results: when they were fetched and what they do not cover. */
export function Footnote({ checkedAt, children }: { checkedAt?: string; children?: React.ReactNode }) {
  return (
    <p className="mt-6 text-sm text-muted-foreground">
      {checkedAt && `Checked ${formatTime(checkedAt)}. `}
      {children}
    </p>
  );
}
