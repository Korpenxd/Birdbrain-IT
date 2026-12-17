# Maintenance

How this repository is checked and updated. It holds no secrets: configuration
lives in the hosting provider's environment settings.

## Checks

Run the same sequence as CI (`.github/workflows/ci.yml`):

```sh
npm ci
npm run typecheck          # next typegen, then tsc without incremental state
npx eslint . --ignore-pattern outputs --ignore-pattern dist --ignore-pattern .next
bash scripts/build-verified.sh   # Sites (vinext) build; needs GNU timeout
npm run test:unit
npm run verify:legal-gate  # a production build must refuse incomplete legal details
npx next build
npx next start -p 3000 &   # then:
BASE_URL=http://localhost:3000 npm run test:browser
```

`npm run typecheck` regenerates route types from `app/` before checking, so
results never depend on an old `.next/types` folder.

The browser suite needs Playwright's browsers (`npx playwright-core install`).
It checks both languages and themes, desktop and phone widths, the document
language, accessibility (axe, WCAG 2.1 AA), keyboard focus, reduced motion,
the contact form against a mocked API, old and new Planner handoffs, the value
calculator, and security headers. It then runs the contact flow suite
(`tests/browser/contact-flow.mjs`: navigation, back and forward, language
changes and drafts, waiting on the form's `data-contact-search` readiness
signal; and, without waiting, submissions in the same task as a navigation,
from popstate, by keyboard and while a request is in flight, with every call
to the contact API recorded in the page) and the mobile menu suite, each in all three engines. Run it against a production build: the dev
server shows placeholders on purpose and has no CSP, so it fails there.

CI uses no secrets and needs no other repository. The cross-check with the
planner's package data (`check-commercial-sync.mjs` in the planner repository)
is run locally before releasing either project.

## Legal release gate

`app/lib/company.ts` lists the legal details and confirmations that must be
complete before a production release. `next.config.ts` and `vite.config.ts`
refuse a production build while any are open. `npm run check:legal` lists them.
The six required confirmations are fixed in `REQUIRED_CONFIRMATION_IDS`, so
removing or renaming one blocks the release instead of skipping it.
Never fill in a value or a `confirmedOn` date that has not been confirmed.

The gate only runs when a production build runs. Promotions of existing
deployments, rollbacks and uploaded output do not run it again. Follow
`docs/RELEASE.md` for every production publication and rollback.

## Dependency updates

Dependabot (`.github/dependabot.yml`) opens grouped pull requests: weekly for
npm (compatible versions only), monthly for GitHub Actions. Nothing merges
automatically.

For each pull request:

1. Wait for CI to pass. Never merge on a failure.
2. Read the release notes for the production group, and for Next.js, React,
   vinext or the Cloudflare tooling even in patch releases.
3. For build tooling (vinext, Vite, Cloudflare, Next.js), also run
   `npm run dev` and look at the home page, `/kontakt` and `/integritet`.
4. Merge one group at a time. Check the preview deployment before promoting.
5. To undo: revert the merge commit, or roll back the deployment.

Major versions are not proposed weekly. Plan them as their own change.
Security updates arrive separately when Dependabot security updates are
enabled in the repository settings.

Known advisories, deferred on purpose (production audit: 0):

- `satori` via `vinext` → `@vercel/og` (moderate). Reachable only when an
  Open Graph image is generated at runtime; the site uses a static image.
  Fixed by vinext 1.4.9, to be planned as its own change.
- `semver` GHSA-rfgr-cjwv-66j6 (moderate, published December 2026). Only in
  ESLint tooling (6.3.1 and 7.8.0); production dependencies use the fixed
  7.8.6. Left to the weekly development update.

Actions in the workflow are pinned to full commit SHAs with the version in a
comment. Dependabot updates both.

## Contact import identity and submission

The contact draft and its import history live in memory across internal navigation.
A reload ends the draft. There is no browser storage for its contents.

An import key is based on the validated source, recognised fields, sorted accepted
values, and flags for presence, repetition, rejection and excess. The fields
still read only the first three non-empty values, so reordering beyond that
limit can change which values are accepted. Rejected and unread raw values are
never part of the key. Their flags carry the disclosure. The key is computed
before rendering or applying the 4,000-character prefill budget. Language hints
and unrelated query parameters do not enter the key. The existing ordinary
package-link prefill continues to require the presence of a language hint.

A draft can remember up to 50 handled imports. Each canonical key is capped at
32,768 characters. The form explains when a new import cannot be tracked at
either limit. A supported share reference remains part of the key even when
the message budget leaves it out.

The prerendered form uses the native dialog method, outside a dialog, and has
disabled, unnamed controls until it applies the URL. It shows a loading message
with an email fallback. Once ready, the submit handler checks the live address
and committed field values and sends a snapshot through the existing contact API.
A synchronous request ID blocks re-entry until the reducer's completion is
committed to the UI. Success clears the submitted draft if its fields are
unchanged and keeps a different import offered during the request. Newer edits
and failed submissions keep their text. Stale responses cannot clear newer state.

## Contact form availability

`GET /api/contact` answers `{"ok":true}` (200) when the contact form's
settings are present and valid, otherwise `{"ok":false}` (503). It is meant
for an uptime monitor. It checks configuration readiness only: it does not
send email, call the email provider or prove delivery, and it never says
which setting is wrong. Responses are never cached. It is not abuse
protection either: the rate limit is a hosting firewall rule, a release
prerequisite described in `docs/RELEASE.md`.

## Database

The site stores nothing in a database: enquiries go straight to email. The
starter's optional Drizzle scaffold (`db/`, `drizzle/`, `drizzle.config.ts`,
`examples/d1/`, the `db:generate` script, `drizzle-orm` and `drizzle-kit`) was
removed in one commit ("Remove the unused Drizzle database scaffold").

What stays, because it is the Sites hosting contract and does nothing while
unused: `.openai/hosting.json` (`"d1": null`), the D1 binding wiring in
`vite.config.ts`, and the step in `build/sites-vite-plugin.ts` that ships a
`drizzle/` migrations folder when one exists.

To add a database for a future feature:

1. Start from the removed files: `git revert <that commit>`, or
   `git checkout <that commit>~1 -- db drizzle drizzle.config.ts`, then
   `npm install --save-exact drizzle-orm@<current> && npm install --save-dev --save-exact drizzle-kit@<current>`
   and add the script `"db:generate": "bash scripts/sites-env.sh -- drizzle-kit generate"`.
2. Set `"d1": "DB"` in `.openai/hosting.json` so Sites provisions the binding
   (the local dev server then simulates it).
3. Define tables in `db/schema.ts`, run `npm run db:generate`, and commit the
   generated `drizzle/` migrations; the Sites build ships them.
4. Before storing anything personal: update the privacy policy
   (`app/integritet`), the retention rules in `app/lib/company.ts`, and the
   processor list. A database is a new place where personal data lives.
5. Run `npm audit`: `drizzle-kit` brought moderate development-only
   advisories through `@esbuild-kit` when it was last installed.
