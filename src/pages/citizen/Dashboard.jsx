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

export function CitizenDashboard() {
  const { profile } = useAuth();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!profile?.id) return;
    if (!silent) setLoading(true);
    try {
      const rows = await issueService.listIssues(
        { createdBy: profile.id, sortBy: 'newest' },
        profile.id
      );
      setIssues(rows);
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeRefresh(() => load({ silent: true }));

  if (loading) return <Loader label="Loading your reports..." />;

  const totalSubmitted = issues.length;
  const pending = issues.filter((i) => ['submitted', 'under_review'].includes(i.status)).length;
  const inProgress = issues.filter((i) => ['assigned', 'in_progress', 'reopened'].includes(i.status)).length;
  const resolved = issues.filter((i) => ['resolved', 'closed'].includes(i.status)).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-semibold text-[#172033]">
            Welcome back, {profile?.full_name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track your civic submissions, community support, and status progress.
          </p>
        </div>

        <Link to={ROUTES.REPORT}>
          <Button>
            <PlusCircle className="h-4 w-4" />
            Report New Issue
          </Button>
        </Link>
      </div>

      {/* 4 Required Citizen Dashboard Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: 'Total Submitted', value: totalSubmitted },
          { label: 'Pending Review', value: pending },
          { label: 'In Progress', value: inProgress },
          { label: 'Resolved / Closed', value: resolved },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
          >
            <p className="text-xs font-medium text-slate-500">{card.label}</p>
            <p className="mt-2 text-2xl font-semibold text-[#172033]">{card.value}</p>
          </div>
        ))}
      </div>

      <div>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#172033]">Your Recent Reports</h2>
          <Link to="/dashboard/reports" className="text-xs font-semibold text-[#16865C] hover:underline">
            View all →
          </Link>
        </div>

        {issues.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500">
            You haven&apos;t submitted any civic reports yet.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
            {issues.slice(0, 4).map((issue) => (
              <IssueCard key={issue.id} issue={issue} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
