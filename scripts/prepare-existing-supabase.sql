-- Review before the cutover in a maintenance window, after backing up Supabase.
-- The four old Supabase real columns cannot store Turso's double-precision values.
-- Apply the independent RLS migration (scripts/secure-storefront-tables.sql)
-- as part of the same reviewed cutover. Do not replay the empty-database baseline.
BEGIN;
ALTER TABLE public.garments ALTER COLUMN price TYPE double precision;
ALTER TABLE public.materials
  ALTER COLUMN stretch TYPE double precision,
  ALTER COLUMN drape TYPE double precision;
ALTER TABLE public.orders ALTER COLUMN total_price TYPE double precision;
COMMIT;
