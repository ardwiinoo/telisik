type Site = { name: string; use: string; links: { label: string; href: string }[] };

/** The sites were opened on this date. */
export const CHECKED_ON = "26 December 2026";

export const SITES: Site[] = [
  {
    name: "aduannomor.id",
    use: "Of the Ministry of Communication and Digital Affairs. See whether a number was reported before. To report it you need a photo of your ID card and proof, such as a screenshot.",
    links: [{ label: "Look up the number", href: "https://aduannomor.id/cek-nomor-seluler" }, { label: "Report the number", href: "https://aduannomor.id/buat-laporan" }],
  },
  {
    name: "cekrekening.id",
    use: "Of the same ministry, for bank accounts and e-wallets. Use it before you transfer. The account of an e-wallet is often the phone number itself.",
    links: [{ label: "Look up an account", href: "https://cekrekening.id/cek-rekening" }, { label: "Report an account", href: "https://cekrekening.id/lapor-rekening" }],
  },
  {
    name: "iasc.ojk.go.id",
    use: "The Indonesia Anti-Scam Centre of the OJK, for when you already sent money. Call your bank first, then report it here at once. The centre asks banks to hold the money.",
    links: [{ label: "Report a loss", href: "https://iasc.ojk.go.id/" }],
  },
];
