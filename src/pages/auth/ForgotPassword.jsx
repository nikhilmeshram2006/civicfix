import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { authService } from '../../services/authService';
import { ROUTES } from '../../utils/constants';
import { forgotPasswordSchema } from '../../utils/validators';

export function ForgotPassword() {
  const [sentMessage, setSentMessage] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async ({ email }) => {
    try {
      const res = await authService.resetPassword(email);
      setSentMessage(res.message);
      toast.success('Reset request processed');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="mx-auto flex min-h-[72vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-7 shadow-xs sm:p-8">
        <Link
          to={ROUTES.LOGIN}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#172033]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to login
        </Link>

        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#172033]">
          Recover Password
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter the email linked to your CivicFix account to receive recovery instructions.
        </p>

        {sentMessage ? (
          <div className="mt-6 rounded-2xl bg-[#DCECE3] p-5 text-sm text-[#126E4B]">
            <CheckCircle2 className="h-6 w-6" />
            <p className="mt-2 font-medium">{sentMessage}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-[#172033]">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                placeholder="you@example.in"
                {...register('email')}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3.5 text-sm focus:border-[#16865C] focus:bg-white focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
              Send Reset Link
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
