"use client";

import { fileReportTool } from "@/components/file-report-tool";
import { fitWithin, IMAGE_TYPES, openImage, pixelsOf } from "@/lib/image";
import { explainCode } from "./explain";
import { findCode } from "./find-code";

const LONGEST_SIDE = 2_400;

export const QrCodeReader = fileReportTool({
  slug: "qr-code",
  label: "Picture with a QR code",
  accept: IMAGE_TYPES,
  hint: "A photo or screenshot. You can also paste a screenshot here.",
  paste: true,
  sample: { label: "Try an example", file: "qr.png" },
  maxMegabytes: 50,
  about: "The code is only read, not opened. If there are several in the picture, one of them is read.",
  risk: true,
  async read(file) {
    const image = await openImage(file);
    const { width, height } = fitWithin(image.width, image.height, LONGEST_SIDE);
    return explainCode(findCode(pixelsOf(image, width, height)));
  },
});
