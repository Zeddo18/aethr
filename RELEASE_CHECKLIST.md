# AETHR launch readiness — release gates

**Phase 21D staging verification completed December 6, 2026:** [protected workflow run #4](https://github.com/Zeddo18/aethr/actions/runs/47589253964) passed preflight, two-account read isolation across all 13 application tables, authenticated write isolation, cleanup and restoration on main commit `cb0fd39696419bd32055ff0759ddb55e687ca8ec`. This does not clear the remaining physical iPhone, privacy, AI-spending, backup/restore or production-release gates.

**Current state: NOT CLEARED FOR PUBLIC LAUNCH.**
A successful GitHub Actions build is one gate, not proof of secure, functioning, end-to-end production behavior.

## 1. Merge and migration plan

- [x] Phase 4 Gym PR #3 merged into main (live Supabase testing remains outstanding).
- [x] Phase 5 Run/Walk PR #4 merged into main (GPS permission and privacy tests remain outstanding).
- [x] Phase 6 Advanced Nutrition PR #5 merged into main (nutrition accuracy checks remain outstanding).
- [x] Phase 7 Progress PR #6 merged into main (live-data summaries remain unverified).
- [x] Phase 8 Recovery PR #7 merged into main (database migration and check-in testing remain outstanding).
- [x] Phase 9 App Experience PR #8 merged into main (installation and reminder tests remain outstanding).
- [x] Resolve feature-branch conflicts through Phase 9 and preserve overlapping navigation and README sections.
- [ ] Apply the SQL files **once**, in feature order: schema.sql, phase2.sql, phase4.sql, phase5.sql, phase6.sql, phase8.sql, phase9.sql, verifying tables and policy names against your existing database.
- [ ] Verify migrations on a non-production Supabase project and save a rollback/backup plan before production migration.
- [ ] Re-run full CI after all merged features are combined in main.

## 2. Authentication and data isolation

- [ ] Confirm sign up, email verification, login, logout, password reset and redirect flows.
- [ ] Test all API endpoints logged out: deny access without leaking personal data.
- [ ] With **two test accounts**, verify each cannot read, edit, overwrite, or delete the other's profiles, meals, exercises, sessions, GPS routes, recipes, progress, recovery journals, or reminder settings.
- [ ] Review RLS and database grants for every public table using the Supabase Security Advisor.
- [ ] Verify service-role credentials do not appear in client bundles, repository files, console output, or HTTP responses.
- [ ] Establish a secure, documented process for user data export and account/data deletion before public launch.

## 3. AI safety and spending

- [ ] Configure OPENAI_API_KEY as a **server-only secret** in the deployment environment.
- [ ] Set per-user persistent API request quotas / distributed rate limiting for AI parsing and transcription **before** opening registration publicly.
- [ ] Set OpenAI project budgets/alerts; verify upstream timeouts and request-size ceilings.
- [ ] Test English and Taglish meal parsing, AI failure, uncertain portions, photo permissions, and transcription denial.
- [ ] Confirm every AI nutrition entry requires user review and explicit save.
- [x] Keep the optional maintenance estimate adult-only and informational; the profile exposes no weight-loss or muscle-gain targets.\n- [ ] Do not calculate restrictive calorie targets for minors or treat estimates as medical advice; retain this as a release gate.
- [ ] Ensure AI processing and data-retention practices are accurately explained in your privacy notice.

## 4. iPhone / browser manual QA

- [ ] Test iPhone Safari: sign in, profile, food logging, recipes, gym session, rest timer, run/walk activity, recovery and optional reminders.
- [ ] Test 320px, 375px, 390px, and 430px mobile viewports and accessibility text-size enlargement.
- [ ] Test "Add to Home Screen" manifest, icons, viewport safe areas, and back navigation.
- [ ] Test camera, microphone and GPS permissions denied, revoked, and unavailable.
- [ ] Confirm geolocation does not claim background accuracy while Safari is locked or backgrounded.
- [x] Add source-level theme contrast regression tests for 3:1 shared borders, 4.5:1 placeholders and visible focus rings.\n- [x] Add source-level mobile regressions for safe areas, navigation labels/current page, GPS/manual fallback, microphone fallback/cleanup, reduced motion and focus visibility.
- [ ] Verify rendered touch controls, keyboard focus, text contrast and VoiceOver labels on a physical iPhone.
- [ ] Check no personal or GPS location data is publicly visible or included in shared analytics.

## 5. Reliability and operations

- [ ] Run `npm ci`, `npm test`, `npx tsc --noEmit`, `npm run build` and review security audit output.
- [ ] Investigate and remediate **all applicable high/critical npm dependency advisories**; do not run blind forced upgrades.
- [ ] Configure HTTPS, environment variables, redirects and Supabase Auth production URLs.
- [ ] Enable deployment error monitoring with private-data scrubbing and a tested incident response plan.
- [x] Add an encrypted backup integrity-manifest tool and safe manual export/restore runbook.\n- [ ] Create an actual encrypted database backup and complete a restore drill into a separately approved disposable target before enabling real users.
- [ ] Test network outage/failure handling; offline food, gym and GPS logging must not be claimed until implemented.
- [x] Publish a source-aligned privacy notice at `/privacy` covering current data categories, providers, GPS, export/deletion and known limits.
- [ ] Publish a monitored privacy contact and complete age-eligibility/guardian-consent and jurisdiction-specific legal review.
- [ ] Confirm provider-log and backup-retention practices; update the notice when confirmed.
- [ ] Run staging tests with test accounts and non-sensitive demonstration records.

## 6. Release sign-off

Production launch remains blocked until: **all Phase 10 checks pass**, database migrations and owner isolation are verified, high/critical security advisories are addressed, AI rate limiting is implemented, data deletion/export workflows exist, and iPhone end-to-end tests pass.

This checklist is an operational artifact, not an assertion that items have been completed.

## 7. Phase 13 — Supabase integration and tenant isolation

- [ ] Require the disposable PostgreSQL RLS test job to pass on the final `main` commit. It covers all 13 data tables, anonymous reads, ownership spoofing, cross-account mutations, and GPS/workout parent references.
- [ ] Identify the **correct AETHR Supabase project** before any schema changes. Multiple connected projects exist; do not guess the target.
- [ ] Apply/verify missing SQL migrations in a staging project after backup review.
- [ ] Run `supabase/verify_security.sql` in the confirmed project as a **read-only** RLS/grants inventory.
- [x] Validate real Auth/Data API read and write isolation with two disposable staging accounts; protected workflow run #4 passed across all 13 application tables. Physical-device acceptance remains separate.
- [ ] Re-run Supabase Security Advisor; investigate any warnings, then test iPhone Safari end to end.

The CI PostgreSQL JWT context is simulated. Passing those tests does **not** prove live Supabase Auth, Data API grants, or the project-specific migration state is correct. See `tests/db/README.md`.

## 8. Phase 14 — Real Supabase Auth/Data API staging validation

- [x] Add a fail-closed, read-only Auth/Data API verifier and automated mock regression tests.
- [x] Identify and provision the dedicated AETHR staging Supabase project (`qdbcdgtdkalashttdagt`).
- [ ] Audit the confirmed project's actual schema, RLS and grants using `supabase/verify_security.sql` and Supabase Security Advisor.
- [x] Confirm two disposable staging accounts have separate synthetic fixture records in all 13 application tables; protected workflow run #4 passed.
- [x] Run the protected real-staging Auth/Data API verification; workflow run #4 passed preflight and two-account read isolation.
- [x] Verify authenticated cross-account write isolation through actual staging Auth/Data API sessions; workflow run #4 passed. [ ] Physical iPhone Safari login, data privacy and permissions remain pending.

**Automated CI does not contact the user's Supabase project.** See `STAGING_SECURITY.md`. No live database has been migrated by this phase.

## 9. Phase 15 — AI request spending guard

- [x] Add persistent per-user AI usage limits (12 meal analyses, 4 transcriptions per UTC hour), atomic database counters and fail-closed HTTP responses.
- [x] Add disposable PostgreSQL permission/quota tests and AI endpoint regression tests to CI.
- [ ] Confirm the target AETHR **staging** project and apply `supabase/phase15.sql` in the correct database after the full schema migration review.
- [ ] Validate the quota RPC and HTTP 429/503 behavior through two real staging accounts, including simultaneous requests.
- [ ] Audit the intentional `SECURITY DEFINER` public RPC and confirm `anon` has no EXECUTE privilege and private counters are inaccessible.
- [ ] Configure separate staging/production OpenAI projects, usage notifications, and project RPM/TPM limits; record the actual settings in `AI_SPENDING_CONTROLS.md`.
- [ ] Verify whether provider budget thresholds are notification-only or enforce a hard stop; do not treat alerts as spending caps.
- [ ] Rehearse emergency provider-key revocation and server-side secret removal in staging.
- [ ] Do not claim AETHR has a global dollar-spend cap: the app currently enforces per-user request quotas only.
- [ ] Test AI provider failure, network loss and manual-food-entry fallback on iPhone Safari.

**The code will fail closed until its database migration is installed. A passing GitHub build does not mean the live AI feature is operational.**

## 10. Phase 16 — Export and deletion safety

- [x] Add authenticated, no-store downloads of all 13 owned AETHR app tables, including GPS route points and child template exercises.
- [x] Add same-origin protection, explicit typed deletion confirmation, password reauthentication and a **server-only** Supabase Admin deletion route.
- [x] Add unit tests for ownership-scoped exports, pagination, failure on missing tables, confirmation and key protection.
- [x] Add a disposable PostgreSQL deletion-cascade test checking another user's records remain intact.
- [ ] Confirm the real AETHR staging project and apply/validate `supabase/phase16.sql` after Phase 4; without this FK fix, account deletion may fail when workout templates reference personal exercises. Only then configure a privileged deletion key.
- [ ] Test two disposable staging accounts end to end, including export completeness, failed/missing credentials, account deletion and re-login denial.
- [ ] Document backup retention, any external/AI-provider records and privacy rights/contact options before public launch.
- [ ] Verify secure file handling and accessible controls on iPhone Safari.

**No live user was deleted and no privileged deployment key was configured by this development phase.** See `ACCOUNT_PRIVACY.md`.

## 11. Phase 17 — Integration and iPhone readiness

- [x] Add a reproducible local production-build HTTP smoke test for routing, API privacy, installation metadata, icons and security response headers.
- [x] Ensure the PWA manifest can be fetched while logged out and protected APIs return JSON 401 (not HTML redirects).
- [x] Add `IPHONE_QA.md` with structured real-device acceptance and staging test steps.
- [x] Identify the dedicated AETHR staging Supabase project.
- [x] Deploy the isolated non-production AETHR staging app and configure its staging Auth redirect URLs and protected environment.
- [x] Verify two-user staging read and write isolation; workflow run #4 passed. Deleted-account/re-login acceptance remains part of the separate physical/staging release checklist.
- [ ] Complete real iPhone Safari and Add to Home Screen testing, including camera/microphone/GPS permission denial, offline failures and accessibility.
- [ ] Review the complete `IPHONE_QA.md` acceptance checklist and record evidence before production release.

**GitHub HTTP checks use localhost and placeholder environment values. They do not substitute for a live Supabase or physical iPhone test.**

## 12. Phase 18 — Verified staging setup and integration

- [x] Add a read-only 18-check migration, grants and RLS schema inventory; check it in disposable PostgreSQL CI.
- [x] Add fail-closed, HTTPS-only staging app identity and unauthenticated routing preflight with regression tests.
- [x] Add a manual GitHub Actions workflow limited to `main`, protected `aethr-staging` environment settings, approved project ref and two independent staging-only Auth accounts.
- [x] Confirm the dedicated AETHR staging Supabase project.
- [x] Establish the distinct HTTPS AETHR staging app and configure the approved staging Supabase URL and public key.
- [ ] Set GitHub environment required reviewers, project-ref variables and test-only credentials as described in `STAGING_RUNBOOK.md`; do not paste them into chat or PRs.
- [x] Run **Verify AETHR Staging (manual)** from `main`; protected workflow run #4 passed and is linked above.
- [ ] Complete the physical iPhone Safari acceptance tests in `IPHONE_QA.md` before public release. Live staging read/write isolation is complete and recorded in Section 14.

**Only read-only project metadata was inspected while developing Phase 18. No live migrations, deployments or real-account changes were made.**


## 13. Phase 19 — Full RLS write-isolation regression coverage

- [x] Add CI-only UPDATE and DELETE denial checks for all 13 account-owned tables.
- [x] Test that account A cannot reassign owned rows to account B, including template, workout-session and GPS parent relationships.
- [x] Run all tests against synthetic users in a disposable PostgreSQL service with explicit table grants and transaction rollback.
- [x] Run the separate real Supabase Data API staging workflow; protected workflow run #4 passed.
- [x] Validate live authenticated write isolation with two disposable staging accounts; protected workflow run #4 passed. CI simulation alone is not treated as live verification.

**No real account or live database is touched by the Phase 19 CI test.**


## 14. Phase 21D — live staging verification evidence

- [x] Protected staging preflight passed.
- [x] Two-account read isolation passed across all 13 application tables.
- [x] Authenticated write-policy isolation passed using disposable synthetic records.
- [x] Temporary rows were removed and original profile/reminder settings were restored.
- [x] No production resources were accessed; deployment protection remained enabled.

Evidence: [GitHub Actions run #4](https://github.com/Zeddo18/aethr/actions/runs/47589253964), main commit `cb0fd39696419bd32055ff0759ddb55e687ca8ec`.

Still open: physical iPhone Safari and Add to Home Screen acceptance, accessibility and permission checks, global AI provider budgets, privacy review, backup/restore and production configuration review.

## 15. Phase 29A — Backup and restore readiness

- [x] Confirm the connected Supabase organization plan and document the current Free-plan backup limitations.
- [x] Document the Supabase CLI manual logical export workflow and sensitive-file handling.
- [x] Distinguish the AETHR JSON export from a full database backup and identify platform configuration/Storage exclusions.
- [x] Require a separate isolated restore target; prohibit restore drills over current staging or production.
- [x] Add CI regression tests for the runbook's safety claims.
- [ ] Create and verify an encrypted manual backup. This requires a trusted Docker-capable environment and privately supplied staging database connection details.
- [ ] Complete a restore drill into a separately approved disposable target; confirm cost before creating any hosted project.
- [ ] Decide backup destination, retention, cadence, recovery point objective and recovery time objective. These are operator decisions and are intentionally not invented here.

**Current result:** documentation and tests only. No backup or restore was performed. See `BACKUP_RESTORE_RUNBOOK.md`.


## Phase 32 — AI request cost and upload safeguards

- [x] Restrict meal analysis to the approved lower-cost model and enforce a 3 MiB decoded image limit before quota consumption (Phase 32A).
- [x] Cap nutrition lookups at five distinct ingredients per meal and two concurrent provider requests (Phase 32B).
- [x] Validate transcription audio container signatures against declared MIME types before quota consumption (Phase 32C, merged PR #44).
- [ ] Configure and verify independent OpenAI project spending budgets/alerts and abuse monitoring. Per-user hourly quotas do not protect against mass sign-up abuse or guarantee a dollar ceiling.
- [ ] Verify the actual staging Supabase quota migration is applied to the approved AETHR staging project; CI simulation alone is not live database evidence.

These changes do not establish a global provider rate limit, global dollar budget, backup/restore recovery point or production readiness. No production settings or live user data are changed by these code phases.


## Phase 32D — AI provider spending and abuse controls

- [x] Document implemented per-user request quotas, model/image/audio limits, timeouts and bounded nutrition lookup fan-out.
- [ ] Configure and verify provider-side project spending budgets, usage alerts and emergency key-revocation procedure.
- [ ] Verify the actual staging quota migration against the approved staging project; CI simulation is not live database evidence.

## Phase 33A — backup manifest verification hardening

- [x] Validate manifest metadata against an exact schema, canonical UTC timestamp and CLI-version format.
- [x] Validate every file record, positive safe byte size and lowercase SHA-256 digest; reject unexpected encrypted SQL dump filenames.
- [x] Exercise the actual local `create` and `verify` commands in CI, including a tampering case that must exit nonzero.
- [ ] Create and verify an actual encrypted manual backup from a trusted Docker-capable environment with private staging connection details.
- [ ] Complete an isolated restore drill after a separate disposable target and any associated cost are explicitly approved.

Phase 33A is local-tooling hardening only. It does not establish a backup schedule, recovery point, recovery time, or successful restore.


## Phase 34 — in-app Nutrition Coach

- [x] Add an authenticated single-turn educational Nutrition Coach page and API.
- [x] Keep food diary sharing off by default and require per-request opt-in.
- [x] Minimize diary context to the user's own last seven days, 40 rows maximum, without IDs or notes.
- [x] Add a separate fail-closed per-user coach quota (8/hour) and preserve existing AI quotas.
- [x] Add CI migration coverage, API-order tests, context minimization tests and operator documentation.
- [x] Apply Phase 34 to the approved staging project after checking migration history; verify migration record and quota function grants.
- [ ] Verify the live staging coach flow with a disposable account, including both diary opt-in and opt-out.
- [ ] Independently verify OpenAI project usage alerts and budget behavior.

This PR does not store coach conversations, apply a live database migration, configure provider billing, or certify production readiness.


## Phase 35 — in-app Workout Coach

- [x] Add an authenticated single-turn Workout Coach page and API.
- [x] Keep workout-history sharing off by default and require per-request opt-in.
- [x] Minimize history to the user's own last 14 days, up to 12 sessions and 80 sets, without account IDs, notes or GPS.
- [x] Add a separate fail-closed quota of 6 replies per authenticated user per UTC hour.
- [x] Add CI migration coverage, privacy/data-minimization tests and operator documentation.
- [x] Apply Phase 35 to the approved staging project after checking migration history; verify migration record and quota function grants.
- [ ] Verify the live staging flow with a disposable account, including history opt-in and opt-out.
- [ ] Independently verify provider-side usage alerts and budget behavior.

This PR does not store coach conversations, apply a live database migration, configure provider billing or certify production readiness.


## Phase 36 — in-app Run Coach

- [x] Add an authenticated single-turn Run Coach page and API.
- [x] Keep activity-history sharing off by default and require per-request opt-in.
- [x] Minimize history to the user's own last 14 days, up to 20 summaries, without GPS routes, coordinates or notes.
- [x] Add a separate fail-closed quota of 6 replies per authenticated user per UTC hour.
- [x] Add CI migration coverage, privacy/data-minimization tests and operator documentation.
- [x] Apply Phase 36 to the approved staging project after checking migration history; verify migration record and quota function grants.
- [ ] Verify the live staging flow with a disposable account, including history opt-in and opt-out.
- [ ] Independently verify provider-side usage alerts and budget behavior.

This PR does not store coach conversations, apply a live database migration, configure provider billing or certify production readiness.


## Phase 37 — in-app Recovery Coach

- [x] Add an authenticated single-turn Recovery Coach page and API.
- [x] Keep recovery-history sharing off by default and require per-request opt-in.
- [x] Minimize history to the user's own last 14 days, up to 14 summaries, without notes or exact sleep timestamps.
- [x] Add a separate fail-closed quota of 6 replies per authenticated user per UTC hour.
- [x] Add CI migration coverage, privacy/data-minimization tests and operator documentation.
- [x] Apply Phase 37 to the approved staging project after checking migration history; verify migration record and quota function grants.
- [ ] Verify the live staging flow with a disposable account, including history opt-in and opt-out.
- [ ] Independently verify provider-side usage alerts and budget behavior.

This PR does not store coach conversations, apply a live database migration, configure provider billing or certify production readiness.


## Phase 37 — in-app Recovery Coach

- [x] Add an authenticated single-turn Recovery Coach page and API.
- [x] Keep recovery-history sharing off by default and require per-request opt-in.
- [x] Minimize history to the user's own last 14 days, up to 14 summaries, without notes or exact sleep timestamps.
- [x] Add a separate fail-closed quota of 6 replies per authenticated user per UTC hour.
- [x] Add CI migration coverage, privacy/data-minimization tests and operator documentation.
- [x] Apply Phase 37 to the approved staging project after checking migration history; verify migration record and quota function grants.
- [ ] Verify the live staging flow with a disposable account, including history opt-in and opt-out.
- [ ] Independently verify provider-side usage alerts and budget behavior.

This PR does not store coach conversations, apply a live database migration, configure provider billing or certify production readiness.


## Phase 38 — in-app Progress Coach

- [x] Add an authenticated single-turn Progress Coach page and API.
- [x] Keep four-week progress sharing off by default and require per-request opt-in.
- [x] Aggregate raw user records on the server; send only weekly counts and totals.
- [x] Add a separate fail-closed quota of 6 replies per authenticated user per UTC hour.
- [x] Add CI migration coverage, aggregation/privacy tests and operator documentation.
- [x] Apply Phase 38 to the approved staging project after checking migration history; verify migration record and quota function grants.
- [ ] Verify the live staging flow with a disposable account, including history opt-in and opt-out.
- [ ] Independently verify provider-side usage alerts and budget behavior.

This PR does not store coach conversations, apply a live database migration, configure provider billing or certify production readiness.


## Phase 38 — in-app Progress Coach

- [x] Add an authenticated single-turn Progress Coach page and API.
- [x] Keep four-week progress sharing off by default and require per-request opt-in.
- [x] Aggregate raw user records on the server; send only weekly counts and totals.
- [x] Add a separate fail-closed quota of 6 replies per authenticated user per UTC hour.
- [x] Add CI migration coverage, aggregation/privacy tests and operator documentation.
- [ ] Apply Phase 38 to the approved staging project after checking migration history.
- [ ] Verify the live staging flow with a disposable account, including history opt-in and opt-out.
- [ ] Independently verify provider-side usage alerts and budget behavior.

This PR does not store coach conversations, apply a live database migration, configure provider billing or certify production readiness.
