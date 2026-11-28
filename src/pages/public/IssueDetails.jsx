import { useCallback, useEffect, useState } from 'react';
import {
  ArrowBigUp,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  CopyCheck,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  MapPin,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';
import { Modal } from '../../components/common/Modal';
import { BeforeAfterSlider } from '../../components/issues/BeforeAfterSlider';
import { IssueStatus, PriorityBadge } from '../../components/issues/IssueStatus';
import { IssueTimeline } from '../../components/issues/IssueTimeline';
import { ShareIssueButton } from '../../components/issues/ShareIssueButton';
import { IssueMap } from '../../components/maps/IssueMap';
import { useAuth } from '../../hooks/useAuth';
import { useRealtimeRefresh } from '../../hooks/useRealtime';
import { issueService } from '../../services/issueService';
import { formatDateTime } from '../../utils/formatDate';
import { ROUTES } from '../../utils/constants';
import { commentSchema, validateImageFile } from '../../utils/validators';

export function IssueDetails() {
  const { id } = useParams();
  const { profile } = useAuth();
  const navigate = useNavigate();

  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', address: '', description: '', priority: 'medium' });
  const [savingEdit, setSavingEdit] = useState(false);

  const [dupOpen, setDupOpen] = useState(false);
  const [dupTargetId, setDupTargetId] = useState('');
  const [dupNote, setDupNote] = useState('');
  const [otherIssues, setOtherIssues] = useState([]);

  const [evidenceMode, setEvidenceMode] = useState('compare');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmNote, setConfirmNote] = useState('');
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenNote, setReopenNote] = useState('');
  const [reopenFiles, setReopenFiles] = useState([]);
  const [reopenPreviews, setReopenPreviews] = useState([]);
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadIssue = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await issueService.getIssueById(id, profile || null);
      setIssue(data);
      setEditForm({
        title: data.title,
        address: data.address,
        description: data.description,
        priority: data.priority,
      });
    } catch (err) {
      if (!silent) setError(err.message || 'Unable to load issue');
    } finally {
      setLoading(false);
    }
  }, [id, profile]);

  useEffect(() => {
    loadIssue();
  }, [loadIssue]);

  useRealtimeRefresh(() => loadIssue({ silent: true }));

  const handleVote = async () => {
    if (!profile) {
      toast.info('Please sign in to support this report.');
      navigate(ROUTES.LOGIN);
      return;
    }
    try {
      await issueService.toggleVote(issue.id, profile.id);
      await loadIssue();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSave = async () => {
    if (!profile) {
      toast.info('Please sign in to save reports to your dashboard.');
      navigate(ROUTES.LOGIN);
      return;
    }
    try {
      const res = await issueService.toggleSave(issue.id, profile.id);
      toast.success(res.saved ? 'Saved to your dashboard' : 'Removed from saved reports');
      await loadIssue();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!profile) {
      toast.info('Sign in to comment on civic reports.');
      navigate(ROUTES.LOGIN);
      return;
    }
    const parsed = commentSchema.safeParse({ content: commentText });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Enter a valid comment');
      return;
    }
    setPostingComment(true);
    try {
      await issueService.addComment(issue.id, parsed.data.content, profile.id);
      setCommentText('');
      toast.success('Comment posted');
      await loadIssue();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPostingComment(false);
    }
  };

  const handleModerateComment = async (commentId, currentlyHidden) => {
    try {
      await issueService.moderateComment(commentId, !currentlyHidden, profile);
      toast.success(currentlyHidden ? 'Comment restored' : 'Comment hidden');
      await loadIssue();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      await issueService.updateOwnPendingIssue(issue.id, editForm, profile.id);
      toast.success('Report updated');
      setEditOpen(false);
      await loadIssue();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const openDuplicateModal = async () => {
    setDupOpen(true);
    try {
      const list = await issueService.listIssues({}, profile?.id || null);
      setOtherIssues(list.filter((item) => item.id !== issue.id));
    } catch {
      // ignore
    }
  };

  const handleFlagDuplicate = async (e) => {
    e.preventDefault();
    if (!profile) {
      navigate(ROUTES.LOGIN);
      return;
    }
    try {
      await issueService.flagDuplicate(issue.id, dupTargetId, dupNote, profile);
      toast.success(
        profile.role === 'admin'
          ? 'Issue marked as duplicate'
          : 'Duplicate report flagged for moderation review'
      );
      setDupOpen(false);
      await loadIssue();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleConfirmResolution = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await issueService.citizenReviewResolution(issue.id, 'confirm', confirmNote, profile);
      toast.success('Thank you! Resolution confirmed and report closed.');
      setConfirmOpen(false);
      setConfirmNote('');
      await loadIssue();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleReopenFiles = (e) => {
    const selected = Array.from(e.target.files || []);
    const valid = [];
    for (const file of selected) {
      const err = validateImageFile(file);
      if (err) toast.error(err);
      else valid.push(file);
    }
    const next = [...reopenFiles, ...valid].slice(0, 2);
    setReopenFiles(next);
    setReopenPreviews(next.map((f) => URL.createObjectURL(f)));
  };

  const handleReopenSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await issueService.citizenReviewResolution(
        issue.id,
        'reopen',
        reopenNote,
        profile,
        reopenFiles
      );
      toast.success('Report reopened and assigned team notified.');
      setReopenOpen(false);
      setReopenNote('');
      setReopenFiles([]);
      setReopenPreviews([]);
      await loadIssue();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <Loader fullScreen label="Loading civic report..." />;
  if (error || !issue) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="text-2xl font-semibold text-[#172033]">Report not available</h2>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
        <Link to={ROUTES.EXPLORE} className="mt-6 inline-block">
          <Button>Back to Explore</Button>
        </Link>
      </div>
    );
  }

  const canEditOwn = profile?.id === issue.created_by && issue.status === 'submitted';
  const isOriginalReporter = profile?.id === issue.created_by;
  const canConfirmOrReopen = isOriginalReporter && issue.status === 'resolved';
  const canReopenClosed = isOriginalReporter && issue.status === 'closed';
  const canModerateComments =
    profile?.role === 'admin' ||
    (profile?.role === 'authority' && issue.activeAssignment?.authority_id === profile.id);

  const reportImages = (issue.images || []).filter((img) => img.image_type !== 'resolution');
  const resolutionImages = (issue.images || []).filter((img) => img.image_type === 'resolution');
  const hasBeforeAfterPair = reportImages.length > 0 && resolutionImages.length > 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to={ROUTES.EXPLORE}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-[#172033]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Explore Reports
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-[#F5F5F7] px-2.5 py-1 font-mono text-xs font-semibold text-[#172033]">
                  {issue.tracking_number}
                </span>
                <IssueStatus status={issue.status} size="md" />
                <PriorityBadge priority={issue.priority} />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canEditOwn && (
                  <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                )}
                {canReopenClosed && (
                  <Button variant="outline" size="sm" onClick={() => setReopenOpen(true)}>
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reopen Issue
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={openDuplicateModal}>
                  <CopyCheck className="h-3.5 w-3.5" />
                  Flag Duplicate
                </Button>
              </div>
            </div>

            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#172033] sm:text-3xl">
              {issue.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <User className="h-3.5 w-3.5" />
                Reported by {issue.reporter?.full_name || 'Citizen'}
              </span>
              <span>Submitted {formatDateTime(issue.created_at)}</span>
              {issue.category?.name && (
                <span className="rounded-md bg-[#E8EDF4] px-2 py-0.5 font-medium text-[#172033]">
                  {issue.category.name}
                </span>
              )}
            </div>

            <div className="mt-5 flex items-start gap-2 rounded-xl bg-[#F5F5F7] p-3.5 text-sm text-[#172033]">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#16865C]" />
              <div>
                <p className="font-medium">{issue.address}</p>
                {issue.jurisdiction && (
                  <p className="mt-0.5 text-xs text-slate-500">
                    Jurisdiction: {issue.jurisdiction.name} ({issue.jurisdiction.state_code})
                  </p>
                )}
              </div>
            </div>

            <p className="mt-6 whitespace-pre-line text-base leading-relaxed text-slate-700">
              {issue.description}
            </p>

            {/* Support, Save & Share Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
              <Button
                variant={issue.has_voted ? 'primary' : 'secondary'}
                onClick={handleVote}
              >
                <ArrowBigUp className={`h-4 w-4 ${issue.has_voted ? 'fill-current' : ''}`} />
                Support ({issue.vote_count})
              </Button>
              <Button variant="outline" onClick={handleSave}>
                <Bookmark
                  className={`h-4 w-4 ${issue.has_saved ? 'fill-[#16865C] text-[#16865C]' : ''}`}
                />
                {issue.has_saved ? 'Saved' : 'Save Report'}
              </Button>
              <ShareIssueButton issue={issue} />
            </div>

            {/* Citizen Confirm / Reopen Resolution Banner */}
            {canConfirmOrReopen && (
              <div className="mt-6 rounded-2xl border border-[#16865C]/30 bg-[#DCECE3]/55 p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-[#172033]">
                      Verify Resolution on the Ground
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600">
                      This issue was marked Resolved. Confirm if the problem is fixed to close the
                      report, or reopen it if work is still incomplete.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" onClick={() => setConfirmOpen(true)}>
                      <CheckCircle2 className="h-4 w-4" />
                      Confirm Fix & Close
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setReopenOpen(true)}>
                      <RotateCcw className="h-4 w-4" />
                      Not Fixed — Reopen
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Evidence Gallery */}
          {(reportImages.length > 0 || resolutionImages.length > 0) && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[#172033]">Photographic Evidence</h2>
                {hasBeforeAfterPair && (
                  <div className="inline-flex rounded-xl border border-slate-200 bg-[#F5F5F7] p-1">
                    <button
                      type="button"
                      onClick={() => setEvidenceMode('compare')}
                      className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        evidenceMode === 'compare'
                          ? 'bg-white text-[#172033] shadow-2xs'
                          : 'text-slate-500 hover:text-[#172033]'
                      }`}
                    >
                      Before / After Compare
                    </button>
                    <button
                      type="button"
                      onClick={() => setEvidenceMode('grid')}
                      className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        evidenceMode === 'grid'
                          ? 'bg-white text-[#172033] shadow-2xs'
                          : 'text-slate-500 hover:text-[#172033]'
                      }`}
                    >
                      All Photos ({reportImages.length + resolutionImages.length})
                    </button>
                  </div>
                )}
              </div>

              {hasBeforeAfterPair && evidenceMode === 'compare' ? (
                <div className="mt-4">
                  <BeforeAfterSlider
                    beforeSrc={reportImages[0].url}
                    afterSrc={resolutionImages[resolutionImages.length - 1].url}
                  />
                </div>
              ) : (
                <>
                  {reportImages.length > 0 && (
                    <div className="mt-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Citizen Report Photos
                      </p>
                      <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {reportImages.map((img) => (
                          <img
                            key={img.id}
                            src={img.url}
                            alt="Citizen report evidence"
                            className="aspect-16/10 w-full rounded-xl border border-slate-200/70 object-cover"
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {resolutionImages.length > 0 && (
                    <div className="mt-6">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#16865C]">
                        Official Resolution Evidence
                      </p>
                      <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {resolutionImages.map((img) => (
                          <img
                            key={img.id}
                            src={img.url}
                            alt="Official resolution evidence"
                            className="aspect-16/10 w-full rounded-xl border-2 border-[#16865C]/40 object-cover"
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Permanent Activity Timeline */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="text-lg font-semibold text-[#172033]">
              Public Activity & Status Timeline
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Every status transition is permanently logged and cannot be silently overwritten.
            </p>
            <div className="mt-6">
              <IssueTimeline history={issue.history} />
            </div>
          </div>

          {/* Community Comments */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-[#172033]">
              <MessageSquare className="h-5 w-5 text-[#16865C]" />
              Community Updates & Comments ({issue.comments?.length || 0})
            </h2>

            <form onSubmit={handleCommentSubmit} className="mt-4 space-y-3">
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={
                  profile
                    ? 'Share helpful updates, safety warnings, or observations...'
                    : 'Sign in to join the community discussion...'
                }
                className="w-full rounded-xl border border-slate-200 bg-[#F5F5F7] p-3 text-sm text-[#172033] placeholder:text-slate-400 focus:border-[#16865C] focus:bg-white focus:outline-none"
              />
              <div className="flex justify-end">
                <Button type="submit" size="sm" loading={postingComment}>
                  Post Comment
                </Button>
              </div>
            </form>

            <div className="mt-6 space-y-3">
              {(!issue.comments || issue.comments.length === 0) && (
                <p className="text-sm text-slate-500">No comments yet. Be the first to share an update.</p>
              )}

              {issue.comments?.map((c) => (
                <div
                  key={c.id}
                  className={`rounded-xl border p-4 ${
                    c.is_hidden
                      ? 'border-amber-200 bg-amber-50/50 opacity-75'
                      : 'border-slate-200/70 bg-[#F5F5F7]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-[#172033]">
                        {c.author?.full_name || 'Citizen'}
                      </span>
                      {c.author?.role === 'authority' && (
                        <span className="rounded-full bg-[#DCECE3] px-2 py-0.5 text-[10px] font-semibold text-[#126E4B]">
                          Verified Authority
                        </span>
                      )}
                      {c.author?.role === 'admin' && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          Platform Moderator
                        </span>
                      )}
                      {c.is_hidden && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                          Hidden by Moderator
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-400">
                        {formatDateTime(c.created_at)}
                      </span>
                      {canModerateComments && (
                        <button
                          type="button"
                          onClick={() => handleModerateComment(c.id, c.is_hidden)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#172033] cursor-pointer"
                        >
                          {c.is_hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                          {c.is_hidden ? 'Restore' : 'Hide'}
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">{c.content}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar Column */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-[#172033]">Location Pin</h3>
            <p className="mt-1 text-xs text-slate-500">
              {Number(issue.latitude).toFixed(4)}° N, {Number(issue.longitude).toFixed(4)}° E
            </p>
            <div className="mt-3">
              <IssueMap
                issues={[issue]}
                height="h-[260px]"
                center={[Number(issue.latitude), Number(issue.longitude)]}
                zoom={14}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#172033]">
              <ShieldCheck className="h-4 w-4 text-[#16865C]" />
              Assignment & Verification
            </h3>
            {issue.assigned_authority ? (
              <div className="mt-3 rounded-xl bg-[#DCECE3]/60 p-3.5 text-sm">
                <p className="font-semibold text-[#172033]">
                  {issue.assigned_authority.full_name}
                </p>
                <p className="mt-0.5 text-xs text-[#126E4B]">Verified Authority Assigned</p>
              </div>
            ) : (
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Awaiting assignment to the relevant local civic authority.
              </p>
            )}

            {profile?.role === 'authority' &&
              issue.activeAssignment?.authority_id === profile?.id && (
              <div className="mt-4 border-t border-slate-100 pt-3">
                <Link to={`${ROUTES.AUTHORITY}/issues/${issue.id}`}>
                  <Button variant="secondary" size="sm" className="w-full">
                    Manage Status & Evidence
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Own Pending Report Modal */}
      <Modal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Pending Report"
        subtitle="You can edit your report while its status is Submitted."
      >
        <form onSubmit={handleEditSave} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-600">Title</label>
            <input
              type="text"
              required
              value={editForm.title}
              onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Address / Landmark</label>
            <input
              type="text"
              required
              value={editForm.address}
              onChange={(e) => setEditForm((p) => ({ ...p, address: e.target.value }))}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Priority</label>
            <select
              value={editForm.priority}
              onChange={(e) => setEditForm((p) => ({ ...p, priority: e.target.value }))}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Description</label>
            <textarea
              rows={4}
              required
              value={editForm.description}
              onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingEdit}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Flag Duplicate Modal */}
      <Modal
        isOpen={dupOpen}
        onClose={() => setDupOpen(false)}
        title="Flag Duplicate Report"
        subtitle="Link this report to an already existing CivicFix issue."
      >
        <form onSubmit={handleFlagDuplicate} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-600">Original Report</label>
            <select
              value={dupTargetId}
              onChange={(e) => setDupTargetId(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
            >
              <option value="">Select original report (optional)</option>
              {otherIssues.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.tracking_number} — {o.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Reason / Note</label>
            <textarea
              rows={3}
              required
              value={dupNote}
              onChange={(e) => setDupNote(e.target.value)}
              placeholder="Explain why this refers to the same civic incident..."
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDupOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Submit Duplicate Flag</Button>
          </div>
        </form>
      </Modal>

      {/* Citizen Confirm Fix Modal */}
      <Modal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirm Issue Resolution"
        subtitle="Closing this issue records your verification on the public timeline."
      >
        <form onSubmit={handleConfirmResolution} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-600">
              Verification Note (optional)
            </label>
            <textarea
              rows={3}
              value={confirmNote}
              onChange={(e) => setConfirmNote(e.target.value)}
              placeholder="e.g., Inspected this morning — road surface is patched and safe."
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submittingReview}>
              Confirm & Close Report
            </Button>
          </div>
        </form>
      </Modal>

      {/* Citizen Reopen Issue Modal */}
      <Modal
        isOpen={reopenOpen}
        onClose={() => setReopenOpen(false)}
        title="Reopen Civic Report"
        subtitle="Explain why this issue still requires attention from local authorities."
      >
        <form onSubmit={handleReopenSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-600">
              Reason for Reopening (required)
            </label>
            <textarea
              rows={3}
              required
              minLength={6}
              value={reopenNote}
              onChange={(e) => setReopenNote(e.target.value)}
              placeholder="Describe what remains unresolved on site..."
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600">
              Updated Site Photo (optional, up to 2 images)
            </label>
            <label className="mt-1.5 flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-[#F5F5F7] px-4 py-2.5 text-xs hover:border-[#16865C]">
              <ImagePlus className="h-4 w-4 text-[#16865C]" />
              <span>Attach current site evidence</span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleReopenFiles}
                className="hidden"
              />
            </label>
            {reopenPreviews.length > 0 && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                {reopenPreviews.map((src, idx) => (
                  <div key={src} className="relative overflow-hidden rounded-xl border border-slate-200">
                    <img src={src} alt="Reopen evidence" className="h-20 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        const next = reopenFiles.filter((_, i) => i !== idx);
                        setReopenFiles(next);
                        setReopenPreviews(next.map((f) => URL.createObjectURL(f)));
                      }}
                      className="absolute right-1 top-1 rounded bg-white/90 p-1 text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setReopenOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submittingReview}>
              Reopen Report
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
