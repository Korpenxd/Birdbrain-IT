import vinext from "vinext";
import { defineConfig, type Plugin } from "vite";
import hostingConfig from "./.openai/hosting.json";
import { sites } from "./build/sites-vite-plugin";
import { reportLegalReleaseGaps } from "./app/lib/company";
import { requiresCommercialGate } from "./app/lib/release-profile";

// Same release check as next.config.ts: warns, does not stop the build.
if (requiresCommercialGate()) reportLegalReleaseGaps(process.env);

const SITE_CREATOR_PLACEHOLDER_DATABASE_ID =
  "00000000-0000-4000-8000-000000000000";

const { d1, r2 } = hostingConfig;

/**
 * Safe preview (npm run dev:preview): the dev server itself answers the contact
 * API and discards the body unread, so no enquiry can reach the mail provider.
 * Only in the dev server, never part of a build.
 */
const contactPreview: Plugin = {
  name: "birdbrain-contact-preview",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use("/api/contact", (request, response) => {
      request.resume();
      response.setHeader("Content-Type", "application/json");
      response.setHeader("Cache-Control", "no-store");
      response.end(JSON.stringify({ success: true, preview: true }));
      if (request.method === "POST") server.config.logger.info("[preview] enquiry discarded, no email sent");
    });
  },
};

/**
 * Brave on iPhone injects its own reader-mode script (`window.__firefox__`), which
 * can fail and make the dev error box cover the page. Ignore only that script's
 * errors; everything from the site itself is still shown. Preview only.
 */
const ignoreBraveReaderErrors: Plugin = {
  name: "birdbrain-ignore-brave-reader-errors",
  apply: "serve",
  transform(code, id) {
    if (!/vinext\/dist\/client\/dev-error-overlay\.js/.test(id.replaceAll("\\", "/"))) return;
    // Registered before the overlay's own listener, so it can stop the event first.
    return {
      code: `${code}
if (typeof window !== "undefined") window.addEventListener("error", (event) => {
  if (String(event.message).includes("window.__firefox__")) event.stopImmediatePropagation();
}, true);`,
      map: null,
    };
  },
};

// macOS Seatbelt blocks FSEvents, so Codex previews need polling for HMR.
const isCodexSeatbeltSandbox = process.env.CODEX_SANDBOX === "seatbelt";

const localBindingConfig = {
  main: "./worker/index.ts",
  compatibility_flags: ["nodejs_compat"],
  assets: {
    binding: "ASSETS",
  },
  images: {
    binding: "IMAGES",
  },
  d1_databases: d1
    ? [
        {
          binding: d1,
          database_name: "site-creator-d1",
          database_id: SITE_CREATOR_PLACEHOLDER_DATABASE_ID,
        },
      ]
    : [],
  r2_buckets: r2
    ? [
        {
          binding: r2,
          bucket_name: "site-creator-r2",
        },
      ]
    : [],
};

export default defineConfig(async () => {
  // Keep Wrangler and Miniflare state project-local. These are non-secret tool
  // settings; application environment belongs in ignored `.env*` files.
  process.env.WRANGLER_WRITE_LOGS ??= "false";
  process.env.WRANGLER_LOG_PATH ??= ".wrangler/logs";
  process.env.MINIFLARE_REGISTRY_PATH ??= ".wrangler/registry";

  // Wrangler snapshots its log path while the Cloudflare plugin is imported.
  const { cloudflare } = await import("@cloudflare/vite-plugin");

  return {
    server: {
      host: "0.0.0.0",
      allowedHosts: ["terminal.local"],
      // Production builds write to .next and dist; the dev server must not reload on them.
      watch: {
        ignored: ["**/.next/**", "**/dist/**"],
        ...(isCodexSeatbeltSandbox ? { useFsEvents: false, usePolling: true } : {}),
      },
    },
    plugins: [
      ...(process.env.CONTACT_PREVIEW === "1" ? [contactPreview, ignoreBraveReaderErrors] : []),
      vinext(),
      sites(),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        inspectorPort: false,
        config: localBindingConfig,
      }),
    ],
  };
});
