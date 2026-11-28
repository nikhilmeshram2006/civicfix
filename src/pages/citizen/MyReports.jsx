import { useCallback, useEffect, useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';
import { IssueCard } from '../../components/issues/IssueCard';
import { useAuth } from '../../hooks/useAuth';
import { useRealtimeRefresh } from '../../hooks/useRealtime';
import { issueService } from '../../services/issueService';
import { ROUTES } from '../../utils/constants';

export function MyReports() {
  const { profile } = useAuth();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!profile?.id) return;
    if (!silent) setLoading(true);
    try {
      const rows = await issueService.listIssues({ createdBy: profile.id }, profile.id);
      setIssues(rows);
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeRefresh(() => load({ silent: true }));

  if (loading) return <Loader label="Loading your submitted reports..." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#172033]">My Reports</h1>
          <p className="text-sm text-slate-500">
            All civic problems you have submitted across India.
          </p>
        </div>
        <Link to={ROUTES.REPORT}>
          <Button size="sm">
            <PlusCircle className="h-4 w-4" />
            New Report
          </Button>
        </Link>
      </div>

      {issues.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-500">
          No reports submitted yet. Click &ldquo;New Report&rdquo; to report a local problem.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {issues.map((issue) => (
            <IssueCard key={issue.id} issue={issue} />
          ))}
        </div>
      )}
    </div>
  );
}
