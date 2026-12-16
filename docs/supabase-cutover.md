# Storefront Postgres cutover

The selected cutover starts from the existing Supabase data without importing Turso.
Preserve Turso physically and keep any backups secure. Old Turso-only password accounts,
sessions, orders, designs, or avatar records are not carried over. Better Auth continues
to use `public.user`, `public.account`, `public.session`, and `public.verification`.
Old Supabase `auth.users` mirror rows are not Better Auth accounts and cannot substitute
for missing credentials. Leave those rows and Supabase Storage unchanged. Do not
automatically link by matching emails or request extra demographic OAuth scopes.

1. Back up Supabase and review the listed storefront tables. Never apply the baseline
   to this existing schema. Run `scripts/prepare-existing-supabase.sql` to widen the
   older money and material fields, and `scripts/secure-storefront-tables.sql` to
   close direct browser access. For a *new local test database only* start with
   `drizzle/postgres/0000_postgres_baseline.sql`.
2. Provision a dedicated, unprivileged PostgreSQL login called `storefront_runtime`.
   Use `scripts/grant-storefront-runtime.sql` as the table-owning migration role.
   It grants catalog read-only access and only the runtime account and application
   table operations needed. An admin ID allowlist is optionally configured in
   `STOREFRONT_ADMIN_USER_IDS`, using existing Better Auth user IDs; leave it unset
   to keep user management disabled.
3. Preserve any existing Supabase catalog. Only if a catalog table is empty and
   approved for sample content, `scripts/seed-empty-catalog.sql` can initialize it
   with demo fixtures; it never overwrites existing rows. Review any staging
   changes before applying the same reviewed SQL in production.
4. On staging, verify registration, a rejected password, existing Supabase-backed
   account sign-in where applicable, a session, both configured OAuth callbacks,
   catalog pages, order creation/history, avatar ownership, Storage uploads and
   retrieval, and explicit denial of anonymous/private data access. Preserve the
   production Better Auth secret, cookie/domain configuration and encrypted OAuth
   token setting. Confirm the admin allowlist denies everyone by default.

5. Only after the staging and existing Supabase checks pass, configure Vercel Production with server-only
   `SUPABASE_DB_URL` (use Supavisor transaction pooler for serverless),
   the project's trusted PEM CA as `SUPABASE_DB_CA_CERT` if required, and
   `STOREFRONT_POSTGRES_READY=yes`. Keep preview builds isolated from production data.
   This migration branch disables automatic Vercel preview deployments. The production
   build stops if Vercel reports production and either cutover setting is missing.
   Confirm Vercel exposes its system environment variables before relying on that gate.
   Merge only once ready, and verify the production deployment and sign-in separately.
6. Preserve both databases and rollback access after activation. If a rollback is
   needed after new writes, pause writes first and plan reconciliation rather than
   reverting the data source and silently losing newer changes. Do not delete the
   old database or unrelated settings as part of this cutover.
