import { zodResolver } from '@hookform/resolvers/zod';
import { ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';
import { registerSchema } from '../../utils/validators';

export function Register() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values) => {
    try {
      const res = await signUp(values);
      if (res.needsEmailConfirmation) {
        toast.success('Account created! Please check your email to verify your address.');
        navigate(ROUTES.LOGIN);
      } else {
        toast.success('Welcome to CivicFix! Your citizen account is ready.');
        navigate(ROUTES.DASHBOARD);
      }
    } catch (err) {
      toast.error(err.message || 'Registration failed');
    }
  };

  return (
    <div className="mx-auto flex min-h-[78vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-7 shadow-xs sm:p-8">
        <div className="text-center">
          <img src="/favicon.svg" alt="CivicFix" className="mx-auto h-10 w-10" />
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#172033]">
            Citizen Registration
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create an account to report civic issues, vote, and follow community progress.
          </p>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-[#F5F5F7] p-3 text-xs leading-relaxed text-slate-600">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#16865C]" />
          <span>
            An account is required to report civic issues, vote, and receive live status updates.
          </span>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-[#172033]">
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              placeholder="Aarav Sharma"
              {...register('fullName')}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3.5 text-sm focus:border-[#16865C] focus:bg-white focus:outline-none"
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-[#172033]">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              placeholder="you@example.in"
              {...register('email')}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3.5 text-sm focus:border-[#16865C] focus:bg-white focus:outline-none"
            />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-[#172033]">
              Mobile Number <span className="text-xs font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="phone"
              type="tel"
              placeholder="9820144210"
              {...register('phone')}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3.5 text-sm focus:border-[#16865C] focus:bg-white focus:outline-none"
            />
            {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-[#172033]">
                Password
              </label>
              <input
                id="password"
                type="password"
                {...register('password')}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3.5 text-sm focus:border-[#16865C] focus:bg-white focus:outline-none"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-[#172033]">
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                {...register('confirmPassword')}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3.5 text-sm focus:border-[#16865C] focus:bg-white focus:outline-none"
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600">{errors.confirmPassword.message}</p>
              )}
            </div>
          </div>

          <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
            Create Citizen Account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already registered?{' '}
          <Link to={ROUTES.LOGIN} className="font-semibold text-[#16865C] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
