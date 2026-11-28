import { CheckCircle2, Lock, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { GRIEVANCE_CONTACT, ROUTES } from '../../utils/constants';

export function About() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-xs sm:p-10">
        <span className="inline-flex rounded-full bg-[#DCECE3] px-3 py-1 text-xs font-semibold text-[#126E4B]">
          About CivicFix
        </span>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#172033] sm:text-4xl">
          Making local civic problems easier to report, discover, and track across India.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600">
          CivicFix bridges the communication gap between citizens and local civic authorities.
          Instead of scattered complaints with no visibility, every report receives a unique
          tracking number, geographical context on an open map, and a permanent status timeline.
        </p>

        <div className="mt-6 rounded-2xl border border-[#16865C]/25 bg-[#DCECE3]/40 p-5 text-sm leading-relaxed text-[#172033]">
          <strong>Important operational distinction:</strong> CivicFix is an independent civic
          reporting platform. Submitting a report to CivicFix does not automatically mean an official
          complaint has been registered with a municipal corporation or government department.
          Jurisdiction and department assignments require verified administrative review.
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {[
          {
            icon: Users,
            title: 'Citizens',
            points: [
              'Report civic issues with photos & map coordinates',
              'Support (upvote) and comment on local reports',
              'Track status updates permanently from submission to closure',
            ],
          },
          {
            icon: ShieldCheck,
            title: 'Verified Authorities',
            points: [
              'Require official documentation & formal verification approval',
              'Never granted through public registration or email domain alone',
              'Publish official progress notes and resolution evidence',
            ],
          },
          {
            icon: Lock,
            title: 'Platform Governance',
            points: [
              'Platform moderators verify authorities and assign jurisdictions',
              'Moderate spam/abuse and link duplicate reports',
              'Maintain immutable audit logs for administrative accountability',
            ],
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
            >
              <Icon className="h-6 w-6 text-[#16865C]" />
              <h2 className="mt-3 text-lg font-semibold text-[#172033]">{card.title}</h2>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                {card.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16865C]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-xs space-y-4">
        <h2 className="text-xl font-semibold text-[#172033]">
          Privacy Policy, Terms of Use & DPDP Act Commitment
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          CivicFix collects only the minimal personal information needed to authenticate accounts and
          enable community accountability. Citizens&apos; private phone numbers, email addresses,
          and authority verification documents are never exposed in public issue responses.
        </p>
        <p className="text-sm leading-relaxed text-slate-600">
          In alignment with India&apos;s Digital Personal Data Protection (DPDP) Act principles,
          signed-in users can export or request deletion of their personal data directly from
          Citizen Dashboard Settings, or contact our Grievance Officer at{' '}
          <a
            href={`mailto:${GRIEVANCE_CONTACT.email}`}
            className="font-medium text-[#16865C] hover:underline"
          >
            {GRIEVANCE_CONTACT.email}
          </a>{' '}
          ({GRIEVANCE_CONTACT.responseWindow}).
        </p>

        <div className="pt-2 flex flex-wrap gap-3">
          <Link to={ROUTES.REPORT}>
            <Button>Submit a Civic Report</Button>
          </Link>
          <Link to={ROUTES.CONTACT}>
            <Button variant="secondary">Contact Support</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
