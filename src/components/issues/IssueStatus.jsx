import { ISSUE_STATUSES, PRIORITIES } from '../../utils/constants';

export function IssueStatus({ status, size = 'sm' }) {
  const cfg = ISSUE_STATUSES[status] || ISSUE_STATUSES.submitted;
  const sizeClass = size === 'md' ? 'px-3 py-1 text-xs' : 'px-2.5 py-0.5 text-[11px]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${cfg.bg} ${cfg.text} ${sizeClass}`}
      title={cfg.description}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: cfg.dot }}
        aria-hidden="true"
      />
      {cfg.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const cfg = PRIORITIES[priority] || PRIORITIES.medium;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${cfg.bg} ${cfg.text}`}
    >
      {cfg.label} Priority
    </span>
  );
}
