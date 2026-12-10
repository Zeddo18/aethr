---
name: supabase-safe-change
description: Safely inspect, design, test and release Supabase schema, RLS, Auth and data-access changes for AETHR.
---

# Supabase safe-change workflow

Read AGENTS.md and consult current Supabase documentation for any behavior that may have changed.

## Before changes
- Identify the exact AETHR project and environment.
- Read the current schema, migration history, RLS policies, grants and relevant functions.
- Check whether the table is exposed through the Data API; table grants and RLS are separate controls.
- Never use user-editable auth metadata for authorization decisions.
- Review views, SECURITY DEFINER functions, search_path and function EXECUTE grants.

## Implementation
- Keep ownership checks in the database and server, not just the browser.
- UPDATE policies require appropriate SELECT visibility and both USING and WITH CHECK ownership rules.
- Keep service-role/secret keys server-only.
- Add a migration using the repo's established process and avoid replaying existing migrations blindly.
- Do not broaden grants to fix a permission issue without understanding the access model.

## Verification
- Run disposable PostgreSQL policy tests.
- Cover two-account read/write isolation, ownership transfer and parent reassignment.
- Use the protected staging workflow only after verifying project identity.
- Record cleanup and restore any modified synthetic settings.
- CI simulation is not proof of live staging state.
