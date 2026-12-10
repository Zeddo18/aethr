---
name: repo-context
description: Understand AETHR architecture, project conventions, scripts, documentation and release workflow before changing code.
---

# AETHR repository context

Read AGENTS.md and inspect the current branch before editing.

## Repository orientation
- Next.js App Router application with TypeScript.
- Vitest tests live under tests/.
- Supabase schema and phased SQL changes live under supabase/.
- Shared application logic lives under lib/; reusable UI lives under components/.
- Operational instructions live in the root runbooks and docs/.
- GitHub Actions verification lives in .github/workflows/.

## Standard commands
- npm ci
- npm test
- npx tsc --noEmit
- npm run build
- npm run verify:smoke
- npm run verify:staging:preflight

Use the narrowest relevant command first. Do not claim a command ran unless its output is available. Some scripts require configured environment variables or an authorized staging context.

## Change procedure
1. Inspect the implementation, tests and docs.
2. Define acceptance criteria and data/security risks.
3. Make a focused change.
4. Add regression tests.
5. Run relevant checks and review the complete diff.
6. Update PROGRESS.md and release gates when warranted.
7. Open a focused PR and wait for required checks.
