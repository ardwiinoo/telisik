export type Snapshot = { takenAt: string; link: string; status: string | null };
export type ArchiveResult = { url: string; checkedAt: string } & (
  | { status: "none" }
  | {
      status: "found";
      first: Snapshot | null;
      latest: Snapshot | null;
      /** One copy per year, newest first. Null when the list could not be loaded. */
      yearly: Snapshot[] | null;
    }
);
