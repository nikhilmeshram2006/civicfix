import {
  BarChart3,
  CheckSquare,
  FileWarning,
  FolderKanban,
  LayoutDashboard,
  MapPin,
  ScrollText,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';

const BASE = ROUTES.CONSOLE;

const LINKS = [
  { to: BASE, label: 'Platform Overview', icon: LayoutDashboard, end: true },
  { to: `${BASE}/users`, label: 'User & Official Access', icon: Users },
  { to: `${BASE}/verification`, label: 'Review Queue', icon: ShieldCheck },
  { to: `${BASE}/issues`, label: 'Issue Management', icon: CheckSquare },
  { to: `${BASE}/categories`, label: 'Category Management', icon: FolderKanban },
  { to: `${BASE}/jurisdictions`, label: 'Jurisdiction Management', icon: MapPin },
  { to: `${BASE}/moderation`, label: 'Reports & Moderation', icon: FileWarning },
  { to: `${BASE}/analytics`, label: 'Analytics', icon: BarChart3 },
  { to: `${BASE}/audit-logs`, label: 'Audit Logs', icon: ScrollText },
];

export function ConsoleLayout() {
  const { profile } = useAuth();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-[250px_minmax(0,1fr)]">
        <aside>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="border-b border-slate-100 pb-3 px-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                Private Console
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-[#172033]">
                {profile?.full_name}
              </p>
            </div>

            <nav className="mt-3 space-y-1" aria-label="Console navigation">
              {LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[#172033] text-white'
                          : 'text-slate-600 hover:bg-[#F5F5F7] hover:text-[#172033]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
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
