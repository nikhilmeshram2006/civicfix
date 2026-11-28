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
import { formatDateTime } from '../../utils/formatDate';

export function AssignedIssues() {
  const { profile } = useAuth();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!profile?.id) return;
    if (!silent) setLoading(true);
    try {
      const rows = await authorityService.getAssignedIssues(profile.id);
      setIssues(rows);
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeRefresh(() => load({ silent: true }));

  if (loading) return <Loader label="Loading assigned reports..." />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-[#172033]">Assigned Reports</h1>
        <p className="text-sm text-slate-500">
          Civic issues officially assigned to your authority queue.
        </p>
      </div>

      {issues.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-500">
          No reports are currently assigned to you.
        </div>
      ) : (
        <div className="space-y-3">
          {issues.map((issue) => (
            <div
              key={issue.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-500">
                    {issue.tracking_number}
                  </span>
                  <IssueStatus status={issue.status} />
                  <PriorityBadge priority={issue.priority} />
                </div>
                <h3 className="text-base font-semibold text-[#172033]">{issue.title}</h3>
                <p className="text-xs text-slate-500">
                  {issue.address} • {formatDateTime(issue.created_at)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link to={`/issues/${issue.id}`}>
                  <Button variant="outline" size="sm">
                    Public View
                  </Button>
                </Link>
                <Link to={`${ROUTES.AUTHORITY}/issues/${issue.id}`}>
                  <Button size="sm">
                    Manage
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
