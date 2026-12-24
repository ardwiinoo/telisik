"use client";

import { textTool } from "@/components/text-tool";
import { decodeUrl, encodeAddress, encodeValue } from "./encode";

const RUN = { value: encodeValue, address: encodeAddress, decode: decodeUrl };

export const UrlEncoder = textTool({
  label: "Input",
  modes: [
    { id: "value", label: "Encode a value", example: "kopi & teh = 50%" },
    { id: "address", label: "Encode a whole address", example: "https://example.com/cari?q=kopi susu" },
    { id: "decode", label: "Decode", example: "kopi%20%26%20teh%20%3D%2050%25" },
  ],
  about: "Encode a value when it goes into one part of an address, such as a search term. Encode a whole address when it only has spaces or accents to fix.",
  run: (text, { mode }) => RUN[mode](text),
});
