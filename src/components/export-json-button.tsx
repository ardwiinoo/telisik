"use client";

import { DownloadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveFile } from "@/lib/save-file";

type Props = { filename: string } & (
  | { data: unknown; json?: never }
  /** Ready-made JSON text, for when parsing it would change large numbers. */
  | { json: string; data?: never }
);

export function ExportJsonButton({ data, json, filename }: Props) {
  const download = () => saveFile(new Blob([json ?? JSON.stringify(data, null, 2)], { type: "application/json" }), filename);

  return (
    <Button variant="outline" size="sm" onClick={download}>
      <DownloadIcon aria-hidden />
      Export JSON
    </Button>
  );
}
