import { useCallback, useEffect, useState } from 'react';
import { Check, FileText, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';
import { useAuth } from '../../hooks/useAuth';
import { useRealtimeRefresh } from '../../hooks/useRealtime';
import { adminService } from '../../services/adminService';
import { formatDateTime } from '../../utils/formatDate';

export function Verification() {
  const { profile } = useAuth();
  const [applications, setApplications] = useState([]);
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const rows = await adminService.listAuthorityApplications();
      setApplications(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeRefresh(() => load({ silent: true }));

  const handleDecision = async (appId, decision) => {
    setProcessingId(appId);
    try {
      await adminService.reviewApplication(appId, decision, notes[appId] || '', profile.id);
      toast.success(`Application ${decision}`);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) return <Loader label="Loading review queue..." />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-[#172033]">Official Access Review Queue</h1>
        <p className="text-sm text-slate-500">
          Private government accounts are provisioned from User & Official Access or reviewed here.
        </p>
      </div>

      {applications.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-500">
          No pending verification requests. Use User & Official Access to provision private accounts
          directly.
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-[#172033]">
                    {app.organization_name}
                  </h3>
                  <p className="text-sm text-slate-600">
                    {app.applicant?.full_name || 'Applicant'} • {app.designation}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Official Email: <span className="font-medium">{app.official_email}</span> •
                    Jurisdiction: {app.jurisdiction?.name || '—'} ({app.jurisdiction?.state_code || ''})
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    app.verification_status === 'approved'
                      ? 'bg-[#DCECE3] text-[#126E4B]'
                      : app.verification_status === 'rejected'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {app.verification_status}
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-[#F5F5F7] px-3.5 py-2.5 text-xs text-slate-600">
                <FileText className="h-4 w-4 text-[#16865C]" />
                <span>Supporting Document:</span>
                <code className="font-mono font-semibold text-[#172033]">{app.document_path}</code>
                <span className="ml-auto text-slate-400">
                  Submitted {formatDateTime(app.created_at)}
                </span>
              </div>

              {app.verification_status === 'pending' ? (
                <div className="space-y-3 border-t border-slate-100 pt-3">
                  <input
                    type="text"
                    value={notes[app.id] || ''}
                    onChange={(e) => setNotes((p) => ({ ...p, [app.id]: e.target.value }))}
                    placeholder="Optional verification / review note..."
                    className="h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      loading={processingId === app.id}
                      onClick={() => handleDecision(app.id, 'approved')}
                    >
                      <Check className="h-4 w-4" />
                      Approve & Grant Access
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      loading={processingId === app.id}
                      onClick={() => handleDecision(app.id, 'rejected')}
                    >
                      <X className="h-4 w-4" />
                      Reject
                    </Button>
                  </div>
                </div>
              ) : (
                app.review_note && (
                  <p className="text-xs text-slate-500">Review note: {app.review_note}</p>
                )
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
