import { useCallback, useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';
import { IssueStatus, PriorityBadge } from '../../components/issues/IssueStatus';
import { useAuth } from '../../hooks/useAuth';
import { useRealtimeRefresh } from '../../hooks/useRealtime';
import { authorityService } from '../../services/authorityService';
import { ROUTES } from '../../utils/constants';
import { formatRelativeTime } from '../../utils/formatDate';

export function AuthorityDashboard() {
  const { profile } = useAuth();
  const [assigned, setAssigned] = useState([]);
  const [jurisdictionIssues, setJurisdictionIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!profile?.id) return;
    if (!silent) setLoading(true);
    try {
      const [aRows, jRows] = await Promise.all([
        authorityService.getAssignedIssues(profile.id),
        profile.jurisdiction_id
          ? authorityService.getJurisdictionIssues(profile.jurisdiction_id, profile.id)
          : Promise.resolve([]),
      ]);
      setAssigned(aRows);
      setJurisdictionIssues(jRows);
    } finally {
      setLoading(false);
    }
  }, [profile?.id, profile?.jurisdiction_id]);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeRefresh(() => load({ silent: true }));

  if (loading) return <Loader label="Loading authority queue..." />;

  const activeAssigned = assigned.filter((i) => !['resolved', 'closed'].includes(i.status));
  const resolvedCount = assigned.filter((i) => ['resolved', 'closed'].includes(i.status)).length;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <h1 className="text-2xl font-semibold text-[#172033]">Authority Overview</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your assigned civic complaints, add official progress notes, and upload resolution
          evidence.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: 'Assigned to You', value: assigned.length },
          { label: 'Active Queue', value: activeAssigned.length },
          { label: 'Resolved by You', value: resolvedCount },
          { label: 'Jurisdiction Total', value: jurisdictionIssues.length },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
          >
            <p className="text-xs font-medium text-slate-500">{stat.label}</p>
            <p className="mt-2 text-2xl font-semibold text-[#172033]">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#172033]">Assigned Action Queue</h2>
          <Link to={`${ROUTES.AUTHORITY}/assigned`} className="text-xs font-semibold text-[#16865C] hover:underline">
            View all assigned →
          </Link>
        </div>

        <div className="mt-4 space-y-3">
          {assigned.length === 0 ? (
            <p className="text-sm text-slate-500">No reports assigned to you yet.</p>
          ) : (
            assigned.slice(0, 5).map((issue) => (
              <div
                key={issue.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F5F5F7] p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {issue.tracking_number}
                    </span>
                    <IssueStatus status={issue.status} />
                    <PriorityBadge priority={issue.priority} />
                  </div>
                  <p className="text-sm font-semibold text-[#172033]">{issue.title}</p>
                  <p className="text-xs text-slate-500">
                    {issue.address} • Updated {formatRelativeTime(issue.updated_at)}
                  </p>
                </div>

                <Link to={`${ROUTES.AUTHORITY}/issues/${issue.id}`}>
                  <Button size="sm" variant="secondary">
                    Update Progress
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
