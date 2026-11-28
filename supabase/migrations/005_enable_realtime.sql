-- Enable Supabase Realtime replication for CivicFix core tables

DO $$
DECLARE
  tbl TEXT;
  tables TEXT[] := ARRAY[
    'issues',
    'issue_images',
    'issue_status_history',
    'issue_votes',
    'issue_comments',
    'issue_assignments',
    'authority_applications',
    'notifications',
    'profiles',
    'issue_categories',
    'jurisdictions',
    'audit_logs'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END;
$$;
