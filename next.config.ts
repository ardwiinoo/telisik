import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Only the CSP is set here. Caddy adds the other security headers in production,
// and setting them in both places would send them twice.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  // Videos that the visitor chose, for Video Frames.
  "media-src 'self' blob:",
  // Password Breach Check calls this API from the browser. Every page needs it, because
  // moving between pages keeps the policy of the first page loaded.
  "connect-src 'self' https://api.pwnedpasswords.com",
  // The official profile embed in Social Account Checker. A frame cannot read the page around it.
  "frame-src https://www.tiktok.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");
// A worker follows the policy sent with its own file. Text recognition is WebAssembly, which stays
// forbidden everywhere else.
const ocrCsp = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  devIndicators: false,
  // The SQL migrations are not imported by code, so they are added to the
  // standalone output by hand. They run on start (src/instrumentation.ts).
  outputFileTracingIncludes: {
    "/*": ["./drizzle/**/*"],
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [{ key: "Content-Security-Policy", value: csp }],
      },
      // Later rules win.
      {
        source: "/ocr/(.*)",
        headers: [{ key: "Content-Security-Policy", value: ocrCsp }],
      },
    ];
  },
};

export default nextConfig;
