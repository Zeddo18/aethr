# Phase 36 — AETHR Run Coach

## User experience

The authenticated `/coach/run` page provides a single-turn educational running and walking assistant linked from the Run & Walk tracker. It can explain easy running, walking, pacing, warm-ups, cool-downs, recovery and gradual consistency. It supports English and Taglish. It does not store conversation history.

## Data and consent

- Activity-history sharing is off by default and requires explicit opt-in for each request.
- When enabled, the server reads only the authenticated user's activity records from the last 14 days, capped at 20.
- Only activity type, source, date, duration, distance and derived pace are sent.
- GPS route points, coordinates, notes, account identifiers, profile fields and other tables are not queried or sent.
- If the history query fails, the request returns an error rather than silently sending incomplete context.
- Chat history is not persisted.

## Provider and safety controls

- Authentication and same-origin validation precede body parsing.
- Questions are limited to 800 characters and 4 KiB JSON.
- Uses the existing approved model allowlist, structured output, 420 output tokens and 25-second provider timeout.
- A separate database-backed quota permits 6 replies per authenticated user per UTC hour.
- The quota is reserved before optional history queries and provider calls; failures are fail-closed.
- Guidance is educational only. It does not diagnose injuries, prescribe treatment, recommend extreme mileage or encourage training through pain.

## Database migration

Apply `supabase/phase36.sql` only after confirming the exact AETHR staging project and migration history. It extends the private quota kind constraint and preserves existing limits: parse 12/hour, transcription 4/hour, Nutrition Coach 8/hour, Workout Coach 6/hour, Run Coach 6/hour. It does not add public tables or store chat content.

CI success is not proof that the live staging migration has been applied.

## Limitations

- Single-turn and ephemeral; no saved chat history or streaming.
- History reflects only activity records logged in AETHR, not a complete training record.
- GPS traces and notes are never shared with the Run Coach.
- AI guidance is not medical advice or individualized clinical programming.
