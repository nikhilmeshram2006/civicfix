import { apiFetch, uuid } from '../lib/demoStore';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { validateDocumentFile } from '../utils/validators';
import { issueService } from './issueService';

export const authorityService = {
  async submitApplication(payload, documentFile, user) {
    if (!user?.id) throw new Error('Authentication required');
    const docError = validateDocumentFile(documentFile);
    if (docError) throw new Error(docError);

    if (!isSupabaseConfigured) {
      throw new Error('Official accounts are provisioned privately by platform moderators.');
    }

    const ext = documentFile.name.split('.').pop() || 'pdf';
    const path = `${user.id}/${uuid()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('verification-docs')
      .upload(path, documentFile);
    if (uploadError) throw new Error(uploadError.message);

    const { data, error } = await supabase
      .from('authority_applications')
      .insert({
        user_id: user.id,
        organization_name: payload.organizationName.trim(),
        designation: payload.designation.trim(),
        official_email: payload.officialEmail.trim(),
        jurisdiction_id: payload.jurisdictionId,
        document_path: path,
        verification_status: 'pending',
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  },

  async getMyApplications(userId) {
    if (!userId || !isSupabaseConfigured) return [];
    const { data, error } = await supabase
      .from('authority_applications')
      .select('*, jurisdiction:jurisdictions(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data || [];
  },

  async getAssignedIssues(authorityId) {
    if (!authorityId) return [];
    if (!isSupabaseConfigured) {
      return apiFetch('/api/gov/assigned');
    }
    const allIssues = await issueService.listIssues({}, authorityId);
    return allIssues.filter((i) => i.assigned_authority?.id === authorityId);
  },

  async getJurisdictionIssues(jurisdictionId, currentUserId) {
    if (!jurisdictionId) return [];
    if (!isSupabaseConfigured) {
      return apiFetch('/api/gov/jurisdiction');
    }
    return issueService.listIssues({ jurisdictionId }, currentUserId);
  },

  async getAuthorityUpdates(authorityId) {
    if (!authorityId) return [];
    if (!isSupabaseConfigured) {
      return apiFetch('/api/gov/updates');
    }

    const { data, error } = await supabase
      .from('issue_status_history')
      .select('*, issue:issues(id, tracking_number, title, status)')
      .eq('changed_by', authorityId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data || [];
  },
};
