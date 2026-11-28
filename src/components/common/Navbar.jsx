import { useState } from 'react';
import { Bell, LayoutDashboard, LogOut, Menu, PlusCircle, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { useRealtimeStatus } from '../../hooks/useRealtime';
import { ROLE_DASHBOARD_PATH, ROUTES } from '../../utils/constants';
import { Button } from './Button';

const NAV_LINKS = [
  { to: ROUTES.HOME, label: 'Home' },
  { to: ROUTES.EXPLORE, label: 'Explore Issues' },
  { to: ROUTES.REPORT, label: 'Report Issue' },
  { to: ROUTES.ABOUT, label: 'About' },
  { to: ROUTES.CONTACT, label: 'Contact' },
];

export function Navbar() {
  const { isAuthenticated, profile, role, signOut } = useAuth();
  const { unreadCount } = useNotifications();
  const realtimeStatus = useRealtimeStatus();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const dashboardPath = ROLE_DASHBOARD_PATH[role] || ROUTES.DASHBOARD;

  const handleSignOut = async () => {
    try {
      await signOut();
      setMobileOpen(false);
      toast.success('Signed out cleanly');
      navigate(ROUTES.HOME);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link to={ROUTES.HOME} className="flex shrink-0 items-center gap-2 focus:outline-none">
            <img src="/logo.svg" alt="CivicFix" className="h-8 w-[124px] shrink-0" />
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                realtimeStatus === 'connected' ? 'bg-[#16865C]' : 'bg-amber-400 animate-pulse'
              }`}
              title={realtimeStatus === 'connected' ? 'Live real-time sync active' : 'Connecting live sync'}
            />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === ROUTES.HOME}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#E8EDF4] text-[#172033]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#172033]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
          {isAuthenticated ? (
            <>
              <Link
                to={role === 'citizen' ? '/dashboard/notifications' : dashboardPath}
                aria-label="Notifications"
                className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-[#172033] transition-colors"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#16865C] px-1 text-[10px] font-semibold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>

              <Link
                to={dashboardPath}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#E8EDF4] px-3.5 py-2 text-sm font-medium text-[#172033] hover:bg-[#dce3ee] transition-colors"
              >
                <LayoutDashboard className="h-4 w-4 text-[#16865C]" />
                <span>
                  {role === 'admin'
                    ? 'Console'
                    : role === 'authority'
                      ? 'Portal'
                      : 'Dashboard'}
                </span>
              </Link>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                title={profile?.email}
                className="whitespace-nowrap shrink-0"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link
                to={ROUTES.LOGIN}
                className="rounded-xl px-3.5 py-2 text-sm font-medium text-[#172033] hover:bg-slate-100 transition-colors"
              >
                Login
              </Link>
              <Link to={ROUTES.REGISTER}>
                <Button size="sm">Register</Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
          className="rounded-xl p-2 text-[#172033] hover:bg-slate-100 lg:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === ROUTES.HOME}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-[#E8EDF4] text-[#172033]' : 'text-slate-600'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
            {isAuthenticated ? (
              <>
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E8EDF4] px-4 py-2.5 text-sm font-medium text-[#172033]"
                >
                  <LayoutDashboard className="h-4 w-4 text-[#16865C]" />
                  Open {role === 'admin' ? 'Console' : role === 'authority' ? 'Portal' : 'Citizen'} Dashboard
                </Link>
                <Button variant="outline" onClick={handleSignOut} className="w-full">
                  <LogOut className="h-4 w-4" />
                  Sign out ({profile?.full_name})
                </Button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to={ROUTES.LOGIN} onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" className="w-full">
                    Login
                  </Button>
                </Link>
                <Link to={ROUTES.REGISTER} onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">Register</Button>
                </Link>
              </div>
            )}
            <Link to={ROUTES.REPORT} onClick={() => setMobileOpen(false)}>
              <Button variant="outline" className="w-full">
                <PlusCircle className="h-4 w-4 text-[#16865C]" />
                Report a Civic Issue
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
