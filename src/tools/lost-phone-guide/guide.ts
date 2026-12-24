export type Phone = "android" | "iphone";
type Link = { label: string; href: string };
export type Step = { id: string; title: string; details: string[]; links?: Link[]; contacts?: Contact[] };
type Contact = { name: string; how: string; source: string };

/** Every contact and link below was checked on the company's own site on this date. */
export const CHECKED_ON = "24 December 2026";

// Only operators whose number could be confirmed on their own site are listed.
const OPERATORS: Contact[] = [
  { name: "Telkomsel", how: "Call 188", source: "https://www.telkomsel.com/en/contact-us" },
  { name: "XL", how: "Call 817 or 0818 8000 55", source: "https://prioritas.xl.co.id/news/cara-memblokir-kartu-sim" },
];

const LOCK: Record<Phone, Step> = {
  android: {
    id: "lock",
    title: "Lock the phone from another device",
    details: [
      "Open Google Find Hub, sign in, choose the phone, then Mark as lost. This locks it, and you can show a message with a number to call.",
      "Note the IMEI shown there. You need it for the report.",
      "Factory reset it only when you have given up on finding it. After that it no longer appears in Find Hub.",
    ],
    links: [
      { label: "Open Find Hub", href: "https://www.google.com/android/find/" },
      { label: "Google's instructions", href: "https://support.google.com/android/answer/6160491" },
    ],
  },
  iphone: {
    id: "lock",
    title: "Lock the phone from another device",
    details: [
      "Open iCloud Find Devices, sign in, choose the iPhone, then mark it as lost. This locks it and suspends Apple Pay cards.",
      "Do not remove the iPhone from Find My, even after erasing it. That turns off Activation Lock and lets someone else use it.",
      "Apple never contacts you to say your iPhone was found. Treat such a message as an attempt to get your passcode.",
    ],
    links: [
      { label: "Open Find Devices", href: "https://www.icloud.com/find/" },
      { label: "Apple's instructions", href: "https://support.apple.com/en-us/101593" },
    ],
  },
};

const AFTER_LOCK: Step[] = [
  {
    id: "sim",
    title: "Block the SIM card",
    details: [
      "Call your operator from another phone and ask them to block the SIM. Whoever has it can receive your one-time codes.",
      "Ask for a replacement SIM with the same number. You need it to get back into WhatsApp.",
      "Other operators: use the contact on their official site or go to their store. Do not trust numbers from search ads or comments.",
    ],
    contacts: OPERATORS,
  },
  {
    id: "money",
    title: "Protect bank accounts and e-wallets",
    details: [
      "Call your bank on the number printed on your card and ask them to block mobile banking.",
      "Do the same for each e-wallet through the help page on its official site.",
      "Check recent transactions and report any you do not recognise straight away.",
    ],
  },
  {
    id: "email",
    title: "Secure your main email",
    details: [
      "Change the password of the email you use to reset other accounts, then sign the lost phone out.",
      "Next, change the passwords of accounts that were open on the phone.",
    ],
    links: [
      { label: "Google devices", href: "https://myaccount.google.com/device-activity" },
      { label: "Apple Account", href: "https://account.apple.com" },
    ],
  },
  {
    id: "whatsapp",
    title: "Take back WhatsApp",
    details: [
      "Put the replacement SIM in another phone and register WhatsApp with the same number. This signs the lost phone out automatically.",
      "Until then, tell family and friends that messages from your number may not be from you.",
    ],
    links: [{ label: "WhatsApp's instructions", href: "https://faq.whatsapp.com/1007324800132703" }],
  },
  {
    id: "report",
    title: "Report it to the police",
    details: [
      "Bring your ID, the IMEI, and proof of purchase if you have it. The IMEI is also printed on the box.",
      "Keep a copy of the report for insurance claims and in case the phone is misused.",
    ],
  },
];

export const stepsFor = (phone: Phone): Step[] => [LOCK[phone], ...AFTER_LOCK];

export function remainingAsText(steps: Step[], done: ReadonlySet<string>): string {
  return steps
    .filter((step) => !done.has(step.id))
    .map((step, index) =>
      [
        `${index + 1}. ${step.title}`,
        ...step.details.map((detail) => `   - ${detail}`),
        ...(step.contacts ?? []).map((contact) => `   - ${contact.name}: ${contact.how}`),
        ...(step.links ?? []).map((link) => `   - ${link.label}: ${link.href}`),
      ].join("\n"),
    )
    .join("\n\n");
}
