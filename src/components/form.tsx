import { useId, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type FieldProps = { label: string; value: string; onChange: (value: string) => void; hint?: ReactNode; error?: string; multiline?: boolean };

/** A text field for a form whose result follows every change. */
export function Field({ label, value, onChange, hint, error, multiline }: FieldProps) {
  const id = useId();
  const Control = multiline ? Textarea : Input;
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm text-muted-foreground">
        {label}
      </label>
      <Control
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-hint`}
        className={`font-mono text-base md:text-sm ${multiline ? "field-sizing-fixed h-24" : "h-10"}`}
      />
      <div id={`${id}-hint`} className="mt-1 text-sm text-muted-foreground">
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        {hint}
      </div>
    </div>
  );
}

export function CheckBox({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex min-h-9 items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="size-5 shrink-0 accent-primary" />
      <span className="min-w-0">{label}</span>
    </label>
  );
}

type ChoiceProps<Id extends string> = { legend: string; options: readonly { id: Id; label: string }[]; value: Id; onChange: (value: Id) => void };

/** One of a few options, all visible. */
export function Choice<Id extends string>({ legend, options, value, onChange }: ChoiceProps<Id>) {
  const name = useId();
  return (
    <Group legend={legend}>
      {options.map((option) => (
        <label key={option.id} className="flex min-h-9 items-center gap-2 text-sm">
          <input type="radio" name={name} checked={value === option.id} onChange={() => onChange(option.id)} className="size-4 shrink-0 accent-primary" />
          <span className="min-w-0">{option.label}</span>
        </label>
      ))}
    </Group>
  );
}

export function Group({ legend, children, className }: { legend: string; children: ReactNode; className?: string }) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm text-muted-foreground">{legend}</legend>
      <div className={className}>{children}</div>
    </fieldset>
  );
}
