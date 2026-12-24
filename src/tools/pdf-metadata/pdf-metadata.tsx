"use client";

import { fileReportTool } from "@/components/file-report-tool";
import { describePdf } from "./describe";

async function loadLibrary() {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerPort ??= new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
  return pdfjs;
}

export const PdfMetadata = fileReportTool({
  slug: "pdf-metadata",
  label: "PDF file",
  accept: "application/pdf,.pdf",
  hint: "Up to 100 MB.",
  sample: { label: "Try an example", file: "report.pdf" },
  maxMegabytes: 100,
  about: "These details can be changed by anyone, so they are a hint and no proof.",
  read: async (file) => describePdf(new Uint8Array(await file.arrayBuffer()), file.name, await loadLibrary()),
});
