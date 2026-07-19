/*
# Add auth_id column to app_users

## Changes
- Adds `auth_id` column (uuid) to `app_users` table, linking to `auth.users(id)`.
- Creates unique index on `auth_id` for fast lookups during login.
- Backfills existing rows with NULL (they'll be linked on first login/signup).

## Security
- No RLS policy changes. Existing policies remain in place.
*/

ALTER TABLE app_users ADD COLUMN IF NOT EXISTS auth_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_app_users_auth_id ON app_users(auth_id) WHERE auth_id IS NOT NULL;
