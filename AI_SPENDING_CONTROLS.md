# AI provider spending and abuse controls

**Status: operator runbook; not proof that provider-side controls are configured.**

This document separates controls implemented by AETHR from controls that must be configured and verified in the OpenAI Platform. Passing CI does not set an OpenAI project budget, create a billing alert, or impose a global dollar ceiling.

## 1. Controls currently enforced by application code

| Control | Current behavior |
| --- | --- |
| Meal analysis quota | 12 requests per authenticated user per UTC hour |
| Voice transcription quota | 4 requests per authenticated user per UTC hour |
| Nutrition Coach quota | 8 replies per authenticated user per UTC hour (Phase 34 migration applied to staging) |
| Workout Coach quota | 6 replies per authenticated user per UTC hour (Phase 35 migration applied to staging) |
| Run Coach quota | 6 replies per authenticated user per UTC hour (Phase 36 migration applied to staging) |
| Recovery Coach quota | 6 replies per authenticated user per UTC hour (Phase 37 migration applied to staging) |
| Progress Coach quota | 6 replies per authenticated user per UTC hour (requires Phase 38 migration) |
| Quota reservation | Atomic Supabase RPC reservation happens before the OpenAI request |
| Quota failure | HTTP 429 when exhausted; HTTP 503 when quota protection is unavailable |
| Meal model | Only `gpt-4o-mini`; unsupported `OPENAI_MODEL` values fail closed |
| Meal text | Maximum 1,000 characters |
| Meal image | Canonical JPEG, PNG or WebP data URL; maximum 3 MiB decoded |
| Meal model output | Maximum 650 output tokens |
| OpenAI request timeout | 25 seconds for meal analysis, transcription, Nutrition Coach, Workout Coach, Run Coach, Recovery Coach and Progress Coach |
| Audio upload | Maximum 8 MB; transcription uses `whisper-1` |
| Audio container signature | Leading bytes must match the declared WebM, MP4/M4A, MPEG or WAV MIME type before quota reservation |
| Nutrition lookup | Maximum five distinct Open Food Facts lookups per meal; at most two at a time |

A quota token is consumed before calling OpenAI. A provider failure or timeout still consumes that request token. The per-user counters are separate for meal analysis, transcription, Nutrition Coach, Workout Coach, Run Coach, Recovery Coach and Progress Coach. Each coach uses its own counter and does not consume the meal-analysis or transcription allowance.

## 2. Important limits and gaps

- **There is no global application-wide request ceiling or dollar-spend cap in AETHR.**
- The Nutrition Coach is single-turn and does not persist chat history. Diary sharing is off by default and is limited to a user-authorized seven-day, 40-row food-entry summary.
- Per-user quotas do not stop an attacker from creating or using multiple accounts.
- The application does not calculate a guaranteed maximum dollar cost per request. Input usage, image processing and audio duration can vary.
- OpenAI project budgets, usage notifications and project rate limits are provider-side settings. This repository cannot configure or verify them.
- Request/token rate limits constrain throughput; they are not equivalent to a hard dollar-spend ceiling.
- A budget notification must not be assumed to stop requests. In the provider console and current documentation, verify whether each configured threshold is a notification, a soft limit, or an enforced stop. If hard enforcement is not explicitly confirmed, treat it as an alert only.
- Open Food Facts lookups are separate from OpenAI billing. The per-meal lookup cap limits fan-out but is not a global third-party rate limit.

## 3. Required provider-side setup before public launch

Complete these steps in the OpenAI Platform using an administrator account. Do not paste API keys or secret values into issues, pull requests, chat, or source files.

1. Create separate OpenAI projects for staging and production. Use separate project API keys and do not share a key between environments.
2. Store each key only in its deployment's server-side `OPENAI_API_KEY` environment variable. Never use a `NEXT_PUBLIC_*` name or expose it to browser code.
3. Configure usage notifications/budget thresholds for each project. Record the configured amounts, notification recipients, reset period and a screenshot or other private evidence in the operator's release record.
4. Verify the current behavior of each budget threshold in the provider console and official documentation. If it is not a guaranteed hard stop, record it as monitoring only.
5. Configure the lowest practical project request/token rate limits for expected staging and production traffic. Record requests-per-minute and tokens-per-minute separately from any spend alert.
6. Restrict project membership and API-key access to the smallest necessary set of maintainers. Review access when a maintainer leaves.
7. Review usage by project and model on a recurring schedule. Investigate unexpected increases before raising limits.
8. Assign an owner who receives usage alerts and can disable AI access promptly.

Do not write guessed budget amounts or rate limits into this repository. The project owner must choose them based on the actual intended audience, expected traffic and available budget.

## 4. Emergency disable procedure

AETHR already fails closed when the server-side `OPENAI_API_KEY` is absent: the AI routes return HTTP 503 and manual meal entry remains available.

If unexpected usage or key exposure is suspected:

1. Disable or revoke the affected project key in the provider console.
2. Remove the corresponding server-side `OPENAI_API_KEY` from the affected deployment and redeploy/restart it so requests fail closed.
3. Review project usage and access logs in the provider console; do not copy sensitive prompts or uploaded media into incident notes.
4. If a key may have been exposed, create a replacement only after reviewing access and update the server-side environment securely.
5. Confirm the AI routes return 503 while the key is absent and that manual food logging still works.

Revoking a provider key is the provider-side emergency control. The application does not automatically disable itself when an external budget notification arrives.

## 5. Release evidence checklist

- [ ] Separate staging and production OpenAI projects and keys exist.
- [ ] Production key is stored only as a server-side deployment secret.
- [ ] Project usage notifications are configured and a responsible recipient is confirmed.
- [ ] Budget threshold behavior is verified; notification-only thresholds are not described as hard caps.
- [ ] Project RPM/TPM limits are configured and recorded separately from spend notifications.
- [ ] Emergency key-revocation and deployment-secret removal procedure has been rehearsed in staging.
- [ ] Owner has reviewed actual usage and approved the chosen limits.
- [ ] Per-user Supabase quota migration and live HTTP 429/503 behavior are verified in the intended staging project.
- [ ] Physical iPhone Safari tests confirm manual entry remains available when AI is unavailable.

**Public launch remains blocked until these provider-side controls and the other release gates are completed.**
