import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';
import { useNotifications } from '../../hooks/useNotifications';
import { formatDateTime } from '../../utils/formatDate';

export function Notifications() {
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } = useNotifications();

  if (loading) return <Loader label="Loading notifications..." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#172033]">Notifications</h1>
          <p className="text-sm text-slate-500">
            Status updates, official responses, and verification alerts.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button variant="secondary" size="sm" onClick={markAllAsRead}>
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-500">
          <Bell className="mx-auto mb-2 h-6 w-6 text-slate-300" />
          You&apos;re all caught up—no notifications yet.
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`flex flex-wrap items-start justify-between gap-3 rounded-2xl border p-4 transition-colors ${
                n.is_read
                  ? 'border-slate-200/70 bg-white'
                  : 'border-[#16865C]/30 bg-[#DCECE3]/35'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.is_read && <span className="h-2 w-2 rounded-full bg-[#16865C]" />}
                  <p className="text-sm font-semibold text-[#172033]">{n.title}</p>
                </div>
                <p className="text-sm text-slate-600">{n.message}</p>
                <p className="text-xs text-slate-400">{formatDateTime(n.created_at)}</p>
              </div>

              <div className="flex items-center gap-2">
                {n.issue_id && (
                  <Link to={`/issues/${n.issue_id}`}>
                    <Button variant="outline" size="sm">
                      View Issue
                    </Button>
                  </Link>
                )}
                {!n.is_read && (
                  <Button variant="ghost" size="sm" onClick={() => markAsRead(n.id)}>
                    Mark read
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
