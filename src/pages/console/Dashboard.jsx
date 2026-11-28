import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';
import { IssueStatus } from '../../components/issues/IssueStatus';
import { useRealtimeRefresh } from '../../hooks/useRealtime';
import { adminService } from '../../services/adminService';
import { issueService } from '../../services/issueService';
import { ROUTES } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatDate';

export function ConsoleDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [pendingApps, setPendingApps] = useState([]);
  const [unassigned, setUnassigned] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [an, apps, issues, logs] = await Promise.all([
        adminService.getAnalyticsData(),
        adminService.listAuthorityApplications(),
        issueService.listIssues({ sortBy: 'newest' }),
        adminService.getAuditLogs(),
      ]);
      setAnalytics(an);
      setPendingApps(apps.filter((a) => a.verification_status === 'pending'));
      setUnassigned(
        issues.filter(
          (i) => !i.assigned_authority && ['submitted', 'under_review', 'reopened'].includes(i.status)
        )
      );
      setRecentLogs(logs.slice(0, 5));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeRefresh(() => load({ silent: true }));

  if (loading) return <Loader label="Loading overview..." />;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <h1 className="text-2xl font-semibold text-[#172033]">Platform Overview</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage private official accounts, assign civic reports, and review immutable audit logs.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: 'Total Reports', value: analytics?.totals.issues ?? 0 },
          { label: 'Registered Users', value: analytics?.totals.users ?? 0 },
          { label: 'Active Officials', value: analytics?.totals.authorities ?? 0 },
          { label: 'Resolution Rate', value: `${analytics?.totals.resolvedRate ?? 0}%` },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
          >
            <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
            <p className="mt-2 text-2xl font-semibold text-[#172033]">{kpi.value}</p>
          </div>
        ))}
      </div>

      {pendingApps.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 text-amber-700" />
            <div>
              <p className="text-sm font-semibold text-[#172033]">
                {pendingApps.length} pending review {pendingApps.length === 1 ? 'item' : 'items'}
              </p>
            </div>
          </div>
          <Link to={`${ROUTES.CONSOLE}/verification`}>
            <Button size="sm">
              Review Queue
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#172033]">Unassigned Reports Queue</h2>
            <Link
              to={`${ROUTES.CONSOLE}/issues`}
              className="text-xs font-semibold text-[#16865C] hover:underline"
            >
              Manage all →
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {unassigned.length === 0 ? (
              <p className="text-sm text-slate-500">All incoming issues are assigned or closed.</p>
            ) : (
              unassigned.slice(0, 4).map((issue) => (
                <div key={issue.id} className="rounded-xl bg-[#F5F5F7] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {issue.tracking_number}
                    </span>
                    <IssueStatus status={issue.status} />
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#172033]">{issue.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{issue.jurisdiction?.name}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#172033]">Recent Audit Events</h2>
            <Link
              to={`${ROUTES.CONSOLE}/audit-logs`}
              className="text-xs font-semibold text-[#16865C] hover:underline"
            >
              Full log →
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {recentLogs.length === 0 ? (
              <p className="text-sm text-slate-500">No administrative actions logged yet.</p>
            ) : (
              recentLogs.map((log) => (
                <div key={log.id} className="rounded-xl bg-[#F5F5F7] p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-[#172033]">{log.action}</span>
                    <span className="text-slate-400">{formatDateTime(log.created_at)}</span>
                  </div>
                  <p className="mt-1 text-slate-500">
                    Actor: {log.actor?.full_name || 'System'} • Target: {log.target_type}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
