import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';
import { IssueStatus } from '../../components/issues/IssueStatus';
import { useAuth } from '../../hooks/useAuth';
import { useRealtimeRefresh } from '../../hooks/useRealtime';
import { adminService } from '../../services/adminService';
import { issueService } from '../../services/issueService';
import { formatDateTime } from '../../utils/formatDate';

export function Moderation() {
  const { profile } = useAuth();
  const [comments, setComments] = useState([]);
  const [flaggedIssues, setFlaggedIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [allComments, allIssues] = await Promise.all([
        adminService.listAllComments(),
        issueService.listIssues({}, profile?.id),
      ]);
      setComments(allComments);
      setFlaggedIssues(
        allIssues.filter((i) => ['duplicate', 'rejected', 'reopened'].includes(i.status))
      );
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeRefresh(() => load({ silent: true }));

  const handleToggleComment = async (comment) => {
    try {
      await issueService.moderateComment(comment.id, !comment.is_hidden, profile);
      toast.success(comment.is_hidden ? 'Comment restored' : 'Comment hidden');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <Loader label="Loading moderation queues..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#172033]">Reports & Moderation</h1>
        <p className="text-sm text-slate-500">
          Investigate spam, duplicate reports, and community comments across the platform.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
        <h2 className="text-base font-semibold text-[#172033]">
          Community Comments Moderation ({comments.length})
        </h2>

        {comments.length === 0 ? (
          <p className="text-sm text-slate-500">No community comments posted yet.</p>
        ) : (
          <div className="space-y-3">
            {comments.map((c) => (
              <div
                key={c.id}
                className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border p-4 ${
                  c.is_hidden ? 'border-amber-200 bg-amber-50/60' : 'border-slate-200/70 bg-[#F5F5F7]'
                }`}
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#172033]">{c.author?.full_name}</span>
                    {c.issue && (
                      <Link
                        to={`/issues/${c.issue.id}`}
                        className="font-mono text-[#16865C] hover:underline"
                      >
                        {c.issue.tracking_number}
                      </Link>
                    )}
                    <span className="text-slate-400">{formatDateTime(c.created_at)}</span>
                    {c.is_hidden && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                        Hidden
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-700">{c.content}</p>
                </div>

                <Button variant="outline" size="sm" onClick={() => handleToggleComment(c)}>
                  {c.is_hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  {c.is_hidden ? 'Restore' : 'Hide'}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-3">
        <h2 className="text-base font-semibold text-[#172033]">
          Duplicate, Rejected & Reopened Reports ({flaggedIssues.length})
        </h2>
        {flaggedIssues.length === 0 ? (
          <p className="text-sm text-slate-500">No duplicate, rejected, or reopened reports.</p>
        ) : (
          flaggedIssues.map((i) => (
            <div key={i.id} className="flex items-center justify-between rounded-xl bg-[#F5F5F7] p-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold">{i.tracking_number}</span>
                  <IssueStatus status={i.status} />
                </div>
                <p className="mt-1 text-sm font-medium text-[#172033]">{i.title}</p>
              </div>
              <Link to={`/issues/${i.id}`}>
                <Button size="sm" variant="outline">
                  Inspect
                </Button>
              </Link>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
