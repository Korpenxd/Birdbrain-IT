// CI check that the legal release gate behaves as configured:
// - while legal details are incomplete, a production build must FAIL with the gate's message;
// - once they are complete, a production build must succeed.
// It never edits app/lib/company.ts and never deploys anything.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { legalReleaseBlockers } from "../app/lib/company.ts";

const blockers = legalReleaseBlockers();
const nextBin = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const build = spawnSync(process.execPath, [nextBin, "build"], {
  env: { ...process.env, LEGAL_RELEASE: "production" },
  encoding: "utf8",
});
const output = `${build.stdout}\n${build.stderr}`;
const blockedByGate = output.includes("Production release blocked: legal configuration is incomplete");

if (blockers.length) {
  if (build.status !== 0 && blockedByGate) {
    console.log(`Gate holds: production build refused with ${blockers.length} open item(s).`);
  } else {
    console.error(build.status === 0 ? "Gate FAILED: a production build succeeded with incomplete legal details." : `Production build failed for another reason:\n${output.slice(-2000)}`);
    process.exitCode = 1;
  }
} else if (build.status === 0) {
  console.log("Legal details complete: production build succeeds.");
} else {
  console.error(`Legal details are complete, but the production build failed:\n${output.slice(-2000)}`);
  process.exitCode = 1;
}
