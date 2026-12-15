// Lists what must be confirmed before a production release. Exits 1 while anything is missing.
// The same check runs inside every production build (next.config.ts, vite.config.ts).
import { legalReleaseBlockers } from "../app/lib/company.ts";

const blockers = legalReleaseBlockers();
if (blockers.length) {
  console.error("Not ready for production. Update app/lib/company.ts:\n- " + blockers.join("\n- "));
  process.exit(1);
}
console.log("Legal configuration is complete.");
