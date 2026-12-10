# Phase 34 — AETHR Nutrition Coach

## User experience

The authenticated `/coach/nutrition` page provides a single-turn educational nutrition assistant. It is linked from the existing AI Assistant page. It does not store chat history or add a conversation table.

## Data and consent

- Diary context is off by default.
- The user must actively tick the opt-in checkbox for each request.
- When enabled, the server reads only that authenticated user's last seven calendar days of `meal_entries`, selecting date, meal, food name, amount and logged macros.
- The query is filtered by `user.id`, ordered by date and capped at 40 rows.
- The context formatter strips IDs, notes, account metadata and unrecognized fields before serialization.
- The question and optional diary summary are sent to the server-side OpenAI API. The response is returned to the browser but not stored.
- If diary retrieval fails, the endpoint returns an error rather than silently sending an incomplete context.

## Safety and provider controls

- Authentication and same-origin validation precede body parsing.
- Input is bounded to 800 characters and 4 KiB JSON.
- Model selection uses the existing allowlist; output is schema-constrained and capped at 420 tokens.
- A separate database-backed quota permits 8 Nutrition Coach replies per authenticated user per UTC hour.
- The quota is reserved before the provider call and fails closed if the migration is missing or the RPC fails.
- Provider calls time out after 25 seconds.
- Coaching is educational only. It does not diagnose, prescribe weight loss/muscle gain, recommend restrictive diets or create calorie targets for minors.

## Database migration

Apply `supabase/phase34.sql` only after verifying the exact dedicated AETHR staging project and checking its migration history. It extends the existing private quota kind constraint with `coach` and replaces the quota RPC to preserve existing limits (12 parse, 4 transcribe) and add 8 coach replies per UTC hour. It does not create a public table or store chat content.

Do not replay Phase 15 blindly. The CI disposable PostgreSQL workflow applies Phase 15 and Phase 34 in order and tests the coach quota with two simulated users. The actual staging migration remains a separate operator action.

## Limitations

- The chat is single-turn and ephemeral; it has no saved history, memory or streaming.
- The diary context contains only logged entries; missing records do not prove a meal was skipped.
- Nutrition values may be incomplete or inaccurate. The coach must communicate uncertainty.
- No clinical validation is claimed.
