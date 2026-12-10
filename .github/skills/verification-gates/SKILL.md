---
name: verification-gates
description: Apply AETHR's required test, CI, staging and production evidence gates without overstating verification.
---

# AETHR verification gates

## Evidence levels
1. Static/source review: confirms code structure, not runtime behavior.
2. Unit tests: confirm isolated logic.
3. CI integration: confirms behavior in the disposable CI environment.
4. Protected staging: confirms the exact approved non-production environment.
5. Production: confirms the deployed commit and live behavior.

Never substitute a lower evidence level for a higher one.

## Required checks
- Relevant targeted tests.
- Full npm test.
- npx tsc --noEmit.
- npm run build.
- Dependency audit gates.
- Relevant HTTP/mobile smoke tests.
- Database policy tests for data-access changes.
- Protected staging checks when external Supabase/Vercel behavior is affected.

## Stop conditions
- Any required check fails, is skipped or remains in progress.
- Project identity is uncertain.
- A secret or personal record appears in a diff or log.
- A migration cannot be safely rolled back or its effect is unclear.
- A restore target is not isolated and separately approved.
- Provider budget or deployment behavior is assumed rather than verified.

## Reporting
Report commit SHA, PR, exact workflow run, check conclusions and remaining manual evidence. Do not say "all passed" when only a subset passed.
