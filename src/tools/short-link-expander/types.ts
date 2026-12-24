export type ExpandResult = {
  asked: string;
  checkedAt: string;
  /** Every address that answered, in order. */
  steps: { url: string; status: number }[];
  /** Where the chain broke. Without it, the last step is the destination. */
  failure?: { url: string; code: string; message: string };
};
