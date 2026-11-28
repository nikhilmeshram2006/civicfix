import { useCallback, useEffect, useState } from 'react';
import { Loader } from '../../components/common/Loader';
import { useRealtimeRefresh } from '../../hooks/useRealtime';
import { adminService } from '../../services/adminService';
import { formatDateTime } from '../../utils/formatDate';

export function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const rows = await adminService.getAuditLogs();
      setLogs(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeRefresh(() => load({ silent: true }));

  if (loading) return <Loader label="Loading immutable audit records..." />;

  const uniqueActions = Array.from(new Set(logs.map((l) => l.action)));
  const filtered = actionFilter ? logs.filter((l) => l.action === actionFilter) : logs;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#172033]">Audit Logs</h1>
          <p className="text-sm text-slate-500">
            Immutable administrative & official action log for platform governance.
          </p>
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
        >
          <option value="">All Actions</option>
          {uniqueActions.map((act) => (
            <option key={act} value={act}>
              {act}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-[#F5F5F7] text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Target</th>
              <th className="px-4 py-3">Metadata</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((log) => (
              <tr key={log.id} className="align-top">
                <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                  {formatDateTime(log.created_at)}
                </td>
                <td className="px-4 py-3 text-xs font-medium text-[#172033]">
                  {log.actor?.full_name || 'System'}
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-lg bg-[#E8EDF4] px-2 py-0.5 font-mono text-xs font-semibold text-[#172033]">
                    {log.action}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">{log.target_type}</td>
                <td className="px-4 py-3">
                  <pre className="whitespace-pre-wrap break-words rounded-lg bg-[#F5F5F7] p-2 font-mono text-[11px] text-slate-600">
                    {JSON.stringify(log.metadata || {}, null, 2)}
                  </pre>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
