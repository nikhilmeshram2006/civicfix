import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';

function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return isValid(value) ? value : null;
  const parsed = parseISO(String(value));
  return isValid(parsed) ? parsed : null;
}

export function formatDate(value) {
  const date = toDate(value);
  return date ? format(date, 'dd MMM yyyy') : '—';
}

export function formatDateTime(value) {
  const date = toDate(value);
  return date ? format(date, 'dd MMM yyyy, h:mm a') : '—';
}

export function formatRelativeTime(value) {
  const date = toDate(value);
  return date ? formatDistanceToNow(date, { addSuffix: true }) : '—';
}
