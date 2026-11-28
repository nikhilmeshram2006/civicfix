import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { Loader } from '../components/common/Loader';
import { useAuth } from '../hooks/useAuth';
import { ROLE_DASHBOARD_PATH, ROUTES } from '../utils/constants';

export function NotFoundView() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-10 shadow-xs">
        <p className="font-mono text-sm font-semibold text-[#16865C]">404</p>
        <h1 className="mt-2 text-2xl font-semibold text-[#172033]">Page Not Found</h1>
        <p className="mt-2 text-sm text-slate-500">
          The CivicFix route you requested does not exist or has moved.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to={ROUTES.HOME}>
            <Button size="sm">Return Home</Button>
          </Link>
          <Link to={ROUTES.EXPLORE}>
            <Button variant="secondary" size="sm">
              Explore Reports
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ProtectedRoute({
  allowedRoles = [],
  stealth = false,
  authNotice = 'Please sign in or create an account to continue.',
  children,
}) {
  const { isAuthenticated, role, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Loader fullScreen label="Verifying access permissions..." />;
  }

  if (!isAuthenticated) {
    if (stealth) {
      return <NotFoundView />;
    }
    return <Navigate to={ROUTES.LOGIN} state={{ from: location, authNotice }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    if (stealth) {
      return <NotFoundView />;
    }

    const homeDashboard = ROLE_DASHBOARD_PATH[role] || ROUTES.HOME;
    return (
      <div className="mx-auto flex min-h-[65vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-xs">
          <ShieldAlert className="mx-auto h-10 w-10 text-amber-600" />
          <h1 className="mt-4 text-xl font-semibold text-[#172033]">Access Restricted</h1>
          <p className="mt-2 text-sm text-slate-500">
            Your current account role does not have permission to view this section.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to={homeDashboard}>
              <Button size="sm">Open My Dashboard</Button>
            </Link>
            <Link to={ROUTES.HOME}>
              <Button variant="outline" size="sm">
                Go Home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
