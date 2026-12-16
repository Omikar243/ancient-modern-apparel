# Storefront Postgres cutover

**Do not merge or activate the database until the source-backed import is verified.**
This branch targets the existing Supabase storefront tables in `public`.
Better Auth uses `public.user`, `public.account`, `public.session`, and `public.verification`.
Old duplicate records in `auth.users` are not Better Auth accounts and do not contain
the original password hashes. Leave them and Supabase Storage unchanged. Do not
automatically link accounts by email, or request new demographic OAuth scopes.

1. Recover a consistent private SQLite snapshot from Turso or its backup.
   Verify all 11 source tables are present and inventory the catalog, customer records,
   account hashes, sessions, avatars and orders. If Turso remains unreadable, stop and
   discuss recovery; do not treat an empty Postgres schema as a successful migration.
   Keep snapshots encrypted, outside Git/build directories and out of logs.
2. Back up the current Supabase database and compare against a restricted staging
   copy. Apply `scripts/prepare-existing-supabase.sql` and
   `scripts/secure-storefront-tables.sql` to staging. The widening preserves future
   source precision but cannot recover precision already lost in old Supabase rows.
   Reconcile older catalog rows by source/target provenance; the importer aborts on
   differences, rows absent from the source, unique conflicts, missing tables, invalid
   foreign keys, or mismatched target values. No overwrite, purge, or email merge is
   implied. For a *new empty test database only*, initialize from
   `drizzle/postgres/0000_postgres_baseline.sql` and the security script.
3. On staging, run the import using a server-only, TLS-verified direct or session
   connection. Its default is a rollback-only verification:
   ```sh
   node scripts/import-turso-snapshot.mjs /secure/path/turso-snapshot.db
   STOREFRONT_IMPORT_APPROVED=yes node scripts/import-turso-snapshot.mjs /secure/path/turso-snapshot.db --commit
   ```
   The import preserves IDs, account password hashes, encrypted OAuth tokens,
   verification rows and session tokens without printing row values. Validate counts
   and test an existing controlled password account, a rejected password, a session,
   new registration and both OAuth callbacks on staging. Keep the exact Better Auth
   secret, cookie/domain configuration and OAuth token encryption setting during
   production cutover; existing sessions only remain usable if original tokens and
   compatible cookies remain valid. Verify catalog, orders, avatar ownership, Storage
   uploads and retrieval, and explicit denial of anonymous table access.
4. Pause source/destination writes, refresh the snapshot and backups, repeat the
   verified schema changes and import on the reviewed target. Use separate credentials
   for import and runtime. Grant the runtime role only the storefront tables and
   sequences it needs. If using an RLS policy for the server role, scope that policy
   to that role alone and verify it; do not give browser roles Row Level Security
   exemptions or any database credentials. Review existing policies, views, security
   definer functions and default grants before promotion.
5. Only after passing these checks, configure Vercel Production with server-only
   `SUPABASE_DB_URL` (use Supavisor transaction pooler for serverless),
   the project's trusted PEM CA as `SUPABASE_DB_CA_CERT` if required, and
   `STOREFRONT_POSTGRES_READY=yes`. Keep preview builds isolated from production data.
   This migration branch disables automatic Vercel preview deployments. The production
   build stops if Vercel reports production and either cutover setting is missing.
   Confirm Vercel exposes its system environment variables before relying on that gate.
   Merge only once ready, and verify the production deployment and sign-in separately.
6. Preserve both databases and rollback access after activation. If a rollback is
   needed after new writes, pause writes first and plan reconciliation rather than
   returning to the old deployment and silently losing newer changes. Do not remove
   Turso rollback settings until the migration and retention window are confirmed.
