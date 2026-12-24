"use client";

import { DownloadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ExportJsonButton({ data, filename }: { data: unknown; filename: string }) {
  function download() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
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
