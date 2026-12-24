import type { Metadata } from "next";
import { VerdictPreview } from "./verdict-preview";

// For the owner to approve the look. Removed when the tools use it.
export const metadata: Metadata = { title: "Preview of the verdicts", robots: { index: false, follow: false } };

export default function VerdictPreviewPage() {
  return <VerdictPreview />;
}
