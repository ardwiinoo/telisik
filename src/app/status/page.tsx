import type { Metadata } from "next";
import { StatusList } from "@/components/status-list";

export const metadata: Metadata = { title: "Service status", description: "Whether the services behind Telisik's tools are working." };

export default function StatusPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Service status</h1>
      <p className="mt-1 mb-6 text-muted-foreground">Some tools depend on services of others. Tools that are not listed here work without them.</p>
      <StatusList />
    </>
  );
}
