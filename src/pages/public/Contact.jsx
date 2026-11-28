import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Mail, ShieldAlert } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { GRIEVANCE_CONTACT } from '../../utils/constants';
import { contactSchema } from '../../utils/validators';

export function Contact() {
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', topic: 'general', message: '' },
  });

  const onSubmit = async () => {
    await new Promise((r) => setTimeout(r, 250));
    setSubmitted(true);
    reset();
    toast.success('Support message received. Our team will respond shortly.');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-5">
        <div className="space-y-6 md:col-span-2">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-[#172033]">
              Contact & Support
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Need help with a report, authority verification, or personal data privacy under the
              DPDP Act? Reach out to our desk.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 text-[#16865C]" />
              <div>
                <p className="text-sm font-semibold text-[#172033]">General Support</p>
                <a
                  href={`mailto:${GRIEVANCE_CONTACT.supportEmail}`}
                  className="text-xs text-[#16865C] hover:underline"
                >
                  {GRIEVANCE_CONTACT.supportEmail}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3 border-t border-slate-100 pt-4">
              <ShieldAlert className="mt-0.5 h-5 w-5 text-[#16865C]" />
              <div>
                <p className="text-sm font-semibold text-[#172033]">
                  {GRIEVANCE_CONTACT.officerName}
                </p>
                <a
                  href={`mailto:${GRIEVANCE_CONTACT.email}`}
                  className="text-xs text-[#16865C] hover:underline"
                >
                  {GRIEVANCE_CONTACT.email}
                </a>
                <p className="mt-1 text-xs text-slate-500">{GRIEVANCE_CONTACT.responseWindow}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8 md:col-span-3">
          {submitted ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#16865C]" />
              <h2 className="mt-3 text-xl font-semibold text-[#172033]">Message Received</h2>
              <p className="mt-1 text-sm text-slate-500">
                Thank you for contacting CivicFix. We aim to respond within 48 business hours.
              </p>
              <Button className="mt-6" variant="secondary" onClick={() => setSubmitted(false)}>
                Send Another Inquiry
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-[#172033]">
                    Your Name
                  </label>
                  <input
                    id="name"
                    type="text"
                    {...register('name')}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
                  />
                  {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-[#172033]">
                    Email Address
                  </label>
                  <input
                    id="email"
                    type="email"
                    {...register('email')}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="topic" className="block text-sm font-medium text-[#172033]">
                  Topic
                </label>
                <select
                  id="topic"
                  {...register('topic')}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
                >
                  <option value="general">General Support</option>
                  <option value="authority">Authority Verification Inquiry</option>
                  <option value="privacy">Privacy / DPDP Data Request</option>
                  <option value="abuse">Report Abuse or Spam</option>
                  <option value="bug">Technical Issue</option>
                </select>
              </div>

              <div>
                <label htmlFor="message" className="block text-sm font-medium text-[#172033]">
                  Message
                </label>
                <textarea
                  id="message"
                  rows={5}
                  {...register('message')}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] p-3 text-sm"
                />
                {errors.message && (
                  <p className="mt-1 text-xs text-red-600">{errors.message.message}</p>
                )}
              </div>

              <Button type="submit" loading={isSubmitting} className="w-full">
                Send Message
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
