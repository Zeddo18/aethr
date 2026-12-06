# AETHR Phase 20–21 — Staging integration runbook

**Latest status (December 6, 2026): Phase 21D live staging verification PASSED.** See Section 10 for the run record. The earlier account-preparation notes below are historical setup instructions and are superseded by that successful run.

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

The code changes are covered by unit tests and the normal CI build. They do not replace the manual Phase 21 staging Data API test. Do not use real account credentials or production records to validate them. Wait for the Phase 22 pull request's checks to pass before merging.

## 10. Verified Phase 21D execution — December 6, 2026

GitHub Actions [workflow run #4](https://github.com/Zeddo18/aethr/actions/runs/47589253964) completed successfully on `main` at commit `cb0fd39696419bd32055ff0759ddb55e687ca8ec`.

The `verify-staging` job completed successfully, including:

1. Staging project and deployed-app preflight.
2. Two-account Auth and private Data API read-isolation verification across all 13 application tables.
3. Authenticated Data API write-policy verification using disposable synthetic rows.
4. Cleanup of temporary rows and restoration of the original profile and reminder settings.

No production resources were accessed. No credentials or secret values were exposed or changed. Vercel deployment protection remained enabled.

**Phase 21D status: COMPLETE.** A future rerun must remain manual, use `main`, the protected `aethr-staging` environment and disposable staging-only accounts. Stop on any preflight, isolation, write-policy, cleanup or restoration failure.



### Phase 22 — API request hardening
- Merged to `main` as `180c467e40c27b6e652fd1033a2d355cc2d53c1c`.
- Account-mutating API routes now use same-origin checks and bounded request-body parsing.
- Authenticated API responses are marked private and non-cacheable.
- Unit tests, TypeScript, production build and repository CI passed for the merged implementation.
- This was a code-only change; it did not run live staging writes or modify production resources.

### Phase 23 — staging write-verifier helper repair
- Merged to `main` as `d76455787a137d6959591a51088c086d5c891e37`.
- The write verifier declares `expectSpoofedInsertDenied()` and uses that helper at all seven forged-insert call sites.
- Static inspection found one declaration, seven call sites and no stale `expectSpoofedInsert()` references.
- The regression test now asserts the expected helper-reference count.
- GitHub Actions passed SQL policy tests, dependency audits, staging-verifier syntax, unit tests, TypeScript, production build and mobile/server smoke checks.
- The Vercel status check for the commit reported success.

### Phase 21D — live verification is still gated
The passing code checks do not mean the live staging Data API write verifier has run. The two fixture-populated staging accounts described in Section 3 must first be explicitly confirmed by the project owner as disposable staging-only accounts and matched to the protected GitHub environment secrets. Do not infer account identity from the presence of fixtures.

No credentials should be pasted into ChatGPT or committed to the repository. Keep the staging environment isolated, keep Vercel deployment protection enabled, and do not use production accounts or real personal data.

**Next permitted operation:** after account confirmation and protected-secret setup, run the manual workflow on `main` with project ref `qdbcdgtdkalashttdagt`. Stop immediately if the workflow reports missing fixtures, identity mismatch, or cleanup failure. Do not mark Phase 21D complete until both read-only and authenticated write-policy steps pass.

## 11. Owner confirmation update — December 5, 2026

The project owner has confirmed that the two fixture-populated accounts in the staging inventory are disposable staging-only test accounts. This confirmation removes the owner-disposability question, but it does **not** independently identify the accounts or prove that the protected GitHub secrets map to them.

Before running the manual workflow:
1. In GitHub repository Settings → Environments, verify that the protected `aethr-staging` environment exists and has the required protection rules.
2. Verify that the required environment variables are set: approved staging project ref, staging Supabase URL, publishable key, staging app verification flag, staging app URL, and production app URL.
3. Verify that the required environment secrets are set: Vercel automation bypass secret and the two disposable test accounts' email/password pairs.
4. Verify privately that Account A and Account B secrets correspond only to the two owner-confirmed disposable staging accounts. Do not paste credentials into chat or commit them.
5. Independently confirm the staging Supabase project ref and deployed staging app URL; never substitute production values.

The GitHub integration used during this session can inspect repository files and workflow runs but does not expose a workflow-dispatch action or protected-environment secret inventory. Therefore, the manual workflow has **not** been started. Once the above checks are complete, run **Actions → Verify AETHR Staging (manual) → Run workflow** on `main`, enter the approved staging project ref `qdbcdgtdkalashttdagt`, and monitor all three stages: preflight, read-only two-account verification, and authenticated Data API write-policy verification.

Stop if preflight fails, account identity does not match, fixtures are missing, or cleanup fails. Phase 21D remains incomplete until the workflow finishes successfully.
