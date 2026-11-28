import { ArrowRight, Clock } from 'lucide-react';
import { formatDateTime } from '../../utils/formatDate';
import { ISSUE_STATUSES } from '../../utils/constants';
import { IssueStatus } from './IssueStatus';

export function IssueTimeline({ history = [] }) {
  if (!history.length) {
    return (
      <div className="rounded-xl bg-[#F5F5F7] p-4 text-sm text-slate-500">
        No status history recorded yet.
      </div>
    );
  }

  return (
    <ol className="relative space-y-6 border-l-2 border-[#E8EDF4] pl-6">
      {history.map((entry) => {
        const cfg = ISSUE_STATUSES[entry.new_status] || ISSUE_STATUSES.submitted;
        return (
          <li key={entry.id} className="relative">
            <span
              className="absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white shadow-xs"
              style={{ backgroundColor: cfg.dot }}
              aria-hidden="true"
            />

            <div className="rounded-2xl border border-slate-200/70 bg-[#F5F5F7]/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {entry.previous_status && (
                    <>
                      <IssueStatus status={entry.previous_status} />
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </>
                  )}
                  <IssueStatus status={entry.new_status} />
                </div>

                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  {formatDateTime(entry.created_at)}
                </span>
              </div>

              {entry.note && (
                <p className="mt-2.5 text-sm leading-relaxed text-[#172033]">{entry.note}</p>
              )}

              <p className="mt-2 text-xs text-slate-500">
                Updated by{' '}
                <span className="font-medium text-[#172033]">
                  {entry.actor?.full_name || 'Platform System'}
                </span>
                {entry.actor?.role ? ` (${entry.actor.role === 'admin' ? 'moderator' : entry.actor.role})` : ''}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
