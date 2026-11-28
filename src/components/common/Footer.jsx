import { Link } from 'react-router-dom';
import { GRIEVANCE_CONTACT, ROUTES } from '../../utils/constants';

export function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-white text-[#172033]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <img src="/logo.svg" alt="CivicFix" className="h-8 w-auto" />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600">
              India-wide civic issue reporting and transparent tracking connecting citizens with
              verified local authorities.
            </p>
            <div className="mt-4 rounded-xl bg-[#F5F5F7] p-3.5 text-xs leading-relaxed text-slate-600 border border-slate-200/70">
              <strong className="font-semibold text-[#172033]">Important distinction:</strong>{' '}
              CivicFix is an independent civic reporting platform. Submitting a report on CivicFix
              does not automatically mean an official complaint has been filed with a municipal
              corporation or government department.
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Platform
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to={ROUTES.EXPLORE} className="hover:text-[#16865C] transition-colors">
                  Explore Issues
                </Link>
              </li>
              <li>
                <Link to={ROUTES.REPORT} className="hover:text-[#16865C] transition-colors">
                  Report an Issue
                </Link>
              </li>
              <li>
                <Link to={ROUTES.ABOUT} className="hover:text-[#16865C] transition-colors">
                  About CivicFix
                </Link>
              </li>
              <li>
                <Link to={ROUTES.CONTACT} className="hover:text-[#16865C] transition-colors">
                  Contact & Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Privacy & Governance
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to={ROUTES.ABOUT} className="hover:text-[#16865C] transition-colors">
                  Privacy Policy & DPDP Act
                </Link>
              </li>
              <li>
                <Link to={ROUTES.ABOUT} className="hover:text-[#16865C] transition-colors">
                  Terms of Use
                </Link>
              </li>
              <li className="pt-1 text-xs text-slate-500">
                Grievance Officer:{' '}
                <a
                  href={`mailto:${GRIEVANCE_CONTACT.email}`}
                  className="font-medium text-[#16865C] hover:underline"
                >
                  {GRIEVANCE_CONTACT.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} CivicFix — Report Problems. Improve Communities.</p>
          <p>Built for India-wide civic transparency • Light Minimal Design</p>
        </div>
      </div>
    </footer>
  );
}
