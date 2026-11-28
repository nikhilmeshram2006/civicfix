import { useCallback, useEffect, useState } from 'react';
import { Loader } from '../../components/common/Loader';
import { IssueCard } from '../../components/issues/IssueCard';
import { useAuth } from '../../hooks/useAuth';
import { useRealtimeRefresh } from '../../hooks/useRealtime';
import { authorityService } from '../../services/authorityService';

export function JurisdictionIssues() {
  const { profile } = useAuth();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!profile?.jurisdiction_id) {
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    try {
      const rows = await authorityService.getJurisdictionIssues(profile.jurisdiction_id, profile.id);
      setIssues(rows);
    } finally {
      setLoading(false);
    }
  }, [profile?.id, profile?.jurisdiction_id]);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeRefresh(() => load({ silent: true }));

  if (loading) return <Loader label="Loading jurisdiction reports..." />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-[#172033]">All Jurisdiction Reports</h1>
        <p className="text-sm text-slate-500">
          Public reports filed within your assigned municipal or panchayat jurisdiction.
        </p>
      </div>

      {!profile?.jurisdiction_id ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-500">
          No jurisdiction is linked to your profile yet. Contact platform support.
        </div>
      ) : issues.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-500">
          No reports found in this jurisdiction yet.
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
