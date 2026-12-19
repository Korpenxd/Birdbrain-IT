import type { NextConfig } from "next";
import { assertLegalReleaseReady } from "./app/lib/company";
import { requiresCommercialGate } from "./app/lib/release-profile";

// Release gate: a production build fails while company details or release
// confirmations are missing. Local and preview builds are not affected.
// Evaluation branch: the commercial gate runs for every build with a commercial capability,
// which on the commercial profile is every build. See app/lib/release-profile.ts.
if (requiresCommercialGate()) assertLegalReleaseReady(process.env);

/* The site loads everything from its own address: no analytics, embeds or outside fonts.
   Inline scripts are allowed because the pages are prerendered and carry their data in
   them, and the theme is set before the first paint. */
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // The development server needs eval and a live connection, so it goes without.
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Content-Security-Policy", value: contentSecurityPolicy }]
    : []),
];

const staticAssetCache = "public, max-age=86400, stale-while-revalidate=604800";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      // Artwork and images keep their names when replaced, so no `immutable`:
      // browsers reuse them for a day, then refresh in the background for a week.
      { source: "/images/:path*", headers: [{ key: "Cache-Control", value: staticAssetCache }] },
      { source: "/favicon.svg", headers: [{ key: "Cache-Control", value: staticAssetCache }] },
    ];
  },
};

export default nextConfig;
