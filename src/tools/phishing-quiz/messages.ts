/** All names are invented, and .example is reserved, so no address here belongs to anyone. */
export type Message = {
  id: string;
  kind: "Email" | "Text message" | "Chat";
  from: string;
  subject?: string;
  body: string;
  isPhishing: boolean;
  /** What gives the answer away, the most important first. */
  clues: string[];
};

export const MESSAGES: Message[] = [
  {
    id: "bank-tariff",
    kind: "Chat",
    from: "Bank Nusa Raya, unknown number",
    body: "Dear customer, from tonight the transfer fee changes to Rp 150,000 per month. If you do NOT agree, fill in the form within 2 hours: https://banknusaraya.example.fee-form.example/refuse",
    isPhishing: true,
    clues: [
      "The address ends in fee-form.example. What stands before that, even the full name of the bank, is only a subdomain anyone can make.",
      "It sets a short deadline, so that you act before you think.",
      "A bank announces new fees in its app and on its site, not from an unknown number.",
    ],
  },
  {
    id: "otp-real",
    kind: "Text message",
    from: "NUSARAYA",
    body: "482913 is your code to sign in to Nusa Raya. Do not share it with anyone, including our staff. Not you? Ignore this message.",
    isPhishing: false,
    clues: [
      "It asks for nothing: no link, no number to call, no reply.",
      "It tells you to keep the code to yourself. A scammer would ask for it.",
      "If you did not try to sign in, someone else may have your password. Change it in the app.",
    ],
  },
  {
    id: "wedding",
    kind: "Chat",
    from: "+62 8xx, not in your contacts",
    body: "Good evening, we hope you can come to our wedding. Please open the invitation for the date and place.\n\n[File] Wedding Invitation.apk, 5.8 MB",
    isPhishing: true,
    clues: [
      "A file that ends in .apk is an Android app, not an invitation. It can read your text messages, with the codes of your bank in them.",
      "The sender does not say who is getting married.",
    ],
  },
  {
    id: "invoice-real",
    kind: "Email",
    from: "Kopi Lereng <orders@kopilereng.example>",
    subject: "Your order 20418 is on its way",
    body: "Hi Sari,\n\nYour two bags of coffee left our shop today. You can follow the parcel under Orders after you sign in at kopilereng.example.\n\nNo need to do anything. Enjoy your coffee!",
    isPhishing: false,
    clues: [
      "The sender's address and the site have the same domain, the one where the order was placed.",
      "It matches something you did, and there is nothing to pay or confirm.",
      "It tells you to sign in at the site yourself instead of through a link.",
    ],
  },
  {
    id: "boss",
    kind: "Email",
    from: "Director Hendra <hendra.director@freemail.example>",
    subject: "Quick favour",
    body: "I am in a meeting and cannot take calls. I need five gift cards of Rp 1,000,000 for a client before noon. Buy them, scratch them and send me photos of the codes. You will be paid back today. Keep this between us for now.",
    isPhishing: true,
    clues: [
      "Gift card codes are as good as cash and cannot be taken back. No company pays clients like this.",
      "It says you cannot call and must tell nobody. Both keep you from finding out.",
      "A director writes from the company's address, not from a free email service. Names in front of an address can be anything.",
    ],
  },
  {
    id: "password-real",
    kind: "Email",
    from: "Awan Drive <no-reply@awandrive.example>",
    subject: "Your password was changed",
    body: "The password of your account was changed on 12 March at 09:41 from Bandung.\n\nIf this was you, you can ignore this email.\n\nIf not, open the Awan Drive app and choose Security to take your account back.",
    isPhishing: false,
    clues: [
      "It has no link. It sends you to the app, where a fake message has no power.",
      "It gives details that you can check, and does not threaten you.",
      "The same message with a button to a strange site would be phishing, so always open the app yourself.",
    ],
  },
  {
    id: "parcel",
    kind: "Text message",
    from: "+44 7xxx xxxxxx",
    body: "Your parcel could not be delivered because of an incomplete address. Pay Rp 4,900 to have it delivered again: https://kurir-kilat.example-delivery.example/pay",
    isPhishing: true,
    clues: [
      "The small amount is bait. The page is after your card details.",
      "It does not name the shop, the parcel number or you.",
      "A courier in Indonesia does not write from a foreign number.",
    ],
  },
  {
    id: "meeting-real",
    kind: "Chat",
    from: "Dewi, in your contacts for years",
    body: "I moved tomorrow's meeting to 10. Same room. The agenda is in our shared folder, under March.",
    isPhishing: false,
    clues: [
      "It comes in the existing chat with someone you know, about something you both know.",
      "It asks for no money, code or sign-in, and does not send a file or link.",
      "Accounts do get taken over. If Dewi suddenly asked for money, you should call first.",
    ],
  },
  {
    id: "shared-document",
    kind: "Email",
    from: "Awan Drive <share@awandrlve.example>",
    subject: "Finance shared 'Salary 2027.xlsx' with you",
    body: "Finance has shared a document with you.\n\nOpen document: https://awandrlve.example/open\n\nFor your security you have to sign in again with your work email and password.",
    isPhishing: true,
    clues: [
      "Read the domain letter by letter: awandrlve, with an l where the i belongs.",
      "A file about salaries makes people curious. That is why it was chosen.",
      "It asks for your password after a click. Open the service yourself and look whether the document is there.",
    ],
  },
  {
    id: "qr-tax",
    kind: "Email",
    from: "Tax Service <refund@tax-refund-service.example>",
    subject: "Refund of Rp 3,250,000 waiting",
    body: "Dear taxpayer,\n\nYou paid too much tax. Scan the QR code with your phone and confirm your bank account today to receive your refund.\n\n[QR code]",
    isPhishing: true,
    clues: [
      "A QR code hides the address, and moves you to your phone, where a fake page is harder to spot.",
      "It promises money and gives you one day.",
      "Tax offices in Indonesia use a domain ending in go.id, which only the government can get.",
    ],
  },
];

export const scoreText = (right: number, total: number) =>
  right === total
    ? "All of them. Keep taking your time, because real attacks come when you are busy."
    : right >= total * 0.7
      ? "Good. Read the explanations of the ones you missed, because those tricks work on many people."
      : "These are hard to tell apart, and that is the point of them. When in doubt, open the app or site yourself instead of the link.";
