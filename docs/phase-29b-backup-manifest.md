# Phase 29B — encrypted backup integrity manifest

This helper is a local integrity check for an already-created and encrypted AETHR staging database export. It does **not** create a database dump, encrypt files, connect to Supabase, restore data, or prove that a backup can be restored.

## Required inputs

The backup directory must be outside the Git repository and contain exactly one encrypted file for each logical dump:

- `roles.sql.age`, `roles.sql.gpg`, or `roles.sql.enc`
- `schema.sql.age`, `schema.sql.gpg`, or `schema.sql.enc`
- `data.sql.age`, `data.sql.gpg`, or `data.sql.enc`

The helper refuses plaintext SQL files, empty files, duplicate dump categories, symlinks, missing dump categories, and any project ref other than the approved non-production staging ref `qdbcdgtdkalashttdagt`.

## Create and verify

After following the manual export and encryption steps in [BACKUP_RESTORE_RUNBOOK.md](../BACKUP_RESTORE_RUNBOOK.md), run:

```sh
npm run backup:manifest -- create /absolute/path/to/encrypted-backup qdbcdgtdkalashttdagt 2.60.0
npm run backup:manifest -- verify /absolute/path/to/encrypted-backup
```

The manifest records only the approved project ref, UTC creation time, CLI version, encrypted filenames, byte sizes and SHA-256 digests. It does not contain credentials or database rows. Creation will not overwrite an existing manifest. Verification detects missing, changed or truncated files. It opens files without following symbolic links where the platform supports `O_NOFOLLOW`, compares file identity before and after opening, and checks size and timestamps around the read to reject concurrent replacement or mutation. It also requires canonical UTC timestamps, a strict CLI-version shape, exact metadata keys, exactly shaped file records and valid lowercase SHA-256 values. Unexpected encrypted SQL dump filenames are rejected.

Keep the directory private and encrypted at rest. A checksum confirms file integrity, not confidentiality, authenticity of the source database, SQL correctness, or restore success. Store the encryption passphrase separately. Do not commit backup files or manifests containing sensitive operational details to Git.

## Verification limits

This is local tooling tested with synthetic encrypted-file fixtures, including the actual `create` and `verify` command-line entry points and nonzero exit behavior on tampering. No actual AETHR backup has been created or verified by this phase. The user's previously reported Docker/WSL2 limitation remains; a trusted Docker-capable environment and private staging connection details are still needed for a real export. No restore drill, migration, staging mutation, production change, paid service or new hosted project is included.
