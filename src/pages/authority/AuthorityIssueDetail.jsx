import { useCallback, useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Eye, EyeOff, ImagePlus, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';
import { IssueStatus, PriorityBadge } from '../../components/issues/IssueStatus';
import { IssueTimeline } from '../../components/issues/IssueTimeline';
import { useAuth } from '../../hooks/useAuth';
import { useRealtimeRefresh } from '../../hooks/useRealtime';
import { issueService } from '../../services/issueService';
import { ISSUE_STATUS_LIST, ROUTES } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatDate';
import { statusUpdateSchema, validateImageFile } from '../../utils/validators';

export function AuthorityIssueDetail() {
  const { id } = useParams();
  const { profile } = useAuth();
  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resFiles, setResFiles] = useState([]);
  const [resPreviews, setResPreviews] = useState([]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(statusUpdateSchema),
    defaultValues: { status: 'in_progress', note: '' },
  });

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const data = await issueService.getIssueById(id, profile);
      setIssue(data);
      if (!silent) reset({ status: data.status, note: '' });
    } catch (err) {
      if (!silent) toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, profile, reset]);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeRefresh(() => load({ silent: true }));

  const handleFiles = (e) => {
    const selected = Array.from(e.target.files || []);
    const valid = [];
    for (const file of selected) {
      const err = validateImageFile(file);
      if (err) toast.error(err);
      else valid.push(file);
    }
    const next = [...resFiles, ...valid].slice(0, 3);
    setResFiles(next);
    setResPreviews(next.map((f) => URL.createObjectURL(f)));
  };

  const onUpdateStatus = async (values) => {
    try {
      await issueService.updateIssueStatus(issue.id, values.status, values.note, profile, resFiles);
      setResFiles([]);
      setResPreviews([]);
      toast.success('Official progress update published');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleModerate = async (commentId, isHidden) => {
    try {
      await issueService.moderateComment(commentId, !isHidden, profile);
      toast.success(isHidden ? 'Comment restored' : 'Comment hidden');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <Loader label="Loading report details..." />;
  if (!issue) return null;

  const isAssignedToMe = issue.activeAssignment?.authority_id === profile?.id;

  return (
    <div className="space-y-6">
      <Link
        to={`${ROUTES.AUTHORITY}/assigned`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-[#172033]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Assigned Reports
      </Link>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold text-slate-500">
            {issue.tracking_number}
          </span>
          <IssueStatus status={issue.status} size="md" />
          <PriorityBadge priority={issue.priority} />
        </div>
        <h1 className="text-2xl font-semibold text-[#172033]">{issue.title}</h1>
        <p className="text-sm text-slate-600">{issue.description}</p>
        <p className="text-xs text-slate-500">Location: {issue.address}</p>
      </div>

      {/* Status Update & Resolution Evidence Form */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-[#172033]">
          Update Status & Upload Resolution Evidence
        </h2>
        {!isAssignedToMe ? (
          <p className="mt-2 text-sm text-amber-700">
            You can update status only on reports assigned directly to you.
          </p>
        ) : (
          <form onSubmit={handleSubmit(onUpdateStatus)} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600">New Status</label>
                <select
                  {...register('status')}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
                >
                  {ISSUE_STATUS_LIST.filter((s) =>
                    ['under_review', 'in_progress', 'resolved', 'closed', 'reopened'].includes(
                      s.value
                    )
                  ).map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600">
                Official Progress Note (shown publicly on timeline)
              </label>
              <textarea
                rows={3}
                placeholder="Describe field work completed, contractor schedule, or verification notes..."
                {...register('note')}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] p-3 text-sm"
              />
              {errors.note && <p className="mt-1 text-xs text-red-600">{errors.note.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600">
                Resolution Evidence Photos (JPEG/PNG/WebP, max 5 MB)
              </label>
              <label className="mt-1.5 flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-[#F5F5F7] px-4 py-3 text-sm hover:border-[#16865C]">
                <ImagePlus className="h-4 w-4 text-[#16865C]" />
                <span>Attach after-repair photographs</span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFiles}
                  className="hidden"
                />
              </label>
              {resPreviews.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-3">
                  {resPreviews.map((src, idx) => (
                    <div key={src} className="relative overflow-hidden rounded-xl border border-slate-200">
                      <img src={src} alt="Resolution evidence" className="h-24 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => {
                          const next = resFiles.filter((_, i) => i !== idx);
                          setResFiles(next);
                          setResPreviews(next.map((f) => URL.createObjectURL(f)));
                        }}
                        className="absolute right-1 top-1 rounded bg-white/90 p-1 text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Button type="submit" loading={isSubmitting}>
              Publish Official Update
            </Button>
          </form>
        )}
      </div>

      {/* Timeline & Comment Moderation */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <h2 className="mb-4 text-lg font-semibold text-[#172033]">Status History</h2>
        <IssueTimeline history={issue.history} />
      </div>

      {isAssignedToMe && issue.comments?.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-3">
          <h2 className="text-lg font-semibold text-[#172033]">Moderate Report Comments</h2>
          {issue.comments.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F5F5F7] p-3.5 text-sm"
            >
              <div>
                <p className="text-xs font-semibold text-[#172033]">
                  {c.author?.full_name} • {formatDateTime(c.created_at)}
                </p>
                <p className="mt-1 text-slate-700">{c.content}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleModerate(c.id, c.is_hidden)}
              >
                {c.is_hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {c.is_hidden ? 'Restore' : 'Hide'}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
