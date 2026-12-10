# AETHR Development Progress

Updated December 9, 2026. This file summarizes verified repository and staging state; it is **not** a live-production certification.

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

## Phase 21 — real Auth/Data API integration (complete)

### Protected staging preflight and environment

- PR #21 added the manual, protected staging preflight and was merged to `main`.
- The dedicated non-production targets are Supabase project `qdbcdgtdkalashttdagt` and Vercel project `aethr-staging` at `https://aethr-staging.vercel.app`.
- The workflow uses the GitHub environment `aethr-staging` and keeps Vercel SSO/deployment protection enabled. The bypass secret is sent only in the preflight request header and is not placed in URLs or logs.
- The staging database has the reviewed schema and phase migrations through Phase 20. All 13 public application tables have RLS enabled; anonymous table and sequence privileges were revoked.

### Phase 21D — live Auth/Data API verification (passed)

- GitHub Actions workflow **Verify AETHR Staging (manual)** run [#4](https://github.com/Zeddo18/aethr/actions/runs/47589253964) completed successfully on December 6, 2026.
- Verified commit: `cb0fd39696419bd32055ff0759ddb55e687ca8ec` (`main`).
- The workflow's preflight, two-account read-isolation check, authenticated write-policy check, and cleanup/restoration steps all completed successfully.
- Read isolation passed across all 13 application tables using the two disposable staging accounts.
- Authenticated write isolation passed using disposable synthetic rows.
- The verifier confirmed temporary rows were removed and the original profile and reminder settings were restored.
- No production resources were accessed. No production database, credentials, secret values, or deployment-protection settings were changed.

**Status:** Phase 21D is complete. Do not repeat the live write verifier unless a future code/schema change requires a new staging acceptance run; if rerun, use only the protected workflow and disposable staging accounts.

## Still required before public launch

- Complete physical iPhone Safari and Add to Home Screen QA, including accessibility and camera/microphone/location permission handling.
- Review global AI provider budgets, privacy notice, export/deletion behavior and backup/restore.
- Independently verify production configuration and complete the remaining release checklist.

**Passing GitHub CI and staging security checks do not certify production or replace physical-device acceptance.**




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

## Phase 24 — iPhone readiness audit

Reviewed `IPHONE_QA.md`, `RELEASE_CHECKLIST.md`, and the application source from main at `f8fc94b1f84e0a6a896d126cef74c75b129bd917`. This phase covers local fixes and verification. Physical iPhone acceptance is still pending; live staging acceptance was subsequently completed in Phase 21D.

### Fixed and regression-tested

- Added a mobile path from Today to Profile and a Sign out button on Profile.
- Reserved space for the iPhone safe-area insets and the fixed tab bar so content and keyboard focus can scroll clear of it.
- A GPS denial or failure stops the timer and unlocks manual entry. Previously entered manual values stay intact when no route points were recorded. A partial route remains available for review.
- Voice recording stops when leaving the screen. A late microphone grant is discarded, and a cancelled or failed recorder cannot send its audio for transcription.

### Source audit findings

| Area | Reviewed behavior and open work |
| --- | --- |
| Navigation and accessibility | Main tabs expose the current page, shared inputs have labels and shared styles include a focus indicator. Check narrow portrait layouts, landscape, enlarged text, contrast and VoiceOver on-device. |
| Authentication and profile | Sign-in, registration, confirmation callback, sign-out and profile saving are present. No password-reset flow was found. Verify those flows on staging and confirm that session expiry returns users to sign-in. |
| Food and camera | Phase 25 added in-place meal editing and confirmed-row/error handling for food deletion. Camera and barcode behavior still require physical Safari acceptance. |
| Gym | Phase 25 added explicit failure feedback for set removal, workout completion and template operations. Verify these flows on physical Safari. |
| Running | Manual entry is available without location access. Private routes require explicit save. Verify GPS prompts, interruption and capture quality on physical Safari. |
| Recovery | The journal has save/delete feedback and owner-filtered data access. Verify persistence and network-failure messages with a staging account. |
| Privacy and isolation | Export requires authentication, scopes all 13 app tables to the owner and fails closed on missing data. Deletion uses a same-origin guard, typed confirmation and password reauthentication. Live two-account read/write isolation passed in Phase 21D; Safari download handling and disposable-account deletion remain to verify. |

### Local verification

- `npm ci` completed with the locked dependencies.
- `npm test` passed all 106 tests in 21 files. The four new regressions check source wiring and styles.
- `tsc --noEmit --incremental false` and `npm run build` passed. The build used placeholder Supabase settings.
- `npm run verify:smoke` passed all 60 localhost checks, including install metadata, signed-out redirects and JSON API denials.
- PR #30 was subsequently merged. Its GitHub Actions run passed on the exact PR commit; the reported checks included 106 Vitest tests, TypeScript, production build, 60 HTTP smoke checks, simulated PostgreSQL policy tests and dependency audits.

No live database, RLS, deployment or account settings changed by the Phase 24 code work. Phase 21D was subsequently completed by protected staging workflow run #4; physical iPhone acceptance remains pending.

## Phase 25 — Food diary and gym reliability

- Added in-place editing for meals. The form starts with the saved food name, meal, quantity, calories and macros. Edits keep the original entry and diary day.
- Food deletion, set removal and workout completion now require a confirmed affected row before showing success. Pending forms block duplicate submissions and rejected saves keep the entered values available for retry.
- Workout history distinguishes unavailable set totals from zero sets. Successful workout changes refresh history and progress. Failed template links trigger cleanup of the newly created template, with explicit feedback if cleanup cannot be confirmed.
- Local Vitest passed 122 tests across 24 files. The new tests exercise successful and failed database responses with mocks, ownership filters, repeated completion and the form submission lock. TypeScript passed.
- The production build passed with placeholder Supabase settings. All 60 local HTTP smoke checks passed.

No live database or RLS changes were made by Phase 25. Phase 21D is complete; physical iPhone acceptance and the other release gates remain open.

## Phase 27 — Password recovery

- Added the login recovery link, reset request form, and new password form. Valid email requests receive a generic response. Expired or missing recovery sessions offer a fresh link.
- The recovery callback ignores user-supplied destinations and returns a fixed, same-origin redirect. The one-time code is held briefly in an HttpOnly cookie. The server exchanges it with the recovery-specific PKCE verifier and updates the password without persisting a browser login.
- Fixed the HTTP smoke failure caused by building an absolute recovery redirect from Next.js's internal localhost URL. The smoke check requires HTTP 307 and the exact relative `/update-password` destination.
- Local verification passed: locked dependency install, 145 Vitest tests, TypeScript, production build with placeholder configuration, and 64 localhost HTTP smoke checks.

The user later reported completing the six-step desktop reset flow with a disposable staging account: request the email, open its link in the same browser, set a new password and sign in. This is user-reported manual acceptance, not independently observed automation. The Supabase Auth URL configuration remains user-confirmed because the management integration cannot read it back. No production account or database was changed. See [the recovery setup instructions](README.md#password-recovery).

### Phase 27B — Canonical staging origin

- Removed the implicit Vercel hostname fallback. Preview and production require an explicit trusted origin. The localhost fallback is limited to local development.
- Added regressions for configured staging, missing Preview and Production configuration, mismatched or untrusted requests, and local development. Rejected configurations must make no Supabase reset call.
- Documented the staging Vercel environment and canonical alias, Supabase Site URL, and exact callback allowlist entry. Live configuration and email delivery remain manual staging checks.
- Local verification passed: `npm ci`, 152 Vitest tests, TypeScript, the production build with placeholders, all 64 localhost smoke checks, and `git diff --check`.

### Phase 27C — Recovery form accessibility follow-up

- Password validation responses now identify whether the password or confirmation field failed. The corresponding input exposes `aria-invalid` and references its error message through `aria-describedby`; visible labels and the password-length helper remain associated with their controls.
- Updated the existing recovery action tests to assert the field-specific validation state.
- Static source review used WCAG 2.2 AA as an external reference because the project checklist requires accessibility review. The recovery pages use the shared semantic auth layout, a page-level heading, native keyboard-operable inputs/links/buttons, explicit labels, 48px fields/buttons, and a 44px back link. The shared 2px focus ring has measured contrast of 9.06:1 against the input surface. Primary text pairs measured at least 6.48:1 against the dark surfaces.
- Broader shared-style findings remain outside this password-recovery patch: the shared field border has 1.23:1 contrast against its surface, and the shared 70%-opacity placeholder color measures 3.80:1 on that surface. Recovery inputs do not use placeholders. These shared design tokens need a separate UI-wide review.
- Physical iPhone Safari, VoiceOver, enlarged-text, keyboard, and real-device focus behavior remain unverified. This source review is not a WCAG conformance certification.
- The final Phase 27C commit was included in PR #33. The PR was squash-merged to `main` on December 7, 2026 as `3b467c17290ad50cdf72bd9a1d278c7a65033ae4`. Post-merge GitHub Actions run [#47839342514](https://github.com/Zeddo18/aethr/actions/runs/47839342514) passed; the matching Vercel `aethr-staging` main deployment reached READY and the canonical staging alias points to it.
- The six-step desktop password-recovery flow was user-reported as successful on a prior staging build. Physical iPhone Safari, VoiceOver, enlarged-text and real-device focus checks remain pending. This source review is not a WCAG conformance certification.
- No production app, production database, or production credentials were changed.

## Phase 28A — Public privacy notice and data transparency

- Added a public `/privacy` page and linked it from authentication pages and Settings → Account and privacy. The route is explicitly public while private app routes remain protected.
- The notice is based on the current source: account/profile fields; nutrition, workout, activity, optional GPS, wellness and reminder records; Supabase authentication/database; Vercel hosting; OpenAI meal-analysis text/photos and voice transcription; and Open Food Facts search/barcode requests, including food names passed from AI parsing to nutrition lookup.
- Disclosed that GPS is foreground-only and a route is stored only when the user saves the activity; photo/audio inputs are sent to the selected AI provider when those features are invoked; and provider retention is not controlled or guaranteed by AETHR.
- Disclosed that the 13-table JSON export excludes provider logs, infrastructure backups, authentication credentials and internal quota counters. The current staging deployment has no server-only Supabase administrator key, so account deletion fails closed with HTTP 503 and does not delete accounts.
- Recorded unresolved public-launch items instead of inventing answers: no published privacy contact, no minimum-age or guardian-consent flow, and no confirmed provider-log/backup retention schedule. The notice is not a legal-compliance certification.
- Added Vitest source-alignment tests and local HTTP smoke checks for public access, provider disclosure, GPS behavior and the deletion limitation.
- No new paid service, Supabase migration, live database change, account mutation, service-role key, or production change was introduced. Physical iPhone readability and legal/privacy review remain pending.
- PR #34 was squash-merged on December 7, 2026 as `b8543feb2e94c1e640f2c28d708d8d1afa54176f`. Post-merge GitHub Actions run [#47842501905](https://github.com/Zeddo18/aethr/actions/runs/47842501905) passed; the `aethr-staging` main deployment reached READY and the canonical alias points to it.

## Phase 28B — Shared dark-theme contrast remediation

- Raised the shared `line` token from `#262833` to `#626775`. The border pair now measures 3.46:1 against `paper` (`#0B0C11`) and 3.19:1 against `surface` (`#14161F`), meeting the 3:1 non-text contrast threshold used for this source review.
- Changed shared field placeholders from 70%-opacity muted text to the solid `muted` token. Placeholder contrast is 7.02:1 on `paper` and 6.48:1 on `surface`, above the 4.5:1 normal-text threshold.
- The existing accent focus ring measures 9.81:1 against `paper` and 9.06:1 against `surface`; it remains unchanged.
- Added a Vitest regression that reads the actual Tailwind tokens and shared CSS, computes WCAG relative luminance, and enforces the border, placeholder and focus-ring thresholds.
- These are source-level color-pair measurements, not a full WCAG conformance claim. Physical iPhone rendering, enlarged text, VoiceOver, keyboard and touch behavior remain to be checked on device.
- No database migration, live data change, new paid service, or production setting was introduced.

## Phase 29A — Backup and restore readiness

- Confirmed the connected Supabase organization is on the Free plan. Supabase's current documentation states automatic daily database backups are provided for Pro, Team and Enterprise plans; Free projects should use manual exports. PITR is a paid add-on and was not enabled.
- Added `BACKUP_RESTORE_RUNBOOK.md` describing the supported Supabase CLI logical-export process, encrypted handling for sensitive dumps, the distinction between database dumps and AETHR's 13-table JSON export, platform configuration that must be rebuilt separately, and isolated staging-only restore requirements.
- Added source-level regression tests to prevent the runbook from claiming that a backup or restore already exists, treating an application export as a database backup, or directing a restore over the current staging project.
- The Supabase CLI dump workflow requires Docker. The user previously reported WSL2/virtualization unavailable on their Windows computer; therefore no local dump was run. No backup inventory is exposed by the available project-management integration.
- No backup was created, no restore was attempted, no new project or paid add-on was created, no migration was applied, and no staging or production data/settings were changed.
- **Status:** runbook and tests prepared; actual backup and restore drill remain open. Do not claim a recovery point or recovery time until a real isolated restore has been completed.


## Phase 29B — encrypted backup integrity manifest (merged in PR #37; CI passed)

- Added a local manifest helper for already-encrypted `roles`, `schema` and `data` SQL dump files.
- Manifest contains only the approved staging project ref, UTC timestamp, Supabase CLI version, encrypted filenames, byte sizes and SHA-256 digests.
- Refuses plaintext SQL, empty/missing/duplicate dump categories, symlinks, in-repository backup directories, manifest overwrite and unapproved project refs.
- Added synthetic-fixture tests and documented create/verify commands.
- This tool does not connect to Supabase, create/encrypt a dump, or prove restore success. Actual backup/restore remains open due to the Docker/WSL2 limitation and lack of a separately approved restore target.

## Phase 30A — iPhone source-level acceptance guards (merged in PR #37; CI passed)

- Added regression checks for viewport-fit, safe-area spacing, mobile navigation labels/current-page state, tab and form control target heights, iOS form text sizing, visible focus and reduced-motion support.
- These are source-level checks only. Physical iPhone Safari, VoiceOver, enlarged text, permission handling and Add to Home Screen acceptance remain pending.

## Phase 30B — nutrition estimate input validation (merged in PR #37; CI passed)

- Kept the estimate optional, adult-only, and limited to the `maintain` goal.
- Added strict calendar-date validation, the eighteenth-birthday boundary, invalid clock and non-finite/non-positive measurement checks, and positive finite output checks.
- Added regression tests for malformed/future dates, invalid measurements, minors and invalid calculated outputs.
- No deficit or surplus targets are generated; no saved nutrition data or database schema changed.


## Phase 30C — mobile navigation and permission regressions (merged in PR #40)

- Added regression tests that keep the five mobile tabs labeled, expose the active page to assistive technology and preserve the minimum tab target height.
- Added checks that GPS-unavailable/insecure contexts preserve manual activity entry and only explicitly selected GPS activities save route points.
- Added checks that unsupported/denied microphone access preserves manual meal entry and stops acquired media tracks.
- PR #40 merged to `main` as `4dec15080ecdad0b16cc0b7f7d0fa2933e21298f`; its GitHub Actions run #127 passed. Physical iPhone Safari and VoiceOver acceptance remain pending.

## Phase 31 — profile and API privacy (merged in PR #41)

- Removed weight-loss and muscle-gain profile choices; only the neutral routine-maintenance focus is offered.
- Enforced the same allowed profile value in the server action and added regression tests against crafted unsupported submissions.
- Added tests for authenticated API `Cache-Control: private, no-store`, `Vary: Cookie`, signed-out JSON 401 responses and the private API smoke-check inventory.
- PR #41 merged as `9c333ab4ca811a782845dd89c8fd3cdcea8882a3`; pull-request CI and post-merge main CI passed.
- The optional nutrition estimate remains adult-only and informational. No deficit/surplus targets are generated.

## Phase 32A — AI meal request cost safeguards (merged in main)

- Restricts meal analysis to the approved `gpt-4o-mini` model.
- Validates canonical JPEG, PNG or WebP base64 and the actual decoded image size (maximum 3 MiB) before consuming the AI quota.
- Keeps the bounded output token setting and adds regression tests for model selection and image validation.
- Merged in main commit `781830e88ac9d24726977e1ab58299c5bf8d42c1`.

## Phase 32B — nutrition lookup fan-out (merged in PR #43)

- Caps secondary Open Food Facts lookups at five distinct food names per parsed meal.
- Deduplicates repeated names, limits concurrent lookups to two, preserves original ingredient order and treats individual provider failures as empty suggestions.
- This is a per-meal fan-out cap, not a global provider rate limit or OpenAI spending budget.
- PR #43 merged as `830193f7d050694b1ea6fdb359069c970dd959b6`; its CI run #135 passed.

## Phase 32C — transcription upload signature validation (merged in PR #44)

- Checks that uploaded audio's leading bytes match its declared WebM, MP4/M4A, MPEG or WAV MIME type.
- Rejects mismatches before consuming a paid transcription allowance.
- Adds tests for supported signatures, spoofed MIME types, unsupported formats, truncated headers and route ordering.
- This is a lightweight container signature check, not full media decoding or malware scanning.
- PR #44 merged to `main` as `3b8e3d705d82b0938b40208f3a1fbe82d81951b3`; post-merge GitHub Actions run #48142263091 passed.
- No database, production settings, credentials or live user data changed.

## Phase 32D — provider spending and abuse-control runbook (documentation/tests)

- Added `AI_SPENDING_CONTROLS.md` separating implemented per-user quotas from provider-side project budgets, usage notifications and RPM/TPM limits.
- Records current meal image/model limits, audio size/signature checks, request quotas, timeouts and bounded nutrition lookup behavior.
- Explicitly states that AETHR has no global application-wide request ceiling or dollar-spend cap.
- Documents separate staging/production keys, alert-threshold verification, emergency key revocation and remaining release evidence.
- Updated the release checklist and added regression tests to prevent documentation from overstating implemented controls.
- No provider account, billing setting, API key, database, deployment or production environment was changed.


## Phase 33A — strict backup manifest verification and CLI integration tests (PR pending)

- Tightened the local manifest verifier to require the exact metadata key set, canonical UTC timestamps, a validated CLI-version shape and exact per-file metadata fields.
- Rejects malformed SHA-256 values, unsafe file sizes, duplicate manifest file entries and unexpected encrypted SQL dump filenames.
- Added integration tests that execute the actual `create` and `verify` CLI commands, check successful exit/output, and confirm tampering returns a nonzero exit code.
- Added regression tests for extra metadata fields, malformed file records and non-canonical timestamps.
- Updated the Phase 29B operator documentation to describe the stricter checks and the command-line verification coverage.
- Synthetic encrypted fixtures only. No real database dump, Supabase connection, encryption operation, restore, staging mutation, production change or paid service was used.


## Development agent system — initial implementation (PR pending)

- Added repository-wide AGENTS.md safety, privacy, environment and merge rules.
- Added six specialist profiles: orchestrator, engineer, security, QA, Supabase and AI integration.
- Added four reusable skills: repository context, Supabase safe-change, verification gates and in-app fitness-agent safety.
- Added regression tests that check agent/skill presence and essential safety boundaries.
- Documented the distinction between repository coding-agent instructions and future in-app fitness agents. These profiles do not deploy background services or incur model/API usage by themselves.
- No runtime app behavior, database schema, provider credentials, billing settings or user data changed.


## Phase 34 — in-app Nutrition Coach (merged PR #51; staging quota migration applied)

- Added an authenticated single-turn Nutrition Coach at `/coach/nutrition`, linked from the existing AI Assistant.
- Supports educational English/Taglish nutrition questions and balanced meal ideas.
- Food diary context is off by default. Only an explicit per-request opt-in sends the authenticated user's last seven days of food entries (date, meal, food, amount and macros), capped at 40 rows.
- The context formatter strips IDs, notes and other fields; chat history is not persisted.
- Added a separate fail-closed database-backed quota of 8 coach replies per authenticated user per UTC hour. Existing parse and transcription limits remain unchanged.
- Added Phase 34 SQL, CI disposable-PostgreSQL coverage, input/context tests and staging instructions.
- PR #51 merged to main as `3016e69a927b4cc6526481d1ca2118c5448529b7`. Applied migration `phase34_nutrition_coach_quota` to the confirmed active non-production staging project `qdbcdgtdkalashttdagt`; verified the migration is recorded and the quota RPC grants execution only to `authenticated` (not `anon` or `PUBLIC`).


## Phase 35 — in-app Workout Coach (merged PR #52; staging quota migration applied)

- Added an authenticated single-turn Workout Coach at `/coach/workout`, linked from the Gym tracker.
- Supports educational strength-training, exercise and recovery questions in English or Taglish.
- Workout history is off by default. Per request, users may opt in to share only the last 14 days: up to 12 session titles/dates/completion states and up to 80 logged sets.
- History queries are filtered by the authenticated user's `user_id`. Session IDs are replaced by ordinal references; notes, GPS, profile and account data are not sent.
- Added a separate fail-closed quota of 6 replies per authenticated user per UTC hour; existing AI quotas remain unchanged.
- Added Phase 35 SQL, CI two-user quota coverage, context minimization tests, smoke checks and a privacy-notice update.
- PR #52 merged to main as `ad378f968cd9f46b49d8dceaf5d9c1b64e115f2d`. Applied migration `phase35_workout_coach_quota` to the confirmed active non-production staging project `qdbcdgtdkalashttdagt`; verified migration history and confirmed only the `authenticated` role can execute the quota RPC. No provider key or billing setting changed, and no user data was accessed.


## Phase 36 — in-app Run Coach (merged PR #53; staging quota migration applied)

- Added an authenticated single-turn Run Coach at `/coach/run`, linked from the Run & Walk tracker.
- Supports educational running, walking, pacing, warm-up and recovery questions in English or Taglish.
- Activity history is off by default. Per request, users may opt in to share up to 20 activity summaries from the last 14 days.
- Only activity type, source, date, duration, distance and derived pace are sent; GPS coordinates, route points, notes, profile and account data are excluded.
- Added a separate fail-closed quota of 6 replies per authenticated user per UTC hour.
- Added Phase 36 SQL, CI two-user quota coverage, context minimization tests, smoke checks and a privacy-notice update.
- PR #53 merged to main as `26bd2bfa49f2741de9bb9b0486d5b1d2e1a6f824`. Applied migration `phase36_run_coach_quota` to the confirmed active non-production staging project `qdbcdgtdkalashttdagt`; verified migration history and confirmed only the `authenticated` role can execute the quota RPC. No provider key or billing setting changed, and no user data was accessed.


## Phase 37 — in-app Recovery Coach (merged PR #55; staging quota migration applied)

- Added an authenticated single-turn Recovery Coach at `/coach/recovery`, linked from the Recovery journal.
- Supports educational rest routines, sleep consistency, relaxation and activity/recovery balance in English or Taglish.
- Recovery history is off by default. Per request, users may opt in to share up to 14 recent wellness summaries.
- Only date, derived sleep duration, energy, rest feeling and activity feeling are sent. Notes and exact sleep timestamps are excluded.
- Added a separate fail-closed quota of 6 replies per authenticated user per UTC hour.
- Added Phase 37 SQL, CI two-user quota coverage, context minimization tests, smoke checks and a privacy-notice update.
- PR #55 merged to main as `7cf6079ff1347f3bd693e00420400d440fe83df4`. Applied migration `phase37_recovery_coach_quota` to the confirmed active non-production staging project `qdbcdgtdkalashttdagt`; verified migration history and confirmed only the `authenticated` role can execute the quota RPC. No provider key or billing setting changed, and no user data was accessed.


## Phase 37 — in-app Recovery Coach (merged PR #55; staging quota migration applied)

- Added an authenticated single-turn Recovery Coach at `/coach/recovery`, linked from the Recovery journal.
- Supports educational rest routines, sleep consistency, relaxation and activity/recovery balance in English or Taglish.
- Recovery history is off by default. Per request, users may opt in to share up to 14 recent wellness summaries.
- Only date, derived sleep duration, energy, rest feeling and activity feeling are sent. Notes and exact sleep timestamps are excluded.
- Added a separate fail-closed quota of 6 replies per authenticated user per UTC hour.
- Added Phase 37 SQL, CI two-user quota coverage, context minimization tests, smoke checks and a privacy-notice update.
- PR #55 merged to main as `7cf6079ff1347f3bd693e00420400d440fe83df4`. Applied migration `phase37_recovery_coach_quota` to the confirmed active non-production staging project `qdbcdgtdkalashttdagt`; verified migration history and confirmed only the `authenticated` role can execute the quota RPC. No provider key or billing setting changed, and no user data was accessed.


## Phase 38 — in-app Progress Coach (merged PR #57; staging quota migration applied)

- Added an authenticated single-turn Progress Coach at `/coach/progress`, linked from the Progress dashboard.
- Supports balanced habit reflection across food logging, completed workouts and movement.
- Progress sharing is off by default. Per request, users may opt in to share four-week aggregate summaries.
- Raw meal, workout and activity rows are aggregated on the server; the model receives only weekly counts and totals. No food names, calories, exercise names, sets, GPS, notes, profile or account data are sent.
- Added a separate fail-closed quota of 6 replies per authenticated user per UTC hour.
- Added Phase 38 SQL, CI two-user quota coverage, aggregate minimization tests, smoke checks and a privacy-notice update.
- PR #57 merged to main as `4bfc128638d5468378c60490bf3a427b8d82b861`. Applied migration `phase38_progress_coach_quota` to the confirmed active non-production staging project `qdbcdgtdkalashttdagt`; verified migration history and confirmed only the `authenticated` role can execute the quota RPC. No provider key or billing setting changed, and no user data was accessed.


## Phase 38 — in-app Progress Coach (PR pending)

- Added an authenticated single-turn Progress Coach at `/coach/progress`, linked from the Progress dashboard.
- Supports balanced habit reflection across food logging, completed workouts and movement.
- Progress sharing is off by default. Per request, users may opt in to share four-week aggregate summaries.
- Raw meal, workout and activity rows are aggregated on the server; the model receives only weekly counts and totals. No food names, calories, exercise names, sets, GPS, notes, profile or account data are sent.
- Added a separate fail-closed quota of 6 replies per authenticated user per UTC hour.
- Added Phase 38 SQL, CI two-user quota coverage, aggregate minimization tests, smoke checks and a privacy-notice update.
- No live Phase 38 staging migration applied, no provider key or billing setting changed, and no user data accessed.
