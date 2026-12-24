import { CircleDashedIcon, InfoIcon, OctagonXIcon, ShieldCheckIcon, TriangleAlertIcon, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { LEVEL_LABELS, type Judgement, type Level } from "@/lib/verdict";
import "./verdict-aura.css";

/** Five different outlines, so the level can be seen without colour. */
const ICONS: Record<Level, LucideIcon> = { neutral: InfoIcon, safe: ShieldCheckIcon, caution: TriangleAlertIcon, danger: OctagonXIcon, failed: CircleDashedIcon };

type Props = { loading: string; /** Said about a check that takes long. */ waiting?: ReactNode } | (Judgement & { loading?: undefined; /** Buttons. */ children?: ReactNode });

/** The place of a verdict, with room for its light. Keep it on the page while it is empty, so that screen readers announce what appears in it. */
export function VerdictRegion({ children }: { children?: ReactNode }) {
  return (
    <div role="status" className="my-12 empty:my-0 sm:my-16 sm:empty:my-0">
      {children}
    </div>
  );
}

/** The result of a tool that judges a risk. Keep it mounted from loading to result, so that the colour flows over. */
export function VerdictAura(props: Props) {
  if (props.loading !== undefined)
    return (
      <Frame level="neutral" isLoading>
        <p className="wrap-anywhere">{props.loading}</p>
        {props.waiting && <p className="mt-1 text-sm text-muted-foreground">{props.waiting}</p>}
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
            <li key={reason} className="wrap-anywhere">
              {reason}
            </li>
          ))}
        </ul>
      )}
      {advice && (
        <p className="mt-4 border-t pt-3 text-sm leading-6 wrap-anywhere">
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
    <div className="aura" data-level={level} data-loading={isLoading}>
      <div aria-hidden className="aura-light" />
      <div className="aura-card p-4 sm:p-5">{children}</div>
    </div>
  );
}
