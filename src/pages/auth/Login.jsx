import { zodResolver } from '@hookform/resolvers/zod';
import { Info } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_DASHBOARD_PATH, ROUTES } from '../../utils/constants';
import { loginSchema } from '../../utils/validators';

export function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectFrom = location.state?.from?.pathname;
  const authNotice = location.state?.authNotice;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  });

  const navigateAfterLogin = (profile) => {
    const fallback = ROLE_DASHBOARD_PATH[profile?.role] || ROUTES.DASHBOARD;
    if (profile?.role === 'admin') {
      navigate(redirectFrom || fallback, { replace: true });
      return;
    }
    if (profile?.role === 'authority') {
      navigate(
        redirectFrom && redirectFrom.startsWith(ROUTES.AUTHORITY) ? redirectFrom : fallback,
        { replace: true }
      );
      return;
    }
    const allowedCitizenRedirect =
      redirectFrom &&
      [ROUTES.DASHBOARD, ROUTES.REPORT, '/issues'].some((prefix) =>
        redirectFrom.startsWith(prefix)
      )
        ? redirectFrom
        : fallback;
    navigate(allowedCitizenRedirect, { replace: true });
  };

  const onSubmit = async (values) => {
    try {
      const res = await signIn(values);
      toast.success(`Welcome back, ${res.profile?.full_name || 'User'}`);
      navigateAfterLogin(res.profile);
    } catch (err) {
      toast.error(err.message || 'Sign in failed');
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-7 shadow-xs sm:p-8">
        <div className="text-center">
          <img src="/favicon.svg" alt="CivicFix" className="mx-auto h-10 w-10" />
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#172033]">
            Sign in to CivicFix
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Access your account to report civic issues, vote, and track progress.
          </p>
        </div>

        {authNotice && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#16865C]/25 bg-[#DCECE3]/60 p-3.5 text-xs leading-relaxed text-[#172033]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#16865C]" />
            <span>{authNotice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label htmlFor="identifier" className="block text-sm font-medium text-[#172033]">
              Email or Username
            </label>
            <input
              id="identifier"
              type="text"
              autoComplete="username"
              placeholder="you@example.in"
              {...register('identifier')}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3.5 text-sm text-[#172033] focus:border-[#16865C] focus:bg-white focus:outline-none"
            />
            {errors.identifier && (
              <p className="mt-1 text-xs text-red-600">{errors.identifier.message}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="block text-sm font-medium text-[#172033]">
                Password
              </label>
              <Link
                to={ROUTES.FORGOT_PASSWORD}
                className="text-xs font-medium text-[#16865C] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              {...register('password')}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3.5 text-sm text-[#172033] focus:border-[#16865C] focus:bg-white focus:outline-none"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
            )}
          </div>

          <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
            Sign In
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          New to CivicFix?{' '}
          <Link to={ROUTES.REGISTER} className="font-semibold text-[#16865C] hover:underline">
            Create a citizen account
          </Link>
        </p>
      </div>
    </div>
  );
}
