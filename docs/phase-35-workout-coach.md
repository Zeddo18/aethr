# Phase 35 — AETHR Workout Coach

## User experience

The authenticated `/coach/workout` page provides a single-turn educational workout assistant linked from the Gym page. It can explain strength-training concepts, exercise options, general technique and recovery. It supports English and Taglish. It does not store conversation history.

## Data and consent

- Workout-history sharing is off by default.
- The user must opt in for each request.
- When enabled, the server reads only the authenticated user's recent workout sessions from the last 14 days, capped at 12 sessions.
- It then reads up to 80 sets belonging to those sessions and filtered by the same authenticated user.
- Only workout title, date, completion state, exercise name, set number, repetitions and logged weight are sent. Session IDs are converted to ordinal references; notes, account IDs, GPS routes, profile fields and other records are not included.
- If either history query fails, the request returns an error rather than silently sending incomplete context.
- Chat history is not persisted.

## Provider and safety controls

- Authentication and same-origin checks precede body parsing.
- Questions are limited to 800 characters and 4 KiB JSON.
- Uses the existing approved model allowlist, structured output, 420 output tokens and 25-second provider timeout.
- A separate database-backed quota permits 6 replies per authenticated user per UTC hour.
- The quota is reserved before optional history queries and provider calls; failures are fail-closed.
- Coaching is educational only. It does not diagnose injuries, prescribe treatment, encourage training through pain, or recommend unsafe progression or overtraining.

## Database migration

Apply `supabase/phase35.sql` only after confirming the exact AETHR staging project and migration history. It extends the private quota kind constraint and preserves existing limits: parse 12/hour, transcription 4/hour, Nutrition Coach 8/hour, Workout Coach 6/hour. It does not add public tables or store chat content.

The CI disposable PostgreSQL workflow applies Phase 15, 34 and 35 in order and tests per-user isolation. CI success is not proof that the live staging migration has been applied.

## Limitations

- Single-turn and ephemeral; no saved chat history or streaming.
- Workout history contains only records the user logged in AETHR, not a complete training record.
- AI guidance is not medical advice or individualized clinical programming.
- No external health data, GPS traces, or injury/medical profile is read.
