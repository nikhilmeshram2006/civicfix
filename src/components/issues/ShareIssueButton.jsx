import { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Hash, MessageCircle, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../common/Button';

export function ShareIssueButton({ issue }) {
  const [open, setOpen] = useState(false);
  const [copiedType, setCopiedType] = useState('');
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!issue) return null;

  const shareUrl = `${window.location.origin}/issues/${issue.id}`;
  const shareText = `Help track civic issue ${issue.tracking_number}: "${issue.title}" (${issue.address}) on CivicFix`;

  const copyValue = async (value, type, label) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedType(type);
      toast.success(`${label} copied to clipboard`);
      setTimeout(() => setCopiedType(''), 1800);
    } catch {
      toast.error('Clipboard permission unavailable in this browser');
    }
  };

  return (
    <div ref={wrapRef} className="relative inline-block">
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <Share2 className="h-4 w-4" />
        Share
      </Button>

      {open && (
        <div
          role="menu"
          className="absolute left-0 top-12 z-30 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => copyValue(shareUrl, 'link', 'Report link')}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-[#172033] hover:bg-[#F5F5F7] cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Copy className="h-4 w-4 text-[#16865C]" />
              Copy Report Link
            </span>
            {copiedType === 'link' && <Check className="h-4 w-4 text-[#16865C]" />}
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => copyValue(issue.tracking_number, 'tracking', 'Tracking ID')}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-[#172033] hover:bg-[#F5F5F7] cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Hash className="h-4 w-4 text-slate-500" />
              Copy {issue.tracking_number}
            </span>
            {copiedType === 'tracking' && <Check className="h-4 w-4 text-[#16865C]" />}
          </button>

          <div className="my-1 border-t border-slate-100" />

          <a
            role="menuitem"
            href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm text-[#172033] hover:bg-[#F5F5F7]"
          >
            <span className="flex items-center gap-2.5">
              <MessageCircle className="h-4 w-4 text-[#16865C]" />
              Share on WhatsApp
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
          </a>

          <a
            role="menuitem"
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
              shareText
            )}&url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm text-[#172033] hover:bg-[#F5F5F7]"
          >
            <span className="flex items-center gap-2.5">
              <Share2 className="h-4 w-4 text-slate-500" />
              Share on X
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
          </a>
        </div>
      )}
    </div>
  );
}
