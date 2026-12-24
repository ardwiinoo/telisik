type Options = { info?: string; catalog?: string; objects?: string[]; revisions?: number; trailer?: string };

/** Builds a small PDF for tests, with one empty page. */
export function fakePdf({ info = "", catalog = "", objects = [], revisions = 1, trailer = "" }: Options = {}): Uint8Array<ArrayBuffer> {
  const bodies = [`<< /Type /Catalog /Pages 2 0 R ${catalog} >>`, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>", `<< ${info} >>`, ...objects];
  let text = "%PDF-1.7\n";
  const places = bodies.map((body, index) => {
    const at = text.length;
    text += `${index + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const start = text.length;
  text += `xref\n0 ${bodies.length + 1}\n0000000000 65535 f \n${places.map((at) => `${String(at).padStart(10, "0")} 00000 n \n`).join("")}`;
  text += `trailer\n<< /Size ${bodies.length + 1} /Root 1 0 R /Info 4 0 R ${trailer} >>\nstartxref\n${start}\n%%EOF\n`;
  let previous = start;
  for (let i = 1; i < revisions; i++) {
    const object = text.length;
    text += `4 0 obj\n<< ${info} >>\nendobj\n`;
    const next = text.length;
    text += `xref\n4 1\n${String(object).padStart(10, "0")} 00000 n \ntrailer\n<< /Size ${bodies.length + 1} /Root 1 0 R /Info 4 0 R /Prev ${previous} >>\nstartxref\n${next}\n%%EOF\n`;
    previous = next;
  }
  return Uint8Array.from(text, (char) => char.charCodeAt(0));
}
