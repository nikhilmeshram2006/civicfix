import { Bell, Bookmark, FileText, LayoutDashboard, Settings, User } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';

const LINKS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/reports', label: 'My Reports', icon: FileText },
  { to: '/dashboard/saved', label: 'Saved Reports', icon: Bookmark },
  { to: '/dashboard/notifications', label: 'Notifications', icon: Bell, badge: true },
  { to: '/dashboard/profile', label: 'Profile', icon: User },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export function CitizenLayout() {
  const { profile } = useAuth();
  const { unreadCount } = useNotifications();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-[240px_minmax(0,1fr)]">
        <aside>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="border-b border-slate-100 pb-3 px-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Citizen Workspace
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-[#172033]">
                {profile?.full_name}
              </p>
            </div>

            <nav className="mt-3 space-y-1" aria-label="Citizen dashboard navigation">
              {LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[#DCECE3] text-[#126E4B]'
                          : 'text-slate-600 hover:bg-[#F5F5F7] hover:text-[#172033]'
                      }`
                    }
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {item.badge && unreadCount > 0 && (
                      <span className="rounded-full bg-[#16865C] px-2 py-0.5 text-[11px] font-semibold text-white">
                        {unreadCount}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </aside>

        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
