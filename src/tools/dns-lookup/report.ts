/** What the pages for one kind of record show. */
export type RecordReport = { domain: string; checkedAt: string } & (
  | { status: "not_found" }
  | {
      status: "found";
      records: { value: string; ttl: number; meaning?: string }[];
      /** The answer in one sentence. */
      notice: { tone: "danger" | "accent" | "neutral"; title: string; text?: string };
      /** Things worth fixing or knowing. */
      remarks: string[];
    }
);

/** DNS names are written with a dot at the end and in any case. */
export const cleanName = (name: string) => name.toLowerCase().replace(/\.$/, "");
