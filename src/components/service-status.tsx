"use client";

import Link from "next/link";
import { STATUS_LABELS, servicesOf, timeAgo, type Status } from "@/lib/services";
import { useServices } from "./use-services";

const DOTS: Record<Status, string> = {
  up: "bg-foreground",
  slow: "bg-primary",
  down: "bg-destructive",
  unknown: "border border-muted-foreground",
  "not-configured": "border border-muted-foreground",
};

/** The word says it, the dot only helps to scan. */
export function StatusLabel({ status }: { status: Status }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden className={`size-2 shrink-0 rounded-full ${DOTS[status]}`} />
      {STATUS_LABELS[status]}
    </span>
  );
}

/** How the services of one tool are doing. The names are there from the start, so nothing jumps when the statuses arrive. */
export function ToolStatus({ slug }: { slug: string }) {
  const services = useServices();
  const states = services.status === "done" ? services.answer.services : null;
  return (
    <ul className="-mt-4 mb-6 flex flex-wrap gap-x-6 text-sm leading-7 text-muted-foreground">
      {servicesOf(slug).map(({ id, name }) => {
        const state = states?.find((item) => item.id === id);
        return (
          <li key={id} className="flex flex-wrap gap-x-2">
            <Link href="/status" prefetch={false} className="underline-offset-4 hover:underline">
              {name}
            </Link>
            {state && (
              <span className="text-foreground">
                <StatusLabel status={state.status} />
              </span>
            )}
            {state?.checkedAt && services.status === "done" && (state.status === "slow" || state.status === "down") && <span>checked {timeAgo(state.checkedAt, services.at)}</span>}
          </li>
        );
      })}
    </ul>
  );
}
