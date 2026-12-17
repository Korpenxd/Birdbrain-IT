# Production release checklist

Work through this list for every production publication and every production
rollback. Each item needs a named person and the evidence written down
(date, commit, deployment ID or screenshot). Nothing here is done by running
code alone.

## What the code enforces, and what it does not

| Safeguard | Enforced by | Covers | Does not cover |
| --- | --- | --- | --- |
| Legal release gate | Code: `assertLegalReleaseReady` in `next.config.ts` and `vite.config.ts` | Every build that carries a production marker (`VERCEL_ENV`, `VERCEL_TARGET_ENV`, `NEXT_PUBLIC_VERCEL_ENV` or `LEGAL_RELEASE` = `production`), and every build on Vercel (`VERCEL=1`) that is not positively a preview or development build | Output that is not rebuilt: promoting an existing production deployment, Instant Rollback, uploading output built elsewhere, copying `dist/` or `.next/` to other hosting |
| Required confirmations | Code: `REQUIRED_CONFIRMATION_IDS` in `app/lib/company.ts` | A deleted, renamed, empty, malformed, unrecognised or undated confirmation blocks the gate | Whether the dated fact is true. Only the owner can attest it |
| Publishing legal details | Code: `publishableLegalValue` | A company detail is shown only with a valid confirmation date; draft values never reach a page | Whether the value is correct |
| Who may publish or roll back | Hosting account | Production deploy, promote and rollback rights | Nothing in this repository |
| Which artifact is approved | Operator | Matching the deployed artifact to the reviewed commit and a gate-passing build | Nothing in this repository |
| Contact form abuse | Hosting firewall (rate limit rule, set to 429) | Requests per IP address and region before they reach the application | Log mode (it lets requests through); many addresses; the application has no rate limit of its own |
| Email delivery | Email provider and mailbox | Whether a message actually arrives | The readiness check (`GET /api/contact`) |

A deliberate administrator bypass (changing environment variables, editing
`app/lib/company.ts` with invented dates, uploading unchecked output) cannot be
prevented by the application. It is prevented by limiting who has those
rights and by the review steps below.

## Before publishing

### 1. Approved commit

- [ ] The exact commit SHA to publish is recorded and has passed independent review.
- [ ] CI is green for that SHA on GitHub (typecheck, lint, unit tests, both builds, gate refusal, browser suite including the mobile menu).
- [ ] The commit is the head of the branch being deployed; no later commits are included.

### 2. Legal verification

- [ ] `npm run check:legal` at that SHA prints "Legal configuration is complete." and exits 0.
- [ ] Every value and `confirmedOn` date in `app/lib/company.ts` was entered by the owner from a real source (registration certificate, admin console, signed agreement). No value was guessed or copied from an example.
- [ ] The operational routines the privacy policy describes exist and are in use: deleting unsuccessful enquiries and outreach after six months, at most one outreach follow-up, honouring opt-outs, no tracking in email, and how legacy Planner links are treated (see section 6). These are not all covered by the gate.
- [ ] The hosting plan permits commercial use and is covered by a data processing agreement.

### 3. Artifact provenance

- [ ] The production deployment was built by the hosting provider from the approved SHA with production variables, so the gate ran during that build. The build log shows the gate did not refuse.
- [ ] The deployment's commit SHA in the hosting dashboard matches the approved SHA.
- [ ] Not used for a first or changed release: `vercel deploy --prebuilt`, uploading `dist/` or `.next/`, or any host other than the approved one. If one is ever needed, build it with `LEGAL_RELEASE=production` from the approved SHA and keep the build log.
- [ ] The deployment ID, SHA, date and approver are written down.

### 4. Deployment permissions

- [ ] Only named people can deploy to production, promote, and roll back. Others have at most preview access.
- [ ] Production environment variables (`CONTACT_TO`, `CONTACT_FROM`, `RESEND_API_KEY`) are scoped to production and readable only by those people.
- [ ] Branch protection on the default branch requires CI to pass before merging.

### 5. Contact abuse protection (release prerequisite)

The contact route validates input and caps request size, but it has no rate
or concurrency limit. A hosting-side rate limit must be **enforcing** when the
release is published. A rule in Log mode only records requests and lets them
through, so it does not count.

Rule: requests where the path equals `/api/contact` and the method is `POST`;
fixed window of 10 minutes; limit 5 per IP address; action **Too Many Requests
(429)** at publication. Do not use Deny or Challenge: the form sends a fetch
request and cannot solve a challenge.

Limits of the rule: counters are kept per hosting region, so the limit is
approximate rather than exact; it keys on IP address, so a shared office
connection shares one allowance; and it does nothing against many addresses.
Watch the provider's dashboard after launch.

Cost: rate limiting can carry usage-based charges depending on the plan and
volume. Confirm the cost for this account in the hosting dashboard and pricing
page before creating the rule, and get approval first if it is not free. Do
not assume it is free.

Sequence, all before the release is published:

1. Create the rule in **Log** mode. The live site's existing form and previews
   then provide real traffic to observe. Leave it for about a week, or skip
   this step and start at step 2 if waiting is not acceptable.
2. Check the rule's traffic view: no real visitor should have reached the
   limit (one person rarely sends more than two messages).
3. Switch the action to **Too Many Requests (429)** and publish the rule.
4. Verify enforcement as below.
5. Only then publish the release. At publication, record that the rule is
   active and set to 429.

Verification, only in an approved test environment, never against the
production mailbox:

1. Deploy a preview whose `RESEND_API_KEY` is unset or a provider test key, so
   no real email can be sent. Confirm `GET /api/contact` returns 503 (unset)
   or that the key in use is a test key.
2. With the rule set to 429, send six well-formed POST requests from one
   address within ten minutes. The sixth gets 429 and never reaches the
   application (no new entry in the function logs), and the firewall log
   shows it as limited.
3. In a browser, submit the form until it is limited. The page shows the
   email fallback, keeps the text and offers to copy it. Keyboard focus and
   screen reader announcements still work.
4. Record the rule's settings, its cost, the date and the test results.

Also before production: watch the email provider's dashboard for failures and
unusual volume, and confirm the hosting function time limit.

Readiness is not protection and not delivery. `GET /api/contact` returning
`{"ok":true}` means the settings are present and well formed. It says nothing
about rate limiting, and nothing about whether email is accepted or delivered.
A successful form response means the provider accepted the message, not that
it arrived. Delivery is verified separately: after approval, one controlled
test message to the real mailbox, checking provider acceptance, the delivery
event and actual receipt.

### 6. The Website Planner

- [ ] The Planner's release is coordinated, but run and approved in its own campaign.
- [ ] **The Planner's share-link migration is unsafe and must not run** until the Planner campaign has repaired it and verified it independently. It cannot prove which records it changed, and its rollback can select records it did not change. Until then the confirmation `plannerShareLinkExpiry` stays open.
- [ ] Order: the retention-only Planner (current offer, 90-day expiry on new links) may go first; this website follows; the Planner with the new package prices follows the website, not before.
- [ ] The contact form treats Planner links conservatively, because they carry no version. A Planner handoff is never a verified package selection: its package is passed on as the customer's preference and its estimate exactly as sent, labelled indicative and not binding. Repeated or conflicting fields are shown as ambiguous, and unreadable ones are named, not echoed. Only the website's own package links (`/kontakt?paket=…`, one known package, no Audit or Planner parameter present, even empty) select a package. Audit and Planner details in one link are both kept under their own headings, within a 4,000-character prefill that leaves 1,000 characters for the customer; anything refused, beyond three values, or left out for length is named in the message. Today's prices are shown only from the website's configuration. A structured, versioned handoff is for the Planner campaign. Smoke-test after publishing, in both languages: an old Planner link, a new one, an Audit link, and a website package link. Also switch language after a Planner link, and use the header Contact link and the browser's back button: the selected package must follow the address, text the customer typed must stay, also after visiting another page and coming back, and a language chosen with the toggle must stay chosen, also on back and forward.

## Rolling back

- [ ] A rollback target is a deployment that itself passed the gate. Rolling back to a deployment from before the gate existed brings back pages without a privacy policy and with the earlier offer: treat that as a new release decision, not a routine rollback.
- [ ] Rollback reuses an existing artifact and runs no new legal check. Confirm the target's SHA and that its legal details are still true.
- [ ] Website and Planner are rolled back together when their commercial terms differ, and a rollback never shortens or extends link retention beyond what the privacy policy promises.
- [ ] Rehearse the paired rollback on previews before the first production release.
- [ ] Record who rolled back, when, from which deployment to which, and why.
