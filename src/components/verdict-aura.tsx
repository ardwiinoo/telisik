import { CircleDashedIcon, InfoIcon, OctagonXIcon, ShieldCheckIcon, TriangleAlertIcon, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { LEVEL_LABELS, type Level, type Verdict } from "@/lib/verdict";
import "./verdict-aura.css";

/** Five different outlines, so the level can be seen without colour. */
const ICONS: Record<Level, LucideIcon> = { neutral: InfoIcon, safe: ShieldCheckIcon, caution: TriangleAlertIcon, danger: OctagonXIcon, failed: CircleDashedIcon };

type Props =
  | { loading: string }
  | (Verdict & {
      loading?: undefined;
      /** The answer in one sentence. */
      title: string;
      /** What the user should do now. */
      advice?: ReactNode;
      children?: ReactNode;
    });

/** The result of a tool that judges a risk. Keep it mounted from loading to result, so that the colour flows over. */
export function VerdictAura(props: Props) {
  if (props.loading !== undefined)
    return (
      <Frame level="neutral" isLoading>
        <p className="text-muted-foreground">{props.loading}</p>
      </Frame>
    );
  const { level, title, reasons, advice, children } = props;
  const Icon = ICONS[level];
  return (
    <Frame level={level}>
      <p className="aura-ink flex items-center gap-2 text-sm font-medium">
        <Icon aria-hidden className="size-5 shrink-0" />
        {LEVEL_LABELS[level]}
      </p>
      <p className="mt-2 text-lg leading-snug font-semibold text-balance wrap-anywhere">{title}</p>
      {reasons.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-6 text-muted-foreground">
          {reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}
      {advice && (
        <p className="mt-4 border-t pt-3 text-sm leading-6">
          <span className="font-medium">What to do: </span>
          {advice}
        </p>
      )}
      {children}
    </Frame>
  );
}

function Frame({ level, isLoading, children }: { level: Level; isLoading?: true; children: ReactNode }) {
  return (
    <div className="aura" data-level={level} data-loading={isLoading} role="status">
      <div aria-hidden className="aura-light" />
      <div className="aura-card p-4 sm:p-5">{children}</div>
    </div>
  );
}
