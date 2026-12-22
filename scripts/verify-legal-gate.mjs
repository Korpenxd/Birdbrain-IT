// CI check that the legal release check behaves as configured.
// Owner decision: the build warns about open legal items instead of refusing.
// - A production-marked build must SUCCEED.
// - While items are open, it must print the warning listing them.
// - assertLegalReleaseReady (the explicit check) must still refuse while items are open.
// It never edits app/lib/company.ts and never deploys anything.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { assertLegalReleaseReady, legalReleaseBlockers } from "../app/lib/company.ts";
import { RELEASE_PROFILE, requiresCommercialGate } from "../app/lib/release-profile.ts";

const blockers = legalReleaseBlockers();
const nextBin = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const build = spawnSync(process.execPath, [nextBin, "build"], {
  env: { ...process.env, LEGAL_RELEASE: "production" },
  encoding: "utf8",
});
const output = `${build.stdout}\n${build.stderr}`;
const warned = output.includes("Legal configuration is incomplete");
let explicitCheckRefuses = false;
try { assertLegalReleaseReady({ LEGAL_RELEASE: "production" }); } catch { explicitCheckRefuses = true; }

if (build.status !== 0) {
  console.error(`Production build failed:\n${output.slice(-2000)}`);
  process.exitCode = 1;
} else if (!blockers.length) {
  console.log("Legal details complete: production build succeeds.");
} else if (requiresCommercialGate() && !warned) {
  console.error(`Profile "${RELEASE_PROFILE}": build succeeded but did not list the ${blockers.length} open legal item(s).`);
  process.exitCode = 1;
} else if (!explicitCheckRefuses) {
  console.error("The explicit legal check FAILED to refuse with open items.");
  process.exitCode = 1;
} else {
  console.log(`Profile "${RELEASE_PROFILE}": production build succeeds and ${requiresCommercialGate() ? "warns about" : "skips"} ${blockers.length} open legal item(s) (warn-only by owner decision).`);
}
