# AETHR backup and restore drill record

**Template only — no backup or restore is claimed by this document.** Create a dated copy for each approved recovery exercise. Do not put database URLs, passwords, tokens, user records, GPS data, private keys or encryption passphrases in the record.

## Approval and scope

- Exercise ID: [operator to assign]
- Date/time (UTC): [operator to fill]
- Operator role: [operator to fill]
- Approver role: [operator to fill]
- Source environment and project ref: [verify non-production source]
- Restore target name and project ref: [separate isolated disposable target]
- Cost approval reference, if a hosted resource is needed: [required before provisioning]
- Application commit / schema migration version: [operator to fill]
- Synthetic test data only confirmed: [yes/no — stop if no]

## Backup creation

- Supabase CLI version: [operator to record]
- Docker-capable trusted environment: [verify]
- Roles dump created and encrypted: [yes/no]
- Schema dump created and encrypted: [yes/no]
- Data dump created and encrypted: [yes/no]
- Encryption method: [operator to record; no secret value]
- Encrypted backup destination: [private evidence reference]
- Manifest created: [yes/no]
- Manifest SHA-256 verification: [pass/fail]
- Ed25519 signature verification: [pass/fail/not configured]
- Private signing key stored separately/offline: [verify]
- Backup file set and sizes: [private evidence reference]
- Backup creation start/end and elapsed time: [operator to record]

## Isolated restore

- Target verified empty/disposable before restore: [yes/no]
- Target is not the active staging or production project: [yes/no]
- RLS and grants retained/recreated: [yes/no]
- Schema and migration history verified: [pass/fail]
- Private schema, functions and triggers verified: [pass/fail]
- All 13 application tables and expected row counts checked with synthetic records: [pass/fail]
- Two-account read/write isolation verifier: [pass/fail/not run]
- Auth callback and redirect configuration independently reviewed: [pass/fail]
- Export and deletion behavior checked with disposable accounts: [pass/fail/not run]
- AI fail-closed behavior checked without production keys: [pass/fail/not run]
- Restore start/end and elapsed time: [operator to record]

## Results and recovery objectives

- Backup integrity result: [pass/fail]
- Restore result: [pass/fail]
- Data/schema discrepancies: [describe without personal data]
- Failed checks and remediation: [operator to record]
- Actual recovery point achieved: [timestamp / measured result]
- Actual recovery time: [measured duration]
- Proposed RPO: [owner decision]
- Proposed RTO: [owner decision]
- RPO/RTO approved by owner: [yes/no and approval reference]
- Target cleanup confirmed: [yes/no]
- Temporary credentials revoked/removed: [yes/no]
- Follow-up actions and owners: [operator to record]

## Evidence handling

Store logs, screenshots, manifests and test output in an approved private location. Link only to access-controlled evidence. Do not attach database dumps or secrets to GitHub issues, pull requests or this repository.

A successful manifest check does not prove a restore. A successful restore into an isolated target does not authorize a production restore. Production recovery requires a separate incident decision and explicit approval.
