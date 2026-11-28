import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader } from '../../components/common/Loader';
import { IssueCard } from '../../components/issues/IssueCard';
import { useAuth } from '../../hooks/useAuth';
import { useRealtimeRefresh } from '../../hooks/useRealtime';
import { issueService } from '../../services/issueService';

export function SavedReports() {
  const { profile } = useAuth();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!profile?.id) return;
    if (!silent) setLoading(true);
    try {
      const rows = await issueService.listSavedIssues(profile.id);
      setIssues(rows);
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeRefresh(() => load({ silent: true }));

  const handleVote = async (issueId) => {
    try {
      await issueService.toggleVote(issueId, profile.id);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <Loader label="Loading saved reports..." />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-[#172033]">Saved Reports</h1>
        <p className="text-sm text-slate-500">
          Reports you bookmarked to follow community updates and resolution progress.
        </p>
      </div>

      {issues.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-500">
          No saved reports yet. Open any public issue and click &ldquo;Save Report&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {issues.map((issue) => (
            <IssueCard key={issue.id} issue={issue} onVote={handleVote} />
          ))}
        </div>
      )}
    </div>
  );
}
