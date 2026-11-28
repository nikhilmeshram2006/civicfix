import { ArrowBigUp, MapPin, MessageSquare, Share2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { formatRelativeTime } from '../../utils/formatDate';
import { IssueStatus, PriorityBadge } from './IssueStatus';

export function IssueCard({ issue, onVote }) {
  const handleQuickShare = async (e) => {
    e.preventDefault();
    const url = `${window.location.origin}/issues/${issue.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(`Link copied for ${issue.tracking_number}`);
    } catch {
      toast.error('Unable to copy link');
    }
  };
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <Link to={`/issues/${issue.id}`} className="block aspect-16/10 overflow-hidden bg-[#E8EDF4]">
        {issue.cover_image ? (
          <img
            src={issue.cover_image}
            alt={issue.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs font-medium text-slate-400">
            No photograph attached
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold text-slate-500">
            {issue.tracking_number}
          </span>
          <IssueStatus status={issue.status} />
        </div>

        <Link to={`/issues/${issue.id}`} className="mt-2.5 block">
          <h3 className="line-clamp-2 text-base font-semibold leading-snug text-[#172033] group-hover:text-[#16865C] transition-colors">
            {issue.title}
          </h3>
        </Link>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {issue.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          {issue.category?.name && (
            <span className="rounded-lg bg-[#F5F5F7] px-2.5 py-1 font-medium text-[#172033]">
              {issue.category.name}
            </span>
          )}
          <PriorityBadge priority={issue.priority} />
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-start gap-1.5 text-xs text-slate-500">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16865C]" />
            <span className="line-clamp-1">{issue.address}</span>
          </div>

          <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
            <span>{formatRelativeTime(issue.created_at)}</span>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  onVote?.(issue.id);
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition-colors cursor-pointer ${
                  issue.has_voted
                    ? 'bg-[#DCECE3] text-[#126E4B]'
                    : 'bg-[#F5F5F7] text-[#172033] hover:bg-[#E8EDF4]'
                }`}
                title="Support this report"
              >
                <ArrowBigUp className={`h-4 w-4 ${issue.has_voted ? 'fill-current' : ''}`} />
                {issue.vote_count}
              </button>

              <Link
                to={`/issues/${issue.id}`}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-[#172033]"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                {issue.comment_count}
              </Link>

              <button
                type="button"
                onClick={handleQuickShare}
                title={`Copy link for ${issue.tracking_number}`}
                aria-label={`Copy share link for ${issue.tracking_number}`}
                className="inline-flex items-center justify-center rounded-lg p-1 text-slate-400 hover:bg-[#F5F5F7] hover:text-[#172033] transition-colors cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
