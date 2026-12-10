# AETHR Phase 20–21 — Staging integration runbook

**Latest status (December 6, 2026): Phase 21D live staging verification PASSED.** See Section 10 for the run record. The earlier account-preparation notes below are historical setup instructions and are superseded by that successful run. See Section 11 for the execution record.

## 1. Verified staging environment

### Supabase
- Project: `aethr-staging`
- Region: Singapore (`ap-southeast-1`)
- Project ref: `qdbcdgtdkalashttdagt`
- API origin: `https://qdbcdgtdkalashttdagt.supabase.co`
- Database: PostgreSQL 17
- Status at last check: active and healthy

This is the dedicated non-production AETHR project. Never use production accounts or personal health/location data for staging tests.

### Vercel
- Project: `aethr-staging`
- Team: `Flash Card for abby` (explicitly approved by the user)
- Repository: `Zeddo18/aethr`
- Canonical alias: `https://aethr-staging.vercel.app`
- Latest verified deployment: `READY`, main commit `ca98d9a1748a1855fab32ac2f6daa18f9d51ca4a`
- Vercel SSO protection is enabled for non-custom domains. Use only the authorized access path; do not disable or bypass protection.

The Vercel project has these two public client settings configured:
- `NEXT_PUBLIC_SUPABASE_URL` — points to the dedicated staging project.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — contains the staging project's public publishable key.

The project environment listing contained no service-role/secret key or OpenAI key. Do not add either to a `NEXT_PUBLIC_*` variable.

The user reported saving the Supabase Auth Site URL and callback redirect:
- Site URL: `https://aethr-staging.vercel.app`
- Redirect URL: `https://aethr-staging.vercel.app/auth/callback`

The available Supabase management integration cannot read back Auth URL Configuration, so this remains user-confirmed rather than independently verified.

## 2. Database schema and security already applied

Applied to the new, initially empty staging project in this order:

1. `supabase/schema.sql`
2. `supabase/phase2.sql`
3. `supabase/phase4.sql`
4. `supabase/phase5.sql`
5. `supabase/phase6.sql`
6. `supabase/phase8.sql`
7. `supabase/phase9.sql`
8. `supabase/phase15.sql`
9. `supabase/phase16.sql`
10. `supabase/phase20.sql`

Do not replay these migrations blindly. Check migration history and schema first.

Verified previously:
- 13 public application tables exist with RLS enabled.
- Anonymous table and sequence privileges were revoked.
- Signup trigger execution and search path were hardened.
- The authenticated AI quota RPC derives the user from `auth.uid()` and is not executable by `anon`.
- The Phase 19 SQL write-isolation suite passed against this staging database using synthetic accounts; the synthetic fixtures were cleaned up.

## 3. Phase 21 account state — verified

The protected Phase 21D workflow successfully authenticated the two disposable staging-only accounts and verified their separate synthetic records across all 13 application tables.

- The exact account credentials remained in the protected GitHub environment; no credentials were copied into chat, logs or repository files.
- The workflow completed its two-account read-isolation checks and authenticated Data API write-policy checks.
- The verifier confirmed cleanup of all temporary records and restoration of the original profile and reminder settings.
- Do not reuse these accounts for real personal or health data. Do not expose their identities or credentials in documentation.

## 4. Protected GitHub environment requirements

The manual workflow is `.github/workflows/verify-staging.yml`. It runs only on explicit `workflow_dispatch` from `main`, uses the protected GitHub environment `aethr-staging`, and requires the exact project ref as an input.

Configure these environment variables in GitHub → Settings → Environments → `aethr-staging`:

- `AETHR_STAGING_APPROVED_PROJECT_REF=qdbcdgtdkalashttdagt`
- `AETHR_STAGING_SUPABASE_URL=https://qdbcdgtdkalashttdagt.supabase.co`
- `AETHR_STAGING_SUPABASE_PUBLISHABLE_KEY` — public publishable key for this staging project
- `AETHR_STAGING_APP_URL=https://aethr-staging.vercel.app`
- `AETHR_STAGING_APP_VERIFIED=I_CONFIRMED_THIS_APP_IS_NOT_PRODUCTION`
- `AETHR_PRODUCTION_APP_URL` — production origin, if one is known and independently verified

Also configure this **environment secret**:

- `VERCEL_AUTOMATION_BYPASS_SECRET` — a project-scoped Vercel Protection Bypass for Automation secret used only by the staging preflight's GET requests.

### Create the Vercel automation secret

The staging Vercel project has SSO protection enabled. GitHub Actions cannot complete the unauthenticated HTTP preflight through that protection unless it presents an approved automation bypass. Keep SSO protection enabled; do not make the staging site public.

1. In Vercel, open the `aethr-staging` project → Settings → Deployment Protection.
2. Under **Protection Bypass for Automation**, create a secret with a note such as `AETHR staging GitHub Actions preflight`.
3. Copy the generated secret once and add it to GitHub → Settings → Environments → `aethr-staging` as the `VERCEL_AUTOMATION_BYPASS_SECRET` environment secret.
4. Do not paste it into ChatGPT, a PR, source code, workflow inputs or logs.
5. Revoke it in Vercel and remove the GitHub environment secret when automated preflight access is no longer needed. Rotate it if exposed.

This token can bypass deployment protection across the Vercel project until revoked. Because this is a dedicated staging project, scope the token to this project only and store it only in the protected GitHub environment. The preflight sends it as the `x-vercel-protection-bypass` HTTP header to the validated staging origin; it is not added to URLs or logged.

Configure these **environment secrets** using two disposable staging-only accounts:

- `AETHR_TEST_A_EMAIL`
- `AETHR_TEST_A_PASSWORD`
- `AETHR_TEST_B_EMAIL`
- `AETHR_TEST_B_PASSWORD`

Use GitHub's secret input UI. Never paste passwords, private keys or service-role keys into ChatGPT, source code, workflow inputs, PRs or logs. Require environment reviewers if available. The GitHub environment settings could not be inspected through the connected GitHub tools; do not assume these values or secrets already exist.

## 5. Prepare synthetic fixtures

After confirming the two accounts are disposable staging-only accounts, create separate synthetic records for both accounts in every table listed in `lib/staging-security.mjs`:

- `profiles`
- `meal_entries`
- `exercises`
- `workout_templates`
- `workout_template_exercises`
- `workout_sessions`
- `workout_sets`
- `activities`
- `activity_route_points`
- `saved_foods`
- `saved_recipes`
- `wellness_logs`
- `reminder_preferences`

Use clearly synthetic values only. Respect foreign-key relationships: template exercises must reference each user's own template and exercise; workout sets must reference each user's own session; route points must reference each user's own GPS activity. Never copy real user data.

## 6. Run the read-only Auth/Data API verifier

1. Open GitHub → Actions → **Verify AETHR Staging (manual)**.
2. Choose branch `main`.
3. Enter project ref exactly: `qdbcdgtdkalashttdagt`.
4. Run only after the protected environment variables/secrets and both test accounts are configured.

The workflow:
- Validates explicit staging identity, HTTPS app origin, public key and separate test accounts.
- Performs staging app GET checks.
- Signs in both accounts with password authentication and independently calls `getUser()`.
- Checks that each account sees its own fixture, cannot see the other account's fixture, and anonymous clients cannot see either account's fixture across all 13 tables.
- Signs out the two temporary local sessions in a `finally` block.
- Does **not** insert, update or delete application rows.

A missing fixture is an inconclusive failure, not an RLS pass. After this read-only step passes, the same workflow runs the Phase 21C authenticated write-policy verifier.

## 7. Phase 21C authenticated Data API write-policy checks

The manual workflow now runs `npm run verify:staging:writes` after the read-only verifier passes. It uses the same two protected staging-account secrets and the public/publishable key; it never uses a service-role key or direct SQL connection.

The write verifier creates unique synthetic records through the authenticated Data API for both accounts, then checks:

- Owner INSERT succeeds for 11 synthetic-record tables: meal entries, exercises, workout templates and their exercise links, workout sessions and sets, activities and GPS points, saved foods, saved recipes, and wellness logs.
- Cross-account INSERTs with forged owner IDs return PostgreSQL RLS error `42501`. Direct `user_id` spoofing is tested separately from the parent-reference checks for workout sets and GPS points.
- Child records cannot reference another account's workout template, private exercise, workout session or GPS activity.
- Owners can UPDATE tables that currently have UPDATE policies.
- Tables without an UPDATE policy remain non-updatable even by their owner.
- Attempts to reassign a record's `user_id` to the other account return `42501`.
- Cross-account UPDATE and DELETE operations return no rows. After each attempted UPDATE, the verifier re-reads the exact target fields through the real owner and confirms they are unchanged; this catches hidden mutations even if the attacking client cannot see a RETURNING row.
- Owners can DELETE the temporary records created by the verifier. Final cleanup independently re-reads every temporary row and fails if any synthetic record remains.

The current schema intentionally has no UPDATE policy for `workout_template_exercises`, `workout_sets`, `activity_route_points`, `saved_foods` or `saved_recipes`; the test confirms those owner updates remain blocked. Profile creation is handled by the Auth signup trigger, so the script verifies profile ownership and updates the synthetic test profile instead of trying to create a duplicate. It also temporarily changes Account A's profile display name and reminder preferences, then restores their original values in the cleanup path.

The script does not create or delete Auth users, existing profiles or existing reminder-preference rows. Profile creation is Auth-trigger-managed, and each configured test account already has a reminder-preference row, so those two tables are checked through owner updates and cross-account access rather than recreated. It removes the temporary application records it creates and fails if cleanup requests return database errors. If a workflow is forcibly cancelled, inspect the two staging accounts' profile/reminder settings and synthetic records before rerunning.

Run only with two accounts confirmed to be disposable staging-only accounts. Never run against production or accounts containing real personal data.

## 8. Physical iPhone QA and release gates

### Password recovery setup

1. In the dedicated `aethr-staging` Vercel project, set `AETHR_AUTH_ORIGIN=https://aethr-staging.vercel.app` for the applicable Preview and Production environments. Deploy the intended build with that setting.
2. Confirm `https://aethr-staging.vercel.app` resolves to that exact deployment before testing. If a preview build is the intended target, assign the canonical alias to that build within the staging project. Keep Vercel SSO enabled.
3. In Supabase staging project `qdbcdgtdkalashttdagt`, verify that Auth Site URL matches the canonical staging origin and that the redirect allowlist has the exact entry `https://aethr-staging.vercel.app/auth/callback`. Avoid wildcards. The matching Site URL origin permits the recovery query parameter.
4. Use the canonical hostname and the same browser throughout a later, separately authorized delivery test. Automated checks use mocked Auth and do not demonstrate email delivery or reset-link handling on physical Safari.

Phase 21D staging Auth/Data API verification is complete. The remaining acceptance work is physical-device and release review:

- Use `IPHONE_QA.md` with a physical iPhone and synthetic staging data.
- Test Safari, Add to Home Screen, accessibility, camera/microphone/location permission denial, network loss, foreground-only GPS, export/deletion and backup/restore.
- Review global AI provider budgets, privacy disclosures and production configuration.

Public release remains blocked until physical iPhone QA and the remaining privacy, AI-spending, backup/restore and production configuration gates are complete.

## 9. Phase 22 — API request hardening

The Phase 22 implementation branch adds defense-in-depth protections to state-changing API endpoints:

- Same-origin validation is required for authenticated browser mutations. Requests with a missing, opaque or mismatched Origin are rejected before the handler changes data.
- JSON bodies are read as a stream with a route-specific maximum byte count. The optional Content-Length header is an early rejection hint, not the only limit.
- JSON endpoints require `application/json`, valid UTF-8 and valid JSON.
- Multipart audio requests are capped before `formData()` parsing; the uploaded file is separately checked for size and supported media type.
- Authenticated API responses carry `Cache-Control: private, no-store` and `Vary: Cookie`.

The code changes are covered by unit tests and the normal CI build and are merged to `main`. Phase 21D live staging verification is recorded in Section 11. Future code or schema changes may require a targeted staging rerun; use only disposable staging accounts.

## 10. Phase 22–23 code status

### Phase 22 — API request hardening
- Merged to `main` as `180c467e40c27b6e652fd1033a2d355cc2d53c1c`.
- Account-mutating API routes use same-origin checks and bounded request-body parsing.
- Authenticated API responses are marked private and non-cacheable.
- Unit tests, TypeScript, production build and repository CI passed.

### Phase 23 — staging write-verifier helper repair
- Merged to `main` as `d76455787a137d6959591a51088c086d5c891e37`.
- The write verifier uses the declared `expectSpoofedInsertDenied()` helper at all seven forged-insert call sites.
- The regression test checks the helper-reference count; repository CI passed.

## 11. Verified Phase 21D execution — December 6, 2026

GitHub Actions [workflow run #4](https://github.com/Zeddo18/aethr/actions/runs/47589253964) completed successfully on `main` at commit `cb0fd39696419bd32055ff0759ddb55e687ca8ec`.

The `verify-staging` job completed successfully, including:

1. Staging project and deployed-app preflight.
2. Two-account Auth and private Data API read-isolation verification across all 13 application tables.
3. Authenticated Data API write-policy verification using disposable synthetic rows.
4. Cleanup of temporary rows and restoration of the original profile and reminder settings.

No production resources were accessed. No credentials or secret values were exposed or changed. Vercel deployment protection remained enabled.

**Phase 21D status: COMPLETE.** A future rerun must remain manual, use `main`, the protected `aethr-staging` environment and disposable staging-only accounts. Stop on any preflight, isolation, write-policy, cleanup or restoration failure.



## Phase 34 — Nutrition Coach staging migration (applied December 11, 2026)

The Nutrition Coach requires `supabase/phase34.sql` after the already-applied Phase 15 quota schema. Before applying:

1. Confirm the target is the dedicated AETHR staging project `qdbcdgtdkalashttdagt`.
2. Inspect Supabase migration history and the existing `public.consume_ai_quota(text)` function and private quota constraint. Do not replay Phase 15.
3. Review `supabase/phase34.sql`; it preserves parse (12/hour) and transcription (4/hour) limits and adds coach (8/hour) per authenticated user.
4. Apply Phase 34 to staging only, then run the protected staging preflight/read-only checks and the approved two-account quota test if available.
5. Confirm that an unauthenticated caller cannot execute the RPC, one account cannot spend another account's quota, and the coach endpoint fails closed if the migration is absent.

The CI disposable PostgreSQL test applies Phase 15 then Phase 34 and validates the quota behavior. **CI success is not evidence that the live staging migration has been applied.** Do not apply this migration to production as part of this PR.


## Phase 35 — Workout Coach staging migration (applied December 11, 2026)

The Workout Coach requires `supabase/phase35.sql` after Phase 34. Before applying:

1. Confirm the target is the dedicated AETHR staging project `qdbcdgtdkalashttdagt`.
2. Inspect the migration history; do not replay Phase 34 or earlier migrations.
3. Review the quota migration. It preserves parse 12/hour, transcription 4/hour, Nutrition Coach 8/hour and adds Workout Coach 6/hour per authenticated user.
4. Apply Phase 35 to staging only after reviewing this PR and confirming the target.
5. Run the protected staging read-only checks and disposable two-account quota verification where available.

Applied `phase35_workout_coach_quota` on December 11, 2026 to the confirmed active AETHR staging project after checking migration history. A subsequent migration listing confirmed the migration is recorded. A read-only SQL check confirmed `authenticated` can execute `public.consume_ai_quota(text)`, while `anon` and `PUBLIC` cannot. Supabase Security Advisor still flags the intentionally exposed SECURITY DEFINER RPC for review; it derives identity from `auth.uid()` and uses an empty search path. CI applies Phases 15, 34 and 35 to a disposable PostgreSQL database. Do not apply this migration to production.


## Phase 36 — Run Coach staging migration (applied December 11, 2026)

The Run Coach requires `supabase/phase36.sql` after Phase 35. Before applying:

1. Confirm the target is the dedicated AETHR staging project `qdbcdgtdkalashttdagt`.
2. Inspect migration history; do not replay Phase 34 or 35.
3. Review the quota migration. It preserves parse 12/hour, transcription 4/hour, Nutrition Coach 8/hour, Workout Coach 6/hour and adds Run Coach 6/hour per authenticated user.
4. Apply Phase 36 to staging only after reviewing and merging this PR.
5. Verify migration history and quota function grants, then run the protected staging read-only checks and disposable two-account quota verification where available.

Applied `phase36_run_coach_quota` on December 11, 2026 to the confirmed active AETHR staging project after checking migration history. A subsequent migration listing confirmed the migration is recorded. A read-only SQL check confirmed `authenticated` can execute `public.consume_ai_quota(text)`, while `anon` and `PUBLIC` cannot. Supabase Security Advisor still flags the intentionally exposed SECURITY DEFINER RPC for review; it derives identity from `auth.uid()` and uses an empty search path. CI applies Phases 15, 34, 35 and 36 to a disposable PostgreSQL database. Do not apply this migration to production.


## Phase 37 — Recovery Coach staging migration (applied December 11, 2026)

The Recovery Coach requires `supabase/phase37.sql` after Phase 36. Before applying:

1. Confirm the target is the dedicated AETHR staging project `qdbcdgtdkalashttdagt`.
2. Inspect migration history; do not replay Phases 34, 35 or 36.
3. Review the quota migration. It preserves parse 12/hour, transcription 4/hour, Nutrition Coach 8/hour, Workout Coach 6/hour and Run Coach 6/hour, and adds Recovery Coach 6/hour per authenticated user.
4. Apply Phase 37 to staging only after reviewing and merging this PR.
5. Verify migration history and quota function grants, then run protected staging checks and disposable two-account quota verification where available.

Applied `phase37_recovery_coach_quota` on December 11, 2026 to the confirmed active AETHR staging project after checking migration history. A subsequent migration listing confirmed the migration is recorded. A read-only SQL check confirmed `authenticated` can execute `public.consume_ai_quota(text)`, while `anon` and `PUBLIC` cannot. Supabase Security Advisor still flags the intentionally exposed SECURITY DEFINER RPC for review; it derives identity from `auth.uid()` and uses an empty search path. CI applies Phases 15, 34, 35, 36 and 37 to a disposable PostgreSQL database. Do not apply this migration to production.


## Phase 38 — Progress Coach staging migration (applied December 11, 2026)

The Progress Coach requires `supabase/phase38.sql` after Phase 37. Before applying:

1. Confirm the target is the dedicated AETHR staging project `qdbcdgtdkalashttdagt`.
2. Inspect migration history; do not replay Phases 34–37.
3. Review the quota migration. It preserves parse 12/hour, transcription 4/hour, Nutrition Coach 8/hour, Workout Coach 6/hour, Run Coach 6/hour and Recovery Coach 6/hour, and adds Progress Coach 6/hour per authenticated user.
4. Apply Phase 38 to staging only after reviewing and merging this PR.
5. Verify migration history and quota function grants, then run protected staging checks and disposable two-account quota verification where available.

Applied `phase38_progress_coach_quota` on December 11, 2026 to the confirmed active AETHR staging project after checking migration history. A subsequent migration listing confirmed the migration is recorded. A read-only SQL check confirmed `authenticated` can execute `public.consume_ai_quota(text)`, while `anon` and `PUBLIC` cannot. Supabase Security Advisor still flags the intentionally exposed SECURITY DEFINER RPC for review; it derives identity from `auth.uid()` and uses an empty search path. CI applies Phases 15, 34–38 to a disposable PostgreSQL database. Do not apply this migration to production.


## Phase 38 — Progress Coach staging migration (pending)

The Progress Coach requires `supabase/phase38.sql` after Phase 37. Before applying:

1. Confirm the target is the dedicated AETHR staging project `qdbcdgtdkalashttdagt`.
2. Inspect migration history; do not replay Phases 34–37.
3. Review the quota migration. It preserves parse 12/hour, transcription 4/hour, Nutrition Coach 8/hour, Workout Coach 6/hour, Run Coach 6/hour and Recovery Coach 6/hour, and adds Progress Coach 6/hour per authenticated user.
4. Apply Phase 38 to staging only after reviewing and merging this PR.
5. Verify migration history and quota function grants, then run protected staging checks and disposable two-account quota verification where available.

CI applies Phases 15, 34–38 to a disposable PostgreSQL database. **CI success is not evidence that the live staging migration has been applied.** Do not apply this migration to production.
