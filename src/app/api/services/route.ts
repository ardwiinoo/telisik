import { notConfigured } from "@/server/api-keys";

// Keys only exist at run time, so this must not be decided while building.
export const dynamic = "force-dynamic";

/** Tells tool pages which tools cannot work yet because Telisik has no key for their service. */
export function GET() {
  return Response.json({ notConfigured: notConfigured().map(({ slug }) => slug) }, { headers: { "Cache-Control": "no-store" } });
}
