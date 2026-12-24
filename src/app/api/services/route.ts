import type { ServicesAnswer } from "@/lib/services";
import { notConfigured } from "@/server/api-keys";
import { readStatuses } from "@/server/status";

// Keys only exist at run time, so this must not be decided while building.
export const dynamic = "force-dynamic";

/** Tells pages which tools have no key for their service, and how the services are doing. */
export async function GET() {
  const services = await readStatuses().catch(() => {
    console.error("[status] could not be read");
    return null;
  });
  const answer: ServicesAnswer = { notConfigured: notConfigured().map(({ slug }) => slug), services };
  return Response.json(answer, { headers: { "Cache-Control": "no-store" } });
}
