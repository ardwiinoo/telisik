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
