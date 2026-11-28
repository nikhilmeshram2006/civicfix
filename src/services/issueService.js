import { apiFetch, fileToDataUrl, uuid } from '../lib/demoStore';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { validateImageFile } from '../utils/validators';

function resolveSupabaseImageUrl(path) {
  if (!path) return null;
  if (path.startsWith('http') || path.startsWith('data:')) return path;
  const { data } = supabase.storage.from('issue-images').getPublicUrl(path);
  return data?.publicUrl || null;
}

export const issueService = {
  async listCategories({ includeInactive = false } = {}) {
    if (!isSupabaseConfigured) {
      return apiFetch(`/api/public/categories?includeInactive=${includeInactive}`);
    }

    let query = supabase.from('issue_categories').select('*').order('name');
    if (!includeInactive) query = query.eq('is_active', true);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data || [];
  },

  async listJurisdictions() {
    if (!isSupabaseConfigured) {
      return apiFetch('/api/public/jurisdictions');
    }
    const { data, error } = await supabase.from('jurisdictions').select('*').order('name');
    if (error) throw new Error(error.message);
    return data || [];
  },

  async listIssues(filters = {}, currentUserId = null) {
    const {
      search = '',
      categoryId = '',
      status = '',
      stateCode = '',
      jurisdictionId = '',
      priority = '',
      createdBy = '',
      sortBy = 'newest',
    } = filters;

    if (!isSupabaseConfigured) {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (categoryId) params.set('categoryId', categoryId);
      if (status) params.set('status', status);
      if (stateCode) params.set('stateCode', stateCode);
      if (jurisdictionId) params.set('jurisdictionId', jurisdictionId);
      if (priority) params.set('priority', priority);
      if (createdBy) params.set('createdBy', createdBy);
      if (sortBy) params.set('sortBy', sortBy);
      return apiFetch(`/api/public/issues?${params.toString()}`);
    }

    const { data, error } = await supabase
      .from('issues')
      .select(
        `
        *,
        category:issue_categories(*),
        jurisdiction:jurisdictions(*),
        images:issue_images(*),
        votes:issue_votes(user_id),
        comments:issue_comments(id, is_hidden),
        assignments:issue_assignments(authority_id, is_active)
      `
      )
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    const { data: pubProfiles } = await supabase.from('public_profiles').select('*');
    const profMap = new Map((pubProfiles || []).map((p) => [p.id, p]));

    let savedIds = new Set();
    if (currentUserId) {
      const { data: savedRows } = await supabase
        .from('saved_reports')
        .select('issue_id')
        .eq('user_id', currentUserId);
      savedIds = new Set((savedRows || []).map((r) => r.issue_id));
    }

    const items = (data || []).map((row) => {
      const images = (row.images || []).map((img) => ({
        ...img,
        url: resolveSupabaseImageUrl(img.storage_path),
      }));
      const activeAssign = (row.assignments || []).find((a) => a.is_active);
      return {
        ...row,
        state_code: row.jurisdiction?.state_code || '',
        reporter: profMap.get(row.created_by) || { full_name: 'Citizen', role: 'citizen' },
        assigned_authority: activeAssign ? profMap.get(activeAssign.authority_id) || null : null,
        images,
        cover_image: images.find((i) => i.image_type === 'report')?.url || images[0]?.url || null,
        vote_count: (row.votes || []).length,
        comment_count: (row.comments || []).filter((c) => !c.is_hidden).length,
        has_voted: currentUserId
          ? (row.votes || []).some((v) => v.user_id === currentUserId)
          : false,
        has_saved: savedIds.has(row.id),
      };
    });

    const q = search.trim().toLowerCase();
    const filtered = items.filter((item) => {
      if (q) {
        const haystack = `${item.tracking_number} ${item.title} ${item.description} ${item.address} ${item.jurisdiction?.name || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (categoryId && item.category_id !== categoryId) return false;
      if (status && item.status !== status) return false;
      if (priority && item.priority !== priority) return false;
      if (jurisdictionId && item.jurisdiction_id !== jurisdictionId) return false;
      if (stateCode && item.state_code !== stateCode) return false;
      if (createdBy && item.created_by !== createdBy) return false;
      return true;
    });

    if (sortBy === 'most_voted') {
      filtered.sort((a, b) => b.vote_count - a.vote_count || new Date(b.created_at) - new Date(a.created_at));
    } else if (sortBy === 'oldest') {
      filtered.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    } else {
      filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    return filtered;
  },

  async getIssueById(id, currentUser = null) {
    if (!isSupabaseConfigured) {
      return apiFetch(`/api/public/issues/${encodeURIComponent(id)}`);
    }

    const { data: issue, error } = await supabase
      .from('issues')
      .select(
        `
        *,
        category:issue_categories(*),
        jurisdiction:jurisdictions(*),
        images:issue_images(*),
        votes:issue_votes(user_id),
        assignments:issue_assignments(*)
      `
      )
      .eq('id', id)
      .single();

    if (error || !issue) throw new Error('Report not found');

    const [{ data: historyRows }, { data: commentRows }, { data: pubProfiles }] = await Promise.all([
      supabase
        .from('issue_status_history')
        .select('*')
        .eq('issue_id', id)
        .order('created_at', { ascending: true }),
      supabase
        .from('issue_comments')
        .select('*')
        .eq('issue_id', id)
        .order('created_at', { ascending: true }),
      supabase.from('public_profiles').select('*'),
    ]);

    const profMap = new Map((pubProfiles || []).map((p) => [p.id, p]));
    const activeAssignment = (issue.assignments || []).find((a) => a.is_active) || null;
    const images = (issue.images || []).map((img) => ({
      ...img,
      url: resolveSupabaseImageUrl(img.storage_path),
    }));

    let hasSaved = false;
    if (currentUser?.id) {
      const { data: saved } = await supabase
        .from('saved_reports')
        .select('id')
        .eq('issue_id', id)
        .eq('user_id', currentUser.id)
        .maybeSingle();
      hasSaved = Boolean(saved);
    }

    return {
      ...issue,
      reporter: profMap.get(issue.created_by) || { full_name: 'Citizen', role: 'citizen' },
      assigned_authority: activeAssignment ? profMap.get(activeAssignment.authority_id) || null : null,
      images,
      cover_image: images.find((i) => i.image_type === 'report')?.url || images[0]?.url || null,
      vote_count: (issue.votes || []).length,
      has_voted: currentUser?.id ? (issue.votes || []).some((v) => v.user_id === currentUser.id) : false,
      has_saved: hasSaved,
      activeAssignment,
      history: (historyRows || []).map((h) => ({
        ...h,
        actor: profMap.get(h.changed_by) || { full_name: 'System', role: 'admin' },
      })),
      comments: (commentRows || []).map((c) => ({
        ...c,
        author: profMap.get(c.user_id) || { full_name: 'Citizen', role: 'citizen' },
      })),
      duplicateTarget: null,
    };
  },

  async createIssue(payload, files = [], user) {
    if (!user?.id) throw new Error('Please sign in or create an account to submit a civic report.');

    for (const file of files) {
      const err = validateImageFile(file);
      if (err) throw new Error(err);
    }

    if (!isSupabaseConfigured) {
      const images = [];
      for (const file of files.slice(0, 4)) {
        images.push(await fileToDataUrl(file));
      }
      return apiFetch('/api/issues', {
        method: 'POST',
        body: { ...payload, images },
      });
    }

    const { data: issue, error } = await supabase
      .from('issues')
      .insert({
        tracking_number: '',
        title: payload.title.trim(),
        description: payload.description.trim(),
        category_id: payload.categoryId,
        created_by: user.id,
        jurisdiction_id: payload.jurisdictionId,
        latitude: Number(payload.latitude),
        longitude: Number(payload.longitude),
        address: payload.address.trim(),
        priority: payload.priority,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    for (const file of files) {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `${user.id}/${issue.id}/${uuid()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('issue-images').upload(path, file);
      if (!uploadError) {
        await supabase.from('issue_images').insert({
          issue_id: issue.id,
          storage_path: path,
          image_type: 'report',
          uploaded_by: user.id,
        });
      }
    }

    return issue;
  },

  async updateOwnPendingIssue(issueId, updates, userId) {
    if (!isSupabaseConfigured) {
      return apiFetch(`/api/issues/${encodeURIComponent(issueId)}`, {
        method: 'PATCH',
        body: updates,
      });
    }

    const { data, error } = await supabase
      .from('issues')
      .update({
        title: updates.title.trim(),
        description: updates.description.trim(),
        address: updates.address.trim(),
        priority: updates.priority,
        updated_at: new Date().toISOString(),
      })
      .eq('id', issueId)
      .eq('created_by', userId)
      .eq('status', 'submitted')
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  },

  async toggleVote(issueId, userId) {
    if (!userId) throw new Error('Please sign in to support reports.');

    if (!isSupabaseConfigured) {
      return apiFetch(`/api/issues/${encodeURIComponent(issueId)}/vote`, { method: 'POST' });
    }

    const { data: existing } = await supabase
      .from('issue_votes')
      .select('id')
      .eq('issue_id', issueId)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase.from('issue_votes').delete().eq('id', existing.id);
      if (error) throw new Error(error.message);
      return { voted: false };
    }
    const { error } = await supabase.from('issue_votes').insert({ issue_id: issueId, user_id: userId });
    if (error) throw new Error(error.message);
    return { voted: true };
  },

  async toggleSave(issueId, userId) {
    if (!userId) throw new Error('Please sign in to save reports.');

    if (!isSupabaseConfigured) {
      return apiFetch(`/api/issues/${encodeURIComponent(issueId)}/save`, { method: 'POST' });
    }

    const { data: existing } = await supabase
      .from('saved_reports')
      .select('id')
      .eq('issue_id', issueId)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      await supabase.from('saved_reports').delete().eq('id', existing.id);
      return { saved: false };
    }
    await supabase.from('saved_reports').insert({ issue_id: issueId, user_id: userId });
    return { saved: true };
  },

  async listSavedIssues(userId) {
    if (!userId) return [];
    if (!isSupabaseConfigured) {
      return apiFetch('/api/me/saved');
    }
    const all = await this.listIssues({}, userId);
    return all.filter((i) => i.has_saved);
  },

  async addComment(issueId, content, userId) {
    if (!userId) throw new Error('Please sign in to post a comment.');

    if (!isSupabaseConfigured) {
      return apiFetch(`/api/issues/${encodeURIComponent(issueId)}/comments`, {
        method: 'POST',
        body: { content },
      });
    }

    const { data, error } = await supabase
      .from('issue_comments')
      .insert({ issue_id: issueId, user_id: userId, content: content.trim() })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async moderateComment(commentId, isHidden, actor) {
    if (!isSupabaseConfigured) {
      const rolePrefix = actor?.role === 'admin' ? '/api/console' : '/api/gov';
      return apiFetch(`${rolePrefix}/comments/${encodeURIComponent(commentId)}/moderate`, {
        method: 'POST',
        body: { isHidden },
      });
    }

    const { data, error } = await supabase
      .from('issue_comments')
      .update({ is_hidden: isHidden })
      .eq('id', commentId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async updateIssueStatus(issueId, newStatus, note, actor, resolutionFiles = []) {
    if (!actor?.id) throw new Error('Authentication required');

    for (const file of resolutionFiles) {
      const err = validateImageFile(file);
      if (err) throw new Error(err);
    }

    if (!isSupabaseConfigured) {
      const images = [];
      for (const file of resolutionFiles.slice(0, 3)) {
        images.push(await fileToDataUrl(file));
      }
      const prefix = actor.role === 'admin' ? '/api/console' : '/api/gov';
      return apiFetch(`${prefix}/issues/${encodeURIComponent(issueId)}/status`, {
        method: 'POST',
        body: { status: newStatus, note, images },
      });
    }

    const { data, error } = await supabase.rpc('update_issue_status', {
      p_issue_id: issueId,
      p_new_status: newStatus,
      p_note: note || '',
    });
    if (error) throw new Error(error.message);

    for (const file of resolutionFiles) {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `${actor.id}/${issueId}/res-${uuid()}.${ext}`;
      const { error: uploadErr } = await supabase.storage.from('issue-images').upload(path, file);
      if (!uploadErr) {
        await supabase.from('issue_images').insert({
          issue_id: issueId,
          storage_path: path,
          image_type: 'resolution',
          uploaded_by: actor.id,
        });
      }
    }

    return data;
  },

  async citizenReviewResolution(issueId, action, note, actor, evidenceFiles = []) {
    if (!actor?.id) throw new Error('Authentication required');
    if (!['confirm', 'reopen'].includes(action)) {
      throw new Error('Action must be confirm or reopen');
    }

    const cleanNote = String(note || '').trim();
    if (action === 'reopen' && cleanNote.length < 6) {
      throw new Error('Please explain why the issue still needs work (at least 6 characters).');
    }

    for (const file of evidenceFiles) {
      const err = validateImageFile(file);
      if (err) throw new Error(err);
    }

    if (!isSupabaseConfigured) {
      const images = [];
      for (const file of evidenceFiles.slice(0, 2)) {
        images.push(await fileToDataUrl(file));
      }
      return apiFetch(`/api/issues/${encodeURIComponent(issueId)}/review`, {
        method: 'POST',
        body: { action, note: cleanNote, images },
      });
    }

    const { data, error } = await supabase.rpc('citizen_review_resolution', {
      p_issue_id: issueId,
      p_action: action,
      p_note: cleanNote,
    });
    if (error) throw new Error(error.message);

    for (const file of evidenceFiles) {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `${actor.id}/${issueId}/reopen-${uuid()}.${ext}`;
      const { error: uploadErr } = await supabase.storage.from('issue-images').upload(path, file);
      if (!uploadErr) {
        await supabase.from('issue_images').insert({
          issue_id: issueId,
          storage_path: path,
          image_type: 'report',
          uploaded_by: actor.id,
        });
      }
    }

    return data;
  },

  async flagDuplicate(issueId, duplicateOfId, note, actor) {
    if (!isSupabaseConfigured) {
      return apiFetch(`/api/issues/${encodeURIComponent(issueId)}/duplicate`, {
        method: 'POST',
        body: { duplicateOfId, note },
      });
    }

    if (actor?.role === 'admin') {
      await supabase.from('issues').update({ duplicate_of: duplicateOfId || null }).eq('id', issueId);
      return this.updateIssueStatus(issueId, 'duplicate', note || 'Marked as duplicate report', actor);
    }
    throw new Error('Flag recorded for review.');
  },

  async getPlatformStats() {
    if (!isSupabaseConfigured) {
      return apiFetch('/api/public/stats');
    }

    const issues = await this.listIssues();
    const totalReports = issues.length;
    const inProgress = issues.filter((i) =>
      ['assigned', 'in_progress', 'under_review', 'reopened'].includes(i.status)
    ).length;
    const resolved = issues.filter((i) => ['resolved', 'closed'].includes(i.status)).length;

    const { count } = await supabase
      .from('public_profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'authority');

    return { totalReports, inProgress, resolved, verifiedAuthorities: count ?? 0 };
  },
};
