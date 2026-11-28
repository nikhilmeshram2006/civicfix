import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader } from '../../components/common/Loader';
import { IssueStatus } from '../../components/issues/IssueStatus';
import { useAuth } from '../../hooks/useAuth';
import { useRealtimeRefresh } from '../../hooks/useRealtime';
import { authorityService } from '../../services/authorityService';
import { ROUTES } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatDate';

export function ProgressUpdates() {
  const { profile } = useAuth();
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!profile?.id) return;
    if (!silent) setLoading(true);
    try {
      const rows = await authorityService.getAuthorityUpdates(profile.id);
      setUpdates(rows);
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeRefresh(() => load({ silent: true }));

  if (loading) return <Loader label="Loading your progress logs..." />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-[#172033]">Progress Updates Log</h1>
        <p className="text-sm text-slate-500">
          Every official status transition and note you have published.
        </p>
      </div>

      {updates.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-500">
          You have not published any status updates yet.
        </div>
      ) : (
        <div className="space-y-3">
          {updates.map((u) => (
            <div
              key={u.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-500">
                    {u.issue?.tracking_number || 'Issue'}
                  </span>
                  <IssueStatus status={u.new_status} />
                </div>
                <span className="text-xs text-slate-400">{formatDateTime(u.created_at)}</span>
              </div>
              {u.issue && (
                <Link
                  to={`${ROUTES.AUTHORITY}/issues/${u.issue.id}`}
                  className="block text-sm font-semibold text-[#172033] hover:text-[#16865C]"
                >
                  {u.issue.title}
                </Link>
              )}
              <p className="text-sm text-slate-600">{u.note}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
