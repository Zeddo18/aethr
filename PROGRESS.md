# AETHR Development Progress

Updated December 5, 2026. This file summarizes verified repository and staging state; it is **not** a live-production certification.

## Implemented and merged — Phases 1–20

- Phase 1: App foundation and Supabase authentication.
- Phase 2: Food diary and nutrition logging.
- Phase 3: AI-assisted food logging with confirmation.
- Phase 4: Gym Tracker — sessions, exercise sets, templates and history.
- Phase 5: Run/walk/treadmill logging, optional foreground GPS.
- Phase 6: Saved foods, recipes and barcode lookup.
- Phase 7: Progress analytics.
- Phase 8: Recovery and wellness journal.
- Phase 9: App settings, optional reminders and installation experience.
- Phase 10: Launch-readiness checklist and automated checks.
- Phase 11: Production dependency security remediation.
- Phase 12: Development dependency audits and toolchain upgrade.
- Phase 13: PostgreSQL migrations and two-account RLS tests in CI.
- Phase 14: Opt-in staging Supabase Auth/Data API read-only verification.
- Phase 15: Database-backed AI request quotas and fail-closed spending protection.
- Phase 16: Account privacy controls, private data export and password-confirmed deletion.
- Phase 17: HTTP smoke verification and iPhone QA readiness.
- Phase 18: Protected, manual-only real-staging readiness workflow.
- Phase 19: Exhaustive disposable-PostgreSQL cross-account UPDATE/DELETE and ownership-transfer regression tests.
- Phase 20: Dedicated staging Supabase project, security hardening, separate Vercel staging project and deployment.

## Phase 20 — dedicated staging environment (provisioned)

### Supabase
- Dedicated project: `aethr-staging`, Singapore (`ap-southeast-1`), project ref `qdbcdgtdkalashttdagt`.
- Project is active and healthy; database is PostgreSQL 17.
- Applied the reviewed base schema and phase migrations in order: `schema.sql`, `phase2.sql`, `phase4.sql`, `phase5.sql`, `phase6.sql`, `phase8.sql`, `phase9.sql`, `phase15.sql`, `phase16.sql`, and `phase20.sql`.
- All 13 public application tables have RLS enabled. Anonymous table and sequence privileges were revoked.
- The signup trigger function has an empty search path and restricted execution grants. The authenticated AI quota RPC is restricted to authenticated users and derives identity from `auth.uid()`.
- The Phase 19 SQL write-isolation suite was run against this staging database with synthetic accounts; cross-account write and ownership/parent reassignment checks passed. Synthetic users and records were cleaned up.
- No production or unrelated Supabase project was modified.

### Vercel
- Separate project: `aethr-staging`, in the user-approved `Flash Card for abby` team.
- Connected repository: `Zeddo18/aethr`.
- Canonical alias: `https://aethr-staging.vercel.app`.
- Latest verified deployment: `READY`, built from main commit `ca98d9a1748a1855fab32ac2f6daa18f9d51ca4a`.
- Vercel SSO protection is enabled for non-custom domains. Do not bypass or disable it for testing.
- The Vercel project has only the staging Supabase URL and public publishable key configured as `NEXT_PUBLIC_*` variables. No service-role key or OpenAI key was found in the listed project environment variables.
- The staging Supabase Auth Site URL and `/auth/callback` redirect were saved by the user; this setting has not been independently read back through the available Supabase management interface.

## Phase 21 — real Auth/Data API integration (in progress)

### Phase 21 — protected staging preflight code (merged)

- PR #21 merged to main as `563c5acffd4ec563b1abc04617aadf5f8307d0d9`.
- GitHub Actions now passes the project-scoped Vercel automation bypass secret as the `x-vercel-protection-bypass` header to the validated staging origin for GET-only app checks. The token is not placed in URLs or logs.
- Vercel SSO protection remains enabled; no deployment protection settings were weakened.
- Regression tests cover header-only token delivery, normal query strings, missing token behavior and malformed header values.
- PR CI passed: SQL policy tests, dependency audits, 82 unit tests, TypeScript, production build and mobile/server smoke checks.
- The post-merge main deployment on the dedicated staging Vercel project reached `READY`.
- This is implementation readiness only. The Vercel token and four disposable-account GitHub secrets still need to be configured by the project owner, and two disposable accounts plus synthetic fixtures across all 13 tables are still required before real Auth/Data API verification.

### Latest documented staging inventory
- The staging runbook's later read-only inventory records 3 Auth accounts.
- Two accounts each appear to have synthetic fixtures in all 13 application tables; a third account has no application fixtures.
- The two populated accounts have **not** been matched to the protected GitHub test-account secrets or confirmed by the owner as disposable. Do not sign in with them or run write tests until that confirmation is made.
- The account inventory and fixtures are not sufficient proof of isolation. The protected Auth/Data API workflow must still verify the exact configured accounts.

### Remaining gates
1. Confirm or create **two disposable staging-only Auth accounts**. Do not use real personal accounts or personal health data.
2. Configure the protected GitHub environment `aethr-staging` with the non-secret staging identity variables, the Vercel automation bypass secret, and four account credential secrets listed in `STAGING_RUNBOOK.md`. The GitHub environment's current settings could not be inspected with the available integration, so they remain unverified. Keep Vercel SSO protection enabled.
3. Seed separate synthetic fixtures for both users in all 13 application tables. The current Auth count alone is not enough for the read-only verifier to pass.
4. Run the manual `Verify AETHR Staging (manual)` workflow on `main` with the exact approved project ref. It signs in both accounts, independently verifies both sessions, checks own/cross-account/anonymous SELECT visibility and signs out locally. It does not mutate application rows.
5. Separately complete real Data API write-policy verification using disposable fixtures. Do not run destructive tests on real or production accounts.
6. Complete physical iPhone Safari, Add to Home Screen, permissions, accessibility, recovery and backup/restore QA.

**Current blocker:** two confirmed disposable test accounts, their protected GitHub secrets, and per-table synthetic fixtures are not yet available/verified. No credentials should be sent in chat.

## Still required before public launch

- Complete Phase 21 real Auth/Data API and write-isolation checks.
- Complete physical iPhone QA and accessibility/permission testing.
- Review global AI provider budgets, privacy notice, export/deletion and backup/restore.
- Independently verify production configuration and release checklist.

**Passing GitHub CI and staging SQL checks do not certify the live website or production.**


## Phase 22 — API request hardening (merged and verified)

Merged to `main` as commit `180c467e40c27b6e652fd1033a2d355cc2d53c1c`.

- Bounded streamed request-body reads enforce actual byte limits.
- JSON endpoints require the expected content type, valid UTF-8 and valid JSON.
- Same-origin checks protect authenticated account-mutating API routes.
- Multipart audio uploads are size-limited before parsing and validated again before transcription.
- Authenticated API responses use `Cache-Control: private, no-store` and `Vary: Cookie`.
- Regression coverage includes malformed/oversized bodies, CSRF-guard coverage, audio parsing and API cache headers.

**Status:** merged. This code-only phase did not change Supabase schema, staging data, production settings or credentials. It does not replace Phase 21's live staging verification.

## Phase 23 — staging write-verifier repair (merged and verified)

Merged to `main` as commit `d76455787a137d6959591a51088c086d5c891e37`.

- Corrected the forged-insert verifier helper references to the declared `expectSpoofedInsertDenied()` function.
- Confirmed one helper declaration, seven call sites and no stale helper-name references.
- Added a regression test to prevent the mismatch from returning.
- GitHub Actions passed SQL policy tests, dependency audits, verifier syntax, unit tests, TypeScript, production build, and mobile/server smoke checks.
- The Vercel status check for the commit reported success.

**Status:** merged and CI-verified. No authenticated staging write workflow or production database operation was run as part of this phase.

## Phase 21D — remaining live staging verification gate

The Phase 21C/21D verifier code is present and CI-checked, but live authenticated Data API write-policy verification remains unrun.

- The latest staging runbook inventory records two accounts with synthetic fixtures across all 13 tables and a third account without fixtures.
- The project owner has confirmed in ChatGPT that the two fixture-populated accounts are disposable staging-only test accounts.
- Their exact identities have not been supplied in chat or independently matched to the protected GitHub environment secrets.
- The protected environment variables/secrets and Vercel automation secret have not been independently verified.
- The manual workflow has not been dispatched; the GitHub integration used for this work does not expose a workflow-dispatch action.
- Before dispatch, verify that the protected environment is named `aethr-staging`, all required variables/secrets are configured, and the two account secrets identify only the confirmed disposable staging accounts.
- No credentials should be shared in chat.

**Current blocker:** protected GitHub environment configuration and identity-to-secret matching remain unverified. Do not run the write verifier until those checks are confirmed.


## Phase 21D configuration inspection — December 5, 2026

Inspection baseline: `f8fc94b1f84e0a6a896d126cef74c75b129bd917`.

Verified during this inspection:
- The GitHub environment `aethr-staging` exists. Its five required secret names are present; no secret values were read or changed.
- The approved project ref and Supabase URL match `qdbcdgtdkalashttdagt`. The staging app URL and explicit non-production confirmation flag match the runbook. A public/publishable-key variable is present; its value is intentionally omitted here.
- The optional production-app URL is absent from this environment; the checked-in preflight treats it as optional.
- Supabase management metadata reports `aethr-staging` as `ACTIVE_HEALTHY` in Singapore. This metadata check does not establish authenticated Data API access or RLS behavior.
- The dedicated Vercel staging deployment is `READY` at the inspection baseline, and the staging project's public Supabase URL matches the approved project. Only the two expected public Supabase client variable names were listed. Vercel's `production` target refers to this dedicated staging Vercel project, not an approved production database.
- The manual workflow is active, targets `main`, and selects the `aethr-staging` environment. No environment protection settings were modified or bypassed.

**BLOCKED — not dispatched.** The owner needs to privately verify that the existing A/B credential-secret pairs correspond to the two confirmed disposable accounts in the approved staging project. Secret-name presence is not identity verification. Do not request or paste credentials in chat.

Live results: preflight **NOT RUN**; read-only two-account checks **NOT RUN**; authenticated write-policy checks **NOT RUN**. No workflow run URL exists for this inspection. Synthetic cleanup and profile/reminder restoration are **NOT EXERCISED** because no live tests were started. No database records, Auth users, credentials, RLS policies or protection settings were changed.

After the private mapping is confirmed, recheck current main/configuration, dispatch the existing workflow with the exact approved project ref, and inspect all three stages and cleanup before declaring Phase 21D complete. Existing public-launch gates remain in place.
