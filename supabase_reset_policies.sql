-- =============================================
-- Policy Reset — run BEFORE re-applying supabase_schema.sql
-- =============================================
-- Drops every policy the schema creates (plus known legacy names) so the
-- full schema file can be pasted fresh without "policy already exists"
-- errors. Safe on missing tables: uses IF EXISTS + DO block to ignore
-- "relation does not exist" errors.

DO $$
DECLARE
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname IN ('public', 'storage')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I',
                   rec.policyname, rec.schemaname, rec.tablename);
  END LOOP;
END $$;
