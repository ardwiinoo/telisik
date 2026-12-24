"use client";

import { textTool } from "@/components/text-tool";
import { decrypt, encrypt } from "./encrypt";

const password = "gajah-rembulan-kopi-sepeda";

export const AesEncryption = textTool({
  label: "Text",
  modes: [
    { id: "encrypt", label: "Encrypt", example: "Kode brankas: 4821" },
    { id: "decrypt", label: "Decrypt", example: "telisik1.XGvZwDPKiItve47Ft/cMAXP2+6Rj0aU0mpwaDtEAY/qyxIU8HRkzo0LrQMifZUZ48R40PJJVuVlw24b7N1M=" },
  ],
  extra: { label: "Password", example: password },
  button: "Run",
  about:
    "A lost password cannot be recovered, not even by us. Format: telisik1. and then, in Base64, 16 bytes of salt, 12 bytes of nonce and the text encrypted with AES-256-GCM. The key comes from the password through PBKDF2 with SHA-256 and 600,000 rounds.",
  run: (text, { mode, extra }) => (mode === "encrypt" ? encrypt(text, extra) : decrypt(text, extra)),
});
