# AETHR backup and restore runbook

**Scope:** database recovery planning for the dedicated AETHR staging project. This is an operational guide, not evidence that a backup exists or has been restored.

## Current plan and verified limitations

The connected Supabase organization is on the **Free** plan. Supabase's current platform documentation says automatic daily database backups are provided for Pro, Team and Enterprise projects; Free projects should create regular manual exports. Point-in-Time Recovery (PITR) is a paid add-on and is not included in the Free plan.

- Do not enable PITR, upgrade the organization, create another hosted project, or add a paid backup service as part of this phase.
- No backup schedule, encrypted backup copy, restore test, or verified recovery point has been established for AETHR staging.
- The available Supabase management tools do not expose a read-only backup inventory for this project. Do not assume that a dashboard backup exists.
- The app's JSON export is a user-owned application-data export, not a database backup. It omits authentication internals, provider logs, infrastructure backups and internal AI quota counters.
- Database backups do not include Supabase Storage objects. AETHR's current app code does not intentionally persist AI photos or voice recordings as account files, but any future Storage buckets/objects need a separate backup plan.
- Auth settings, API keys, Vercel environment variables, DNS, deployment protection and external provider configuration are not fully reconstructed by a database dump. Keep a separate non-secret configuration inventory; rotate credentials rather than restoring secrets from a dump.

Official references:
- [Supabase Database Backups](https://supabase.com/docs/guides/platform/backups)
- [Supabase Backup and Restore using the CLI](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore)
- [Supabase Restore Dashboard Backup](https://supabase.com/docs/guides/platform/migrating-within-supabase/dashboard-restore)

## Manual logical export

The supported Supabase CLI workflow uses Docker to run the platform-compatible dump process. It avoids copying raw internal Supabase schemas with an unfiltered `pg_dump`.

1. Confirm the project identity in the Supabase dashboard before obtaining a database connection string. The current approved target is the dedicated non-production project `aethr-staging` (`qdbcdgtdkalashttdagt`). Never point these steps at an unverified or production project.
2. Install a current Supabase CLI and Docker Desktop on a trusted computer. Keep the database connection string in a protected environment variable or a temporary private credential store; do not put it in a command that will be saved to shell history.
3. Create a new private backup directory outside the repository. Ensure it is excluded from cloud-sync folders unless the destination is approved and encrypted.
4. Export the role definitions, schema and data as separate files using the current official CLI syntax:

   ```sh
   supabase db dump --db-url "$SUPABASE_DB_URL" -f roles.sql --role-only
   supabase db dump --db-url "$SUPABASE_DB_URL" -f schema.sql
   supabase db dump --db-url "$SUPABASE_DB_URL" -f data.sql --use-copy --data-only -x "storage.buckets_vectors" -x "storage.vector_indexes"
   ```

5. Confirm each command exits successfully and each output file is non-empty. Record the UTC time, project ref, CLI version and file sizes in a separate non-sensitive manifest. Do not put connection strings, passwords, tokens or personal records in the manifest.
6. Encrypt the files before moving or uploading them. Use a strong, unique passphrase stored separately from the encrypted files. Verify the encrypted copies can be decrypted before deleting any temporary plaintext. Treat plaintext dumps as sensitive: they may contain account identifiers, nutrition/wellness entries and precise GPS coordinates.
7. Keep at least one encrypted copy outside the machine that created it. The storage destination and retention period must be chosen by the project owner; neither is configured by this phase. Do not commit dumps or encryption keys to Git.

The Supabase CLI dump process excludes certain platform-managed internal schemas and reserved roles. Review the current CLI documentation for exact behavior before relying on a dump to migrate authentication or platform configuration. Do not claim this export reconstructs every Supabase service.

## Restore drill — staging only

A restore is destructive to the target project and can make it unavailable during the operation. **Do not restore over the existing staging project or any production project as a test.**

Before any restore drill:

- Obtain explicit approval for a separate isolated restore target. If creating a hosted project would incur a charge, stop and get cost approval first.
- Confirm the target is empty/disposable and is not used by the app or by staging test accounts.
- Restore roles, schema and data in the documented order using the current Supabase restore guide. Use a transaction and stop on the first SQL error where supported.
- Recreate platform configuration separately: Auth Site URL/redirects, API keys, Vercel environment variables, deployment protection, extensions, and any provider settings. Never copy a service-role key into a client environment.
- Do not expose a restored database publicly. Keep RLS and grants in place and validate them before connecting an app.
- Compare the restored schema/migration history and row counts for all 13 AETHR tables. Confirm private schemas, triggers, functions, constraints and RLS policies are present. Use synthetic staging records only.
- Run the two-account read/write isolation verifier only against the approved disposable restore target after adapting its explicit project-identity guard. Do not weaken or bypass the existing verifier's approved-target checks.
- Verify that application login, password recovery, export and AI fail-closed behavior work with the restored configuration. Confirm external provider configuration independently.
- Record failures and recovery duration. A successful dump is not a successful restore; no recovery point objective or recovery time objective is declared until a restore drill is completed.

## Current blocker and next action

The user has previously reported that WSL2/virtualization is unavailable on their Windows machine. The documented Supabase CLI dump workflow requires Docker, so a local backup run cannot currently be marked complete from that machine. No alternative hosted backup workflow is configured, and this phase does not create one or add a paid service.

**Status:** documentation and source-level guardrails only. No database backup was created, no restore was attempted, no Supabase migration was applied, and no staging or production data/settings were changed.
