"use client";

import { fileReportTool } from "@/components/file-report-tool";
import { describeFile } from "./describe";

export const FileTypeChecker = fileReportTool({
  slug: "file-type",
  label: "File",
  hint: "Up to 500 MB. The file is only read, not opened.",
  sample: { label: "Try a fake invitation", file: "invitation.bin", name: "Wedding Invitation.pdf" },
  maxMegabytes: 500,
  about: "Knows about 70 common types. It does not look for viruses.",
  risk: true,
  read: describeFile,
});
