# Phase 38 — AETHR Progress Coach

## User experience

The authenticated `/coach/progress` page provides a single-turn educational habit-reflection assistant linked from the Progress dashboard. It can discuss patterns across food logging, completed workouts and movement, and suggest small realistic next steps. It supports English and Taglish. It does not store conversation history.

## Data and consent

- Progress-history sharing is off by default and requires explicit opt-in for each request.
- When enabled, the server reads only the authenticated user's last 28 days of meal dates, workout completion records and activity summaries.
- Raw rows are aggregated on the server into four weekly summaries before any AI provider call.
- The model receives only weekly counts for food-logging days, completed workouts, movement sessions, movement minutes, distance and movement type counts.
- Food names, calories, macros, workout names, exercise sets, notes, GPS routes, profile fields and account identifiers are not sent.
- Each source query is capped (500 meal-date rows, 100 workouts, 100 activities). The response warns when a cap is reached.
- If any query fails, the request returns an error rather than silently sending partial context.
- Chat history is not persisted.

## Provider and safety controls

- Authentication and same-origin validation precede body parsing.
- Questions are limited to 800 characters and 4 KiB JSON.
- Uses the existing approved model allowlist, structured output, 420 output tokens and 25-second provider timeout.
- A separate database-backed quota permits 6 replies per authenticated user per UTC hour.
- The quota is reserved before optional history queries and provider calls; failures are fail-closed.
- Coaching is educational and non-judgmental. It does not prescribe weight loss, calorie deficits, restrictive eating, weight targets, performance rankings or streak pressure.

## Database migration

Apply `supabase/phase38.sql` only after confirming the exact AETHR staging project and migration history. It extends the private quota kind constraint and preserves existing limits: parse 12/hour, transcription 4/hour, Nutrition Coach 8/hour, Workout Coach 6/hour, Run Coach 6/hour, Recovery Coach 6/hour, Progress Coach 6/hour. It does not add public tables or store chat content.

CI success is not proof that the live staging migration has been applied.

## Limitations

- Single-turn and ephemeral; no saved chat history or streaming.
- Summaries reflect only records logged in AETHR and may be incomplete.
- No health diagnosis, calorie target, weight goal or medical advice is provided.
- The model receives weekly aggregates, not raw personal records.
