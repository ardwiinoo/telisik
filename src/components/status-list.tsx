"use client";

import Link from "next/link";
import { plural } from "@/lib/format";
import { SERVICES, timeAgo, type Status } from "@/lib/services";
import { findTool, toolHref } from "@/tools/registry";
import { Footnote, Notice } from "./result";
import { StatusLabel } from "./service-status";
import { Button } from "./ui/button";
import { useServices } from "./use-services";

const REFRESH_MS = 60_000;
const ORDER: Status[] = ["down", "slow", "up", "unknown", "not-configured"];

export function StatusList() {
  const services = useServices(REFRESH_MS);
  if (services.status === "loading") return <p role="status">Loading the status</p>;
  if (services.status === "failed" || !services.answer.services)
    return (
      <div role="alert">
        <Notice tone="danger" title="The status could not be loaded">
          The tools may still work. Check your connection, then try again.
        </Notice>
        <Button variant="outline" className="mt-4 h-10" onClick={services.reload}>
          Try again
        </Button>
      </div>
    );

  const states = services.answer.services;
  const count = (status: Status) => states.filter((state) => state.status === status).length;
  const [down, slow, up] = [count("down"), count("slow"), count("up")];
  const problems = [down && `${plural(down, "service is", "services are")} down`, slow && `${plural(slow, "service is", "services are")} slow`].filter(Boolean).join(" and ");
  const sorted = [...states].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));
  return (
    <>
      <div role="status" className="mb-6">
        <Notice tone={down ? "danger" : up || slow ? "accent" : "neutral"} title={problems || (up ? "All checked services are up" : "Nothing has been checked yet")}>
          {problems ? "Tools that depend on them can fail or take longer. The others are not affected." : !up && "The first results arrive within a minute."}
        </Notice>
      </div>
      <ul className="divide-y border-y">
        {sorted.map(({ id, status, latencyMs, checkedAt }) => {
          const { name, tools, hasQuota } = SERVICES.find((service) => service.id === id)!;
          return (
            <li key={id} className="py-3 text-sm leading-7 sm:grid sm:grid-cols-[11rem_9rem_minmax(0,1fr)] sm:gap-x-4">
              <h2 className="font-medium">{name}</h2>
              <p>
                <StatusLabel status={status} />
                {latencyMs !== null && status !== "down" && <span className="ml-3 font-mono text-muted-foreground">{latencyMs < 1_000 ? `${latencyMs} ms` : `${(latencyMs / 1_000).toFixed(1)} s`}</span>}
              </p>
              <div className="text-muted-foreground">
                <p>
                  {status === "not-configured"
                    ? "Telisik has no access to this service yet"
                    : checkedAt
                      ? `${hasQuota ? "Last used" : "Checked"} ${timeAgo(checkedAt, services.at)}`
                      : hasQuota
                        ? "Not used in the last day"
                        : "Waiting for the first check"}
                </p>
                <ul className="flex flex-wrap gap-x-4">
                  {tools.map((slug) => (
                    <li key={slug}>
                      <Link href={toolHref(slug)} className="text-primary underline-offset-4 hover:underline">
                        {findTool(slug)?.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ul>
      <Footnote>
        Services are checked every 5 minutes. Slow means more than 3 seconds, or that a service limits our requests. AbuseIPDB, urlscan.io and VirusTotal have a quota, so their status comes from the last time someone used the tool. DNS Propagation and Username Checker ask many services and show each answer themselves.
      </Footnote>
    </>
  );
}
