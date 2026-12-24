export type DkimKey = {
  selector: string;
  /** The DNS name of the record. */
  name: string;
  record: string;
  status: "good" | "weak" | "revoked" | "damaged";
  /** Such as "RSA, 2048 bits". */
  kind: string;
  remarks: string[];
};
export type DkimResult = {
  domain: string;
  /** Empty when common selectors were tried. */
  selector: string;
  checkedAt: string;
  keys: DkimKey[];
  /** Selectors that were asked for. */
  tried: string[];
  /** Every selector has the same withdrawn key, which says that the domain sends no mail. */
  sendsNoMail: boolean;
};
