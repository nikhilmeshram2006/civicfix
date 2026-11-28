-- Transactional RPC allowing the original citizen reporter to confirm resolution
-- (resolved -> closed) or reopen an unresolved issue (resolved/closed -> reopened).

CREATE OR REPLACE FUNCTION public.citizen_review_resolution(
  p_issue_id UUID,
  p_action TEXT,
  p_note TEXT DEFAULT ''
)
RETURNS public.issues
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_issue public.issues;
  v_prev_status TEXT;
  v_next_status TEXT;
  v_authority_id UUID;
  v_note TEXT;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_action NOT IN ('confirm', 'reopen') THEN
    RAISE EXCEPTION 'Invalid action: must be confirm or reopen';
  END IF;

  SELECT * INTO v_issue FROM public.issues WHERE id = p_issue_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Issue not found';
  END IF;

  IF v_issue.created_by <> v_actor THEN
    RAISE EXCEPTION 'Only the original citizen reporter can confirm or reopen this issue';
  END IF;

  v_prev_status := v_issue.status;

  IF p_action = 'confirm' THEN
    IF v_prev_status <> 'resolved' THEN
      RAISE EXCEPTION 'Only resolved issues can be confirmed by the reporter';
    END IF;
    v_next_status := 'closed';
    v_note := COALESCE(NULLIF(trim(p_note), ''), 'Citizen verified the fix and confirmed closure.');
  ELSE
    IF v_prev_status NOT IN ('resolved', 'closed') THEN
      RAISE EXCEPTION 'Only resolved or closed issues can be reopened';
    END IF;
    IF char_length(trim(COALESCE(p_note, ''))) < 6 THEN
      RAISE EXCEPTION 'Please provide a brief reason (at least 6 characters) when reopening an issue';
    END IF;
    v_next_status := 'reopened';
    v_note := trim(p_note);
  END IF;

  UPDATE public.issues
  SET status = v_next_status, updated_at = NOW()
  WHERE id = p_issue_id
  RETURNING * INTO v_issue;

  INSERT INTO public.issue_status_history (issue_id, previous_status, new_status, changed_by, note)
  VALUES (p_issue_id, v_prev_status, v_next_status, v_actor, v_note);

  SELECT authority_id INTO v_authority_id
  FROM public.issue_assignments
  WHERE issue_id = p_issue_id AND is_active = true
  LIMIT 1;

  IF v_authority_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, issue_id, title, message)
    VALUES (
      v_authority_id,
      p_issue_id,
      CASE
        WHEN v_next_status = 'closed' THEN 'Resolution confirmed: ' || v_issue.tracking_number
        ELSE 'Issue reopened by citizen: ' || v_issue.tracking_number
      END,
      CASE
        WHEN v_next_status = 'closed' THEN 'The citizen confirmed "' || v_issue.title || '" is resolved and closed the case.'
        ELSE 'The citizen reopened "' || v_issue.title || '": ' || v_note
      END
    );
  END IF;

  INSERT INTO public.audit_logs (actor_id, action, target_type, target_id, metadata)
  VALUES (
    v_actor,
    CASE WHEN v_next_status = 'closed' THEN 'issue_confirmed_by_citizen' ELSE 'issue_reopened_by_citizen' END,
    'issue',
    p_issue_id,
    jsonb_build_object(
      'tracking_number', v_issue.tracking_number,
      'previous_status', v_prev_status,
      'new_status', v_next_status,
      'note', v_note
    )
  );

  RETURN v_issue;
END;
$$;
