# Phase 37 — AETHR Recovery Coach

## User experience

The authenticated `/coach/recovery` page provides a single-turn educational recovery assistant linked from the Recovery journal. It can discuss gentle rest routines, sleep consistency, relaxation and balancing activity with recovery. It supports English and Taglish. It does not store conversation history.

## Data and consent

- Recovery-history sharing is off by default and requires explicit opt-in for each request.
- When enabled, the server reads only the authenticated user's wellness journal entries from the last 14 days, capped at 14.
- Only date, derived sleep duration in minutes, energy, rest feeling and activity feeling are sent.
- Exact sleep timestamps, journal notes, account identifiers, profile fields and other records are not sent.
- If the journal query fails, the request returns an error rather than silently sending incomplete context.
- Chat history is not persisted.

## Provider and safety controls

- Authentication and same-origin validation precede body parsing.
- Questions are limited to 800 characters and 4 KiB JSON.
- Uses the existing approved model allowlist, structured output, 420 output tokens and 25-second provider timeout.
- A separate database-backed quota permits 6 replies per authenticated user per UTC hour.
- The quota is reserved before optional history queries and provider calls; failures are fail-closed.
- Guidance is educational only. It does not diagnose sleep disorders, mental-health conditions or medical problems, and does not prescribe treatment, supplements or medication.

## Database migration

Apply `supabase/phase37.sql` only after confirming the exact AETHR staging project and migration history. It extends the private quota kind constraint and preserves existing limits: parse 12/hour, transcription 4/hour, Nutrition Coach 8/hour, Workout Coach 6/hour, Run Coach 6/hour, Recovery Coach 6/hour. It does not add public tables or store chat content.

CI success is not proof that the live staging migration has been applied.

## Limitations

- Single-turn and ephemeral; no saved chat history or streaming.
- Journal entries are optional self-reports and may be incomplete.
- No clinical diagnosis, treatment, sleep scoring or rigid targets are provided.
- The coach does not read journal notes, exact sleep timestamps, profile or other health data.
