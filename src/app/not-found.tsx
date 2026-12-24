import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-3 text-muted-foreground">
        This address does not exist, or the tool is not available yet.
      </p>
      <Link href="/" className="mt-6 inline-block text-primary underline underline-offset-4">
        See all tools
      </Link>
    </>
  );
}
