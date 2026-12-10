# AETHR coding-agent operating rules

This repository contains a privacy-sensitive fitness application. Read this file before making changes.

## Project priorities
1. Protect account isolation, health/activity data, location data, authentication and recovery.
2. Preserve the existing product architecture and user experience.
3. Make the smallest coherent change that solves the requested task.
4. Prove changes with tests, type checking, production build and relevant smoke checks.
5. Keep staging and production distinct. Never assume a connected project is AETHR.

## Mandatory workflow
- Inspect the relevant code, tests, migrations, documentation and current branch before editing.
- State the intended scope and identify data/security risks.
- Add or update tests with every behavior change.
- Run the narrow test first, then the full test suite, TypeScript, build and relevant smoke/security checks.
- Review the final diff for secrets, personal data, unrelated changes, unsafe SQL and accidental generated files.
- Update PROGRESS.md and relevant operator documentation when a phase or release gate changes.
- Report exact commands and actual results. Distinguish local tests, CI, staging verification and production verification.
- Stop on any failed required check. Do not weaken a test or skip a gate merely to obtain a green run.

## Data and environment safety
- Never use real health, fitness, GPS or account data in tests. Use synthetic fixtures.
- Never log, commit, echo or request passwords, API keys, tokens, database URLs, recovery codes or private signing keys.
- Never expose privileged Supabase keys through NEXT_PUBLIC variables or browser code.
- Do not run destructive SQL, migrations, restore drills, account deletion or staging write tests without checking the approved project identity and explicit scope.
- Never run a restore against active staging or production. A restore drill requires a separate disposable target and cost approval if applicable.
- Do not claim a backup, restore, provider budget, alert, physical-device test or deployment succeeded without evidence.
- Treat AI quotas as application controls, not a global dollar-spend guarantee.

## Health and fitness product safety
- Keep coaching educational and supportive, not diagnostic or prescriptive medical care.
- Do not introduce restrictive calorie targets, weight-loss or muscle-gain prescriptions, or targets for minors.
- Make estimates transparent, optional and uncertainty-aware.
- Respect user consent for location, microphone, camera and connected health data.
- Do not infer sensitive health traits or expose personal records in agent output.

## Pull requests and merging
- Keep changes focused and phase-sized.
- Explain user-visible behavior, migrations, risk, tests and remaining manual steps.
- Do not merge until all required CI checks pass and the diff is reviewed.
- Never bypass branch protection, deployment protection, SSO or approval gates.
- After merge, verify the exact merge commit and post-merge CI before calling the task complete.
