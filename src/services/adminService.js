import { apiFetch } from '../lib/demoStore';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { issueService } from './issueService';

export const adminService = {
  async listUsers() {
    if (!isSupabaseConfigured) {
      return apiFetch('/api/console/users');
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*, jurisdiction:jurisdictions(*)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data || [];
  },

  async createGovAccount(payload) {
    if (!isSupabaseConfigured) {
      return apiFetch('/api/console/gov-users', {
        method: 'POST',
        body: payload,
      });
    }
    throw new Error('Create authority accounts via Supabase Dashboard or Verification review.');
  },

  async updateUser(userId, updates) {
    if (!isSupabaseConfigured) {
      return apiFetch(`/api/console/users/${encodeURIComponent(userId)}`, {
        method: 'PATCH',
        body: updates,
      });
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select('*, jurisdiction:jurisdictions(*)')
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async listAuthorityApplications() {
    if (!isSupabaseConfigured) {
      return apiFetch('/api/console/applications');
    }

    const { data, error } = await supabase
      .from('authority_applications')
      .select('*, applicant:profiles!authority_applications_user_id_fkey(*), jurisdiction:jurisdictions(*)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data || [];
  },

  async reviewApplication(applicationId, decision, note) {
    if (!['approved', 'rejected'].includes(decision)) {
      throw new Error('Decision must be approved or rejected');
    }

    if (!isSupabaseConfigured) {
      return apiFetch(`/api/console/applications/${encodeURIComponent(applicationId)}/review`, {
        method: 'POST',
        body: { decision, note },
      });
    }

    const { data, error } = await supabase.rpc('review_authority_application', {
      p_application_id: applicationId,
      p_decision: decision,
      p_note: note || '',
    });
    if (error) throw new Error(error.message);
    return data;
  },

  async assignIssue(issueId, authorityId, note) {
    if (!isSupabaseConfigured) {
      return apiFetch(`/api/console/issues/${encodeURIComponent(issueId)}/assign`, {
        method: 'POST',
        body: { authorityId, note },
      });
    }

    const { data, error } = await supabase.rpc('assign_issue_to_authority', {
      p_issue_id: issueId,
      p_authority_id: authorityId,
      p_note: note || '',
    });
    if (error) throw new Error(error.message);
    return data;
  },

  async createCategory(payload) {
    if (!isSupabaseConfigured) {
      return apiFetch('/api/console/categories', {
        method: 'POST',
        body: payload,
      });
    }

    const { data, error } = await supabase
      .from('issue_categories')
      .insert({
        name: payload.name.trim(),
        description: payload.description.trim(),
        icon: payload.icon.trim() || 'AlertCircle',
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async toggleCategory(categoryId, isActive) {
    if (!isSupabaseConfigured) {
      return apiFetch(`/api/console/categories/${encodeURIComponent(categoryId)}`, {
        method: 'PATCH',
        body: { isActive },
      });
    }

    const { data, error } = await supabase
      .from('issue_categories')
      .update({ is_active: isActive })
      .eq('id', categoryId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async createJurisdiction(payload) {
    if (!isSupabaseConfigured) {
      return apiFetch('/api/console/jurisdictions', {
        method: 'POST',
        body: payload,
      });
    }

    const { data, error } = await supabase
      .from('jurisdictions')
      .insert({
        name: payload.name.trim(),
        type: payload.type,
        parent_id: payload.parentId || null,
        state_code: payload.stateCode.trim().toUpperCase(),
        district_code: payload.districtCode?.trim() || null,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async listAllComments() {
    if (!isSupabaseConfigured) {
      return apiFetch('/api/console/comments');
    }

    const [{ data: comments, error }, { data: pubProfiles }] = await Promise.all([
      supabase
        .from('issue_comments')
        .select('*, issue:issues(id, tracking_number, title)')
        .order('created_at', { ascending: false }),
      supabase.from('public_profiles').select('*'),
    ]);
    if (error) throw new Error(error.message);
    const profMap = new Map((pubProfiles || []).map((p) => [p.id, p]));
    return (comments || []).map((c) => ({
      ...c,
      author: profMap.get(c.user_id) || { full_name: 'Citizen' },
    }));
  },

  async getAuditLogs() {
    if (!isSupabaseConfigured) {
      return apiFetch('/api/console/audit-logs');
    }

    const [{ data: logs, error }, { data: pubProfiles }] = await Promise.all([
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('public_profiles').select('*'),
    ]);
    if (error) throw new Error(error.message);
    const profMap = new Map((pubProfiles || []).map((p) => [p.id, p]));
    return (logs || []).map((l) => ({
      ...l,
      actor: profMap.get(l.actor_id) || null,
    }));
  },

  async getAnalyticsData() {
    if (!isSupabaseConfigured) {
      return apiFetch('/api/console/analytics');
    }

    const [issues, categories, users, applications] = await Promise.all([
      issueService.listIssues(),
      issueService.listCategories({ includeInactive: true }),
      this.listUsers(),
      this.listAuthorityApplications(),
    ]);

    const statusCounts = {};
    const categoryCounts = {};
    const stateCounts = {};

    for (const issue of issues) {
      statusCounts[issue.status] = (statusCounts[issue.status] || 0) + 1;
      const catName = issue.category?.name || 'Uncategorized';
      categoryCounts[catName] = (categoryCounts[catName] || 0) + 1;
      const state = issue.state_code || 'IN';
      stateCounts[state] = (stateCounts[state] || 0) + 1;
    }

    const byStatus = Object.entries(statusCounts).map(([status, count]) => ({
      status: status.replace('_', ' '),
      count,
    }));

    const byCategory = categories.map((cat) => ({
      name: cat.name,
      count: categoryCounts[cat.name] || 0,
    }));

    const byState = Object.entries(stateCounts)
      .map(([state, count]) => ({ state, count }))
      .sort((a, b) => b.count - a.count);

    const dayBuckets = new Map();
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 86400 * 1000);
      const key = d.toISOString().slice(5, 10);
      dayBuckets.set(key, { date: key, submitted: 0, resolved: 0 });
    }
    for (const issue of issues) {
      const createdKey = issue.created_at?.slice(5, 10);
      if (dayBuckets.has(createdKey)) dayBuckets.get(createdKey).submitted += 1;
      if (['resolved', 'closed'].includes(issue.status)) {
        const updatedKey = issue.updated_at?.slice(5, 10);
        if (dayBuckets.has(updatedKey)) dayBuckets.get(updatedKey).resolved += 1;
      }
    }

    return {
      totals: {
        issues: issues.length,
        users: users.length,
        authorities: users.filter((u) => u.role === 'authority').length,
        pendingVerifications: applications.filter((a) => a.verification_status === 'pending').length,
        resolvedRate: issues.length
          ? Math.round(
              (issues.filter((i) => ['resolved', 'closed'].includes(i.status)).length /
                issues.length) *
                100
            )
          : 0,
      },
      byStatus,
      byCategory,
      byState,
      trend: Array.from(dayBuckets.values()),
    };
  },
};
