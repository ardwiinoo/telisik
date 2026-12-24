import { compare, getRounds, hash, truncates } from "bcryptjs";
import { InputError, type TextResult } from "@/lib/text-tool";

export const DEFAULT_COST = 10;
const MIN_COST = 4;
/** One step more doubles the time. In a browser, 14 already takes seconds. */
const MAX_COST = 14;
const HASH = /^\$2[aby]\$(\d\d)\$[./A-Za-z0-9]{53}$/;

const tooLong = { title: "This password is too long for bcrypt", text: "Bcrypt reads only the first 72 bytes. Everything after that makes no difference." };

export async function hashPassword(password: string, cost: string): Promise<TextResult> {
  const rounds = cost.trim() === "" ? DEFAULT_COST : Number(cost);
  if (!Number.isInteger(rounds) || rounds < MIN_COST || rounds > MAX_COST) throw new InputError(`Enter a cost from ${MIN_COST} to ${MAX_COST}.`);
  return { notice: truncates(password) ? tooLong : undefined, values: [{ label: "Bcrypt hash", value: await hash(password, rounds) }] };
}

export async function checkPassword(password: string, input: string): Promise<TextResult> {
  const value = input.trim();
  if (!HASH.test(value)) throw new InputError("Enter a complete bcrypt hash. It has 60 characters and starts with $2a$, $2b$ or $2y$.");
  const cost = getRounds(value);
  if (cost < MIN_COST || cost > 31) throw new InputError("This hash has an impossible cost.");
  if (cost > MAX_COST + 1) throw new InputError(`This hash has a cost of ${cost}, which takes too long to check in a browser.`);
  if (!(await compare(password, value))) return { notice: { tone: "danger", title: "The password does not match", text: "Check for spaces at the start or end." } };
  return { notice: { title: "The password matches", text: truncates(password) ? tooLong.text : undefined }, rows: [{ label: "Cost", value: String(cost) }] };
}
