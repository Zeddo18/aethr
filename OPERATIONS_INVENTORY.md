# AETHR operational configuration inventory

**Purpose:** a secret-free register of external configuration that must be known before production release or disaster recovery.

This file is a template. Blank fields mean **not yet verified**; they must not be interpreted as configured. Never enter passwords, API keys, tokens, database URLs, bypass secrets, private signing keys, recovery codes or personal data here. Record only resource names, non-secret identifiers, configuration status, verification date and an evidence reference stored in an approved private location.

## Environment identity

| Item | Staging | Production |
|---|---|---|
| Supabase project name | aethr-staging | [operator to verify] |
| Supabase project ref | qdbcdgtdkalashttdagt | [operator to verify] |
| Supabase region | ap-southeast-1 | [operator to verify] |
| Vercel project name | aethr-staging | [operator to verify] |
| Canonical app URL | https://aethr-staging.vercel.app | [operator to verify] |
| Git branch / deployment source | main | [operator to verify] |
| Deployment protection | SSO enabled; verify before each staging workflow | [operator to verify] |
| Last verified date / evidence | [operator to fill] | [operator to fill] |

## Server-side environment variables

Record presence and verification only, never values.

| Variable | Staging | Production | Verification evidence |
|---|---|---|---|
| NEXT_PUBLIC_SUPABASE_URL | [verify] | [verify] | [private evidence reference] |
| NEXT_PUBLIC_SUPABASE_ANON_KEY / publishable key | [verify] | [verify] | [private evidence reference] |
| AETHR_AUTH_ORIGIN | [verify exact HTTPS origin] | [verify exact HTTPS origin] | [private evidence reference] |
| OPENAI_API_KEY | [presence only] | [presence only] | [private evidence reference] |
| OPENAI_MODEL | [verify approved model] | [verify approved model] | [private evidence reference] |
| SUPABASE_SERVICE_ROLE_KEY / secret key | [normally not required by app runtime; investigate if present] | [normally not required by app runtime; investigate if present] | [private evidence reference] |

Do not copy any environment-variable values into this inventory. Verify that secret keys are server-only and that no privileged key uses a NEXT_PUBLIC_ prefix.

## Supabase controls

| Control | Staging | Production | Evidence |
|---|---|---|---|
| Reviewed schema and migrations applied | [verify migration list] | [verify migration list] | [private evidence reference] |
| All exposed application tables have RLS | [verify] | [verify] | [private evidence reference] |
| Anonymous grants revoked as intended | [verify] | [verify] | [private evidence reference] |
| AI quota migration (Phase 15) applied | [verify] | [verify] | [private evidence reference] |
| Two-account read/write isolation | [verify with disposable staging accounts] | [not yet approved / verify] | [private evidence reference] |
| Auth Site URL and redirect allowlist | [verify exact staging origin] | [verify exact production origin] | [private evidence reference] |
| Account deletion function/key prerequisites | [verify; no secret values] | [verify; no secret values] | [private evidence reference] |

Never run write-isolation or deletion acceptance tests against production accounts. Use only disposable accounts and the protected staging workflow.

## AI provider controls

| Control | Staging | Production | Evidence |
|---|---|---|---|
| Separate OpenAI project | [verify project name] | [verify project name] | [private evidence reference] |
| Separate API key | [presence only] | [presence only] | [private evidence reference] |
| Model allowlist | [verify gpt-4o-mini / whisper-1] | [verify] | [private evidence reference] |
| Project usage notifications | [threshold, period, recipients] | [threshold, period, recipients] | [private evidence reference] |
| Request/token rate limits | [RPM and TPM] | [RPM and TPM] | [private evidence reference] |
| Hard spend stop vs notification | [verify provider semantics] | [verify provider semantics] | [private evidence reference] |
| Emergency key revocation owner | [role, not personal secret] | [role, not personal secret] | [private evidence reference] |

Do not claim that a budget alert is a hard stop unless provider behavior explicitly confirms enforcement. Per-user AETHR quotas do not guarantee a global dollar ceiling.

## Backup and recovery

| Item | Current state / operator decision | Evidence |
|---|---|---|
| Backup method | Manual Supabase CLI logical export; see BACKUP_RESTORE_RUNBOOK.md | [private evidence reference] |
| Backup destination | [operator to choose] | [private evidence reference] |
| Encryption method and key custody | [operator to choose; private key/passphrase stored separately] | [private evidence reference] |
| Retention and cadence | [operator to choose] | [private evidence reference] |
| Last successful encrypted backup | [not yet verified] | [private evidence reference] |
| Last signature verification | [not yet verified] | [private evidence reference] |
| Isolated restore target | [requires explicit approval and cost review] | [private evidence reference] |
| Last successful restore drill | [not yet verified] | [private evidence reference] |
| Recovery point objective (RPO) | [owner decision] | [approval reference] |
| Recovery time objective (RTO) | [owner decision] | [approval reference] |

## Release and incident ownership

| Item | Owner / status | Evidence |
|---|---|---|
| Physical iPhone Safari and VoiceOver acceptance | [not yet recorded] | [private evidence reference] |
| Privacy notice and data-retention review | [operator to assign] | [private evidence reference] |
| Production configuration review | [not yet recorded] | [private evidence reference] |
| AI usage alert recipient | [operator to assign] | [private evidence reference] |
| Key-revocation responder | [operator to assign] | [private evidence reference] |
| Backup/restore operator | [operator to assign] | [private evidence reference] |
| Last full release review | [date / commit / evidence] | [private evidence reference] |

## Update procedure

1. Update this inventory only after reading the relevant provider console or running the approved read-only verification.
2. Record a date, the environment, the verifier identity/role and a private evidence reference.
3. Record unknown, unconfigured or blocked explicitly; do not infer a pass from CI.
4. Store sensitive evidence in the approved private location, not this repository.
5. Review after each migration, provider-key rotation, domain change, deployment-project change or release.
