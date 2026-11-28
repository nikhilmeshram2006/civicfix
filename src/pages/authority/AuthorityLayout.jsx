import { ClipboardCheck, History, LayoutDashboard, MapPinned, ShieldCheck } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';

const BASE = ROUTES.AUTHORITY;

const LINKS = [
  { to: BASE, label: 'Overview', icon: LayoutDashboard, end: true },
  { to: `${BASE}/assigned`, label: 'Assigned Reports', icon: ClipboardCheck },
  { to: `${BASE}/jurisdiction`, label: 'Jurisdiction Reports', icon: MapPinned },
  { to: `${BASE}/updates`, label: 'Progress Updates', icon: History },
  { to: `${BASE}/profile`, label: 'Official Profile', icon: ShieldCheck },
];

export function AuthorityLayout() {
  const { profile } = useAuth();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-[240px_minmax(0,1fr)]">
        <aside>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="border-b border-slate-100 pb-3 px-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#16865C]">
                Verified Authority
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-[#172033]">
                {profile?.full_name}
              </p>
            </div>

            <nav className="mt-3 space-y-1" aria-label="Authority dashboard navigation">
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
                          ? 'bg-[#DCECE3] text-[#126E4B]'
                          : 'text-slate-600 hover:bg-[#F5F5F7] hover:text-[#172033]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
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
