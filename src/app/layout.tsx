import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import Link from "next/link";
import { ToolSearch } from "@/components/tool-search";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans",
});
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
});

export const metadata: Metadata = {
  title: { default: "Telisik: check before you trust", template: "%s | Telisik" },
  description: "Tools for checking links, domains, files and accounts before you trust them.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${plexSans.variable} ${plexMono.variable}`}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-background focus:p-2"
        >
          Skip to content
        </a>
        <header className="border-b">
          <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
            <Link href="/" className="font-mono font-medium">
              telisik
            </Link>
            <ToolSearch />
          </div>
        </header>
        <main id="main" className="mx-auto max-w-4xl px-4 pt-8 pb-20 sm:pt-12">
          {children}
        </main>
        <footer className="border-t">
          <div className="mx-auto max-w-4xl px-4 py-6 text-sm">
            <Link href="/status" prefetch={false} className="text-muted-foreground underline underline-offset-4 hover:text-foreground">
              Service status
            </Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
