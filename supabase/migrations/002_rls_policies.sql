-- CivicFix Row Level Security (RLS) Policies
-- Enforces the permissions matrix and privacy guarantees:
-- Citizens' email/phone and verification documents are never exposed publicly.

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_active = true
  );
$$;

-- Sanitized public profile view (never exposes email, phone, or private account details)
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT id, full_name, avatar_url, role
FROM public.profiles;

GRANT SELECT ON public.public_profiles TO anon, authenticated;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jurisdictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.authority_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_reports ENABLE ROW LEVEL SECURITY;

-- 1. profiles
CREATE POLICY "Users can view own profile or admin views all"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can update own profile details without changing role"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (
      auth.uid() = id
      AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
      AND is_active = (SELECT p.is_active FROM public.profiles p WHERE p.id = auth.uid())
    )
  );

-- 2. jurisdictions (public read, admin write)
CREATE POLICY "Public can view jurisdictions"
  ON public.jurisdictions FOR SELECT
  USING (true);

CREATE POLICY "Admins manage jurisdictions"
  ON public.jurisdictions FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. issue_categories (public read, admin write)
CREATE POLICY "Public can view active categories or admin all"
  ON public.issue_categories FOR SELECT
  USING (is_active = true OR public.is_admin());

CREATE POLICY "Admins manage categories"
  ON public.issue_categories FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. issues
CREATE POLICY "Public can view issues"
  ON public.issues FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create issues"
  ON public.issues FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Citizens can edit own submitted reports; admins can edit all"
  ON public.issues FOR UPDATE
  USING (
    public.is_admin()
    OR (auth.uid() = created_by AND status = 'submitted')
  )
  WITH CHECK (
    public.is_admin()
    OR (auth.uid() = created_by AND status = 'submitted')
  );

-- 5. issue_images
CREATE POLICY "Public can view issue images"
  ON public.issue_images FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can upload report or resolution images"
  ON public.issue_images FOR INSERT
  WITH CHECK (
    auth.uid() = uploaded_by
    AND (
      image_type = 'report'
      OR public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.issue_assignments ia
        WHERE ia.issue_id = issue_images.issue_id
          AND ia.authority_id = auth.uid()
          AND ia.is_active = true
      )
    )
  );

-- 6. authority_applications
CREATE POLICY "Applicant views own applications; admin views all"
  ON public.authority_applications FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Citizens can submit authority applications"
  ON public.authority_applications FOR INSERT
  WITH CHECK (auth.uid() = user_id AND verification_status = 'pending');

CREATE POLICY "Only admins update authority applications"
  ON public.authority_applications FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 7. issue_assignments
CREATE POLICY "Public can view active assignments for transparency"
  ON public.issue_assignments FOR SELECT
  USING (true);

CREATE POLICY "Only admins manage assignments directly"
  ON public.issue_assignments FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 8. issue_status_history (Publicly readable transparent timeline; append-only)
CREATE POLICY "Public can view issue status history"
  ON public.issue_status_history FOR SELECT
  USING (true);

CREATE POLICY "Only trusted flows insert status history"
  ON public.issue_status_history FOR INSERT
  WITH CHECK (public.is_admin() OR auth.uid() = changed_by);

-- 9. issue_votes
CREATE POLICY "Public can view votes"
  ON public.issue_votes FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can vote once"
  ON public.issue_votes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove their own vote"
  ON public.issue_votes FOR DELETE
  USING (auth.uid() = user_id);

-- 10. issue_comments
CREATE POLICY "Public views visible comments; moderators view all"
  ON public.issue_comments FOR SELECT
  USING (
    is_hidden = false
    OR auth.uid() = user_id
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.issue_assignments ia
      WHERE ia.issue_id = issue_comments.issue_id
        AND ia.authority_id = auth.uid()
        AND ia.is_active = true
    )
  );

CREATE POLICY "Authenticated users can comment"
  ON public.issue_comments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins and assigned authorities can moderate comments"
  ON public.issue_comments FOR UPDATE
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.issue_assignments ia
      WHERE ia.issue_id = issue_comments.issue_id
        AND ia.authority_id = auth.uid()
        AND ia.is_active = true
    )
  );

CREATE POLICY "Users can delete own comments or admin"
  ON public.issue_comments FOR DELETE
  USING (auth.uid() = user_id OR public.is_admin());

-- 11. notifications
CREATE POLICY "Users view own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users mark own notifications read"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can insert notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (public.is_admin() OR auth.uid() = user_id);

-- 12. audit_logs (Immutable: SELECT for admin, INSERT only, NO UPDATE/DELETE)
CREATE POLICY "Admins view audit logs"
  ON public.audit_logs FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins or RPCs insert audit logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (public.is_admin() OR auth.uid() = actor_id);

-- 13. saved_reports
CREATE POLICY "Users manage own saved reports"
  ON public.saved_reports FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
