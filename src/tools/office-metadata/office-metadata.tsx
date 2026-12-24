"use client";

import { fileReportTool } from "@/components/file-report-tool";
import { describeOffice } from "./describe";

export const OfficeMetadata = fileReportTool({
  slug: "office-metadata",
  label: "Office file",
  accept: ".docx,.docm,.dotx,.xlsx,.xlsm,.pptx,.pptm,.ppsx,.odt,.ods,.odp",
  hint: "Word, Excel, PowerPoint or OpenDocument, up to 100 MB.",
  sample: { label: "Try an example", file: "proposal.docx" },
  maxMegabytes: 100,
  about: "These details can be changed by anyone, so they are a hint and no proof. Text in white letters or behind a picture is not found.",
  read: async (file) => describeOffice(new Uint8Array(await file.arrayBuffer()), file.name),
});
