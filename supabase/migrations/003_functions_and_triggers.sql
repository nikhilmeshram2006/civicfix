-- CivicFix Triggers and Transactional RPC Functions

-- 1. Automatically create a citizen profile when a new auth user signs up.
-- Role is ALWAYS forced to 'citizen' regardless of client metadata.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''), split_part(NEW.email, '@', 1)),
    NEW.email,
    NULLIF(trim(NEW.raw_user_meta_data->>'phone'), ''),
    'citizen'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Auto-generate unique CF-YYYY-XXXXXX tracking numbers on insert
CREATE OR REPLACE FUNCTION public.generate_tracking_number()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  seq_val BIGINT;
BEGIN
  IF NEW.tracking_number IS NULL OR trim(NEW.tracking_number) = '' THEN
    seq_val := nextval('public.civicfix_tracking_seq');
    NEW.tracking_number := 'CF-' || to_char(NOW(), 'YYYY') || '-' || lpad(seq_val::TEXT, 6, '0');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS before_issue_insert_tracking ON public.issues;
CREATE TRIGGER before_issue_insert_tracking
  BEFORE INSERT ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.generate_tracking_number();

-- 3. Record initial status history entry right after an issue is created
CREATE OR REPLACE FUNCTION public.log_initial_issue_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.issue_status_history (
    issue_id,
    previous_status,
    new_status,
    changed_by,
    note
  )
  VALUES (
    NEW.id,
    NULL,
    NEW.status,
    NEW.created_by,
    'Report submitted by citizen.'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS after_issue_insert_history ON public.issues;
CREATE TRIGGER after_issue_insert_history
  AFTER INSERT ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.log_initial_issue_status();

-- 4. Transactional RPC: update_issue_status
CREATE OR REPLACE FUNCTION public.update_issue_status(
  p_issue_id UUID,
  p_new_status TEXT,
  p_note TEXT DEFAULT ''
)
RETURNS public.issues
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_role TEXT;
  v_issue public.issues;
  v_prev_status TEXT;
  v_is_assigned BOOLEAN := false;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = v_actor AND is_active = true;
  IF v_role IS NULL THEN
    RAISE EXCEPTION 'Active user profile not found';
  END IF;

  SELECT * INTO v_issue FROM public.issues WHERE id = p_issue_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Issue not found';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.issue_assignments
    WHERE issue_id = p_issue_id AND authority_id = v_actor AND is_active = true
  ) INTO v_is_assigned;

  IF v_role <> 'admin' AND NOT (v_role = 'authority' AND v_is_assigned) THEN
    RAISE EXCEPTION 'Permission denied to update this issue status';
  END IF;

  v_prev_status := v_issue.status;

  UPDATE public.issues
  SET status = p_new_status, updated_at = NOW()
  WHERE id = p_issue_id
  RETURNING * INTO v_issue;

  INSERT INTO public.issue_status_history (issue_id, previous_status, new_status, changed_by, note)
  VALUES (
    p_issue_id,
    v_prev_status,
    p_new_status,
    v_actor,
    COALESCE(NULLIF(trim(p_note), ''), 'Status updated to ' || replace(p_new_status, '_', ' '))
  );

  INSERT INTO public.notifications (user_id, issue_id, title, message)
  VALUES (
    v_issue.created_by,
    p_issue_id,
    'Status updated: ' || v_issue.tracking_number,
    'Your report "' || v_issue.title || '" moved from ' || replace(v_prev_status, '_', ' ') || ' to ' || replace(p_new_status, '_', ' ') || '.'
  );

  INSERT INTO public.audit_logs (actor_id, action, target_type, target_id, metadata)
  VALUES (
    v_actor,
    'issue_status_updated',
    'issue',
    p_issue_id,
    jsonb_build_object(
      'tracking_number', v_issue.tracking_number,
      'previous_status', v_prev_status,
      'new_status', p_new_status,
      'note', p_note
    )
  );

  RETURN v_issue;
END;
$$;

-- 5. Transactional RPC: assign_issue_to_authority
CREATE OR REPLACE FUNCTION public.assign_issue_to_authority(
  p_issue_id UUID,
  p_authority_id UUID,
  p_note TEXT DEFAULT ''
)
RETURNS public.issue_assignments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_issue public.issues;
  v_authority public.profiles;
  v_assignment public.issue_assignments;
  v_prev_status TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only administrators can assign reports';
  END IF;

  SELECT * INTO v_issue FROM public.issues WHERE id = p_issue_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Issue not found';
  END IF;

  SELECT * INTO v_authority FROM public.profiles
  WHERE id = p_authority_id AND role = 'authority' AND is_active = true;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Verified active authority not found';
  END IF;

  UPDATE public.issue_assignments
  SET is_active = false
  WHERE issue_id = p_issue_id AND is_active = true;

  INSERT INTO public.issue_assignments (issue_id, authority_id, assigned_by, is_active)
  VALUES (p_issue_id, p_authority_id, v_actor, true)
  RETURNING * INTO v_assignment;

  v_prev_status := v_issue.status;

  UPDATE public.issues
  SET status = 'assigned', updated_at = NOW()
  WHERE id = p_issue_id;

  INSERT INTO public.issue_status_history (issue_id, previous_status, new_status, changed_by, note)
  VALUES (
    p_issue_id,
    v_prev_status,
    'assigned',
    v_actor,
    COALESCE(NULLIF(trim(p_note), ''), 'Assigned to verified authority: ' || v_authority.full_name)
  );

  INSERT INTO public.notifications (user_id, issue_id, title, message)
  VALUES
    (
      p_authority_id,
      p_issue_id,
      'New issue assigned: ' || v_issue.tracking_number,
      'Administrator assigned "' || v_issue.title || '" to your queue.'
    ),
    (
      v_issue.created_by,
      p_issue_id,
      'Report assigned: ' || v_issue.tracking_number,
      'Your report "' || v_issue.title || '" has been assigned to ' || v_authority.full_name || '.'
    );

  INSERT INTO public.audit_logs (actor_id, action, target_type, target_id, metadata)
  VALUES (
    v_actor,
    'issue_assigned',
    'issue',
    p_issue_id,
    jsonb_build_object(
      'tracking_number', v_issue.tracking_number,
      'authority_id', p_authority_id,
      'authority_name', v_authority.full_name,
      'note', p_note
    )
  );

  RETURN v_assignment;
END;
$$;

-- 6. Transactional RPC: review_authority_application
CREATE OR REPLACE FUNCTION public.review_authority_application(
  p_application_id UUID,
  p_decision TEXT,
  p_note TEXT DEFAULT ''
)
RETURNS public.authority_applications
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_app public.authority_applications;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only administrators can review authority applications';
  END IF;

  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid decision: must be approved or rejected';
  END IF;

  SELECT * INTO v_app FROM public.authority_applications WHERE id = p_application_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found';
  END IF;

  UPDATE public.authority_applications
  SET
    verification_status = p_decision,
    review_note = NULLIF(trim(p_note), ''),
    reviewed_by = v_actor,
    reviewed_at = NOW()
  WHERE id = p_application_id
  RETURNING * INTO v_app;

  IF p_decision = 'approved' THEN
    UPDATE public.profiles
    SET role = 'authority', jurisdiction_id = v_app.jurisdiction_id
    WHERE id = v_app.user_id;
  END IF;

  INSERT INTO public.notifications (user_id, issue_id, title, message)
  VALUES (
    v_app.user_id,
    NULL,
    'Authority verification ' || p_decision,
    CASE
      WHEN p_decision = 'approved' THEN 'Your application for ' || v_app.organization_name || ' was approved. You now have authority access.'
      ELSE 'Your application for ' || v_app.organization_name || ' was rejected. ' || COALESCE(p_note, '')
    END
  );

  INSERT INTO public.audit_logs (actor_id, action, target_type, target_id, metadata)
  VALUES (
    v_actor,
    'authority_application_' || p_decision,
    'authority_application',
    p_application_id,
    jsonb_build_object(
      'applicant_id', v_app.user_id,
      'organization_name', v_app.organization_name,
      'jurisdiction_id', v_app.jurisdiction_id,
      'note', p_note
    )
  );

  RETURN v_app;
END;
$$;
