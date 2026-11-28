import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';
import { IssueStatus, PriorityBadge } from '../../components/issues/IssueStatus';
import { useAuth } from '../../hooks/useAuth';
import { useRealtimeRefresh } from '../../hooks/useRealtime';
import { adminService } from '../../services/adminService';
import { issueService } from '../../services/issueService';
import { ISSUE_STATUS_LIST } from '../../utils/constants';

export function IssueManagement() {
  const { profile } = useAuth();
  const [issues, setIssues] = useState([]);
  const [authorities, setAuthorities] = useState([]);
  const [selectedAuthority, setSelectedAuthority] = useState({});
  const [selectedStatus, setSelectedStatus] = useState({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [issueRows, users] = await Promise.all([
        issueService.listIssues({ sortBy: 'newest' }, profile?.id),
        adminService.listUsers(),
      ]);
      setIssues(issueRows);
      setAuthorities(users.filter((u) => u.role === 'authority' && u.is_active));
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeRefresh(() => load({ silent: true }));

  const handleAssign = async (issueId) => {
    const authId = selectedAuthority[issueId];
    if (!authId) {
      toast.error('Please select an active official first.');
      return;
    }
    try {
      await adminService.assignIssue(issueId, authId, 'Assigned by Platform Moderator', profile.id);
      toast.success('Issue assigned');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleStatusUpdate = async (issueId) => {
    const nextStatus = selectedStatus[issueId];
    if (!nextStatus) return;
    try {
      await issueService.updateIssueStatus(
        issueId,
        nextStatus,
        'Administrative status update',
        profile
      );
      toast.success('Status updated');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <Loader label="Loading issue management queue..." />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-[#172033]">Issue Management</h1>
        <p className="text-sm text-slate-500">
          Assign submitted civic reports to authorized officials and oversee lifecycle status.
        </p>
      </div>

      <div className="space-y-4">
        {issues.map((issue) => (
          <div
            key={issue.id}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-500">
                    {issue.tracking_number}
                  </span>
                  <IssueStatus status={issue.status} />
                  <PriorityBadge priority={issue.priority} />
                </div>
                <Link
                  to={`/issues/${issue.id}`}
                  className="block text-base font-semibold text-[#172033] hover:text-[#16865C]"
                >
                  {issue.title}
                </Link>
                <p className="text-xs text-slate-500">
                  {issue.jurisdiction?.name || 'Unmapped'} • {issue.address}
                </p>
                {issue.assigned_authority && (
                  <p className="text-xs font-medium text-[#16865C]">
                    Currently assigned to: {issue.assigned_authority.full_name}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 md:grid-cols-2">
              <div className="flex items-center gap-2">
                <select
                  value={selectedAuthority[issue.id] ?? issue.assigned_authority?.id ?? ''}
                  onChange={(e) =>
                    setSelectedAuthority((p) => ({ ...p, [issue.id]: e.target.value }))
                  }
                  className="h-9 flex-1 rounded-xl border border-slate-200 bg-[#F5F5F7] px-2.5 text-xs"
                >
                  <option value="">Assign authorized official...</option>
                  {authorities.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.full_name}
                    </option>
                  ))}
                </select>
                <Button size="sm" variant="secondary" onClick={() => handleAssign(issue.id)}>
                  Assign
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={selectedStatus[issue.id] ?? issue.status}
                  onChange={(e) =>
                    setSelectedStatus((p) => ({ ...p, [issue.id]: e.target.value }))
                  }
                  className="h-9 flex-1 rounded-xl border border-slate-200 bg-[#F5F5F7] px-2.5 text-xs"
                >
                  {ISSUE_STATUS_LIST.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <Button size="sm" variant="outline" onClick={() => handleStatusUpdate(issue.id)}>
                  Update
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
