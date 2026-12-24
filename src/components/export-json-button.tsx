"use client";

import { DownloadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = { filename: string } & (
  | { data: unknown; json?: never }
  /** Ready-made JSON text, for when parsing it would change large numbers. */
  | { json: string; data?: never }
);

export function ExportJsonButton({ data, json, filename }: Props) {
  function download() {
    const blob = new Blob([json ?? JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Button variant="outline" size="sm" onClick={download}>
      <DownloadIcon aria-hidden />
      Export JSON
    </Button>
  );
}
