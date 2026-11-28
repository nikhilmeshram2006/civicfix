import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Construction,
  Droplets,
  Lightbulb,
  MapPin,
  PlusCircle,
  ShieldCheck,
  Trash2,
  Trees,
  Waves,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { CardSkeletonGrid } from '../../components/common/Loader';
import { IssueCard } from '../../components/issues/IssueCard';
import { IssueMap } from '../../components/maps/IssueMap';
import { useAuth } from '../../hooks/useAuth';
import { useRealtimeRefresh } from '../../hooks/useRealtime';
import { issueService } from '../../services/issueService';
import { ROUTES } from '../../utils/constants';

const CATEGORY_ICONS = {
  Construction,
  Trash2,
  Lightbulb,
  Droplets,
  Waves,
  Trees,
};

export function Home() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [issues, setIssues] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({
    totalReports: 0,
    inProgress: 0,
    resolved: 0,
    verifiedAuthorities: 0,
  });
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async ({ silent = false } = {}) => {
    try {
      const [issueRows, catRows, statRows] = await Promise.all([
        issueService.listIssues({ sortBy: 'newest' }, profile?.id || null),
        issueService.listCategories(),
        issueService.getPlatformStats(),
      ]);
      setIssues(issueRows);
      setCategories(catRows);
      setStats(statRows);
    } catch (err) {
      if (!silent) toast.error(err.message || 'Unable to load CivicFix feed');
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useRealtimeRefresh(() => loadData({ silent: true }));

  const handleVote = async (issueId) => {
    if (!profile) {
      toast.info('Sign in to support existing community reports.');
      navigate(ROUTES.LOGIN);
      return;
    }
    try {
      await issueService.toggleVote(issueId, profile.id);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="bg-[#F5F5F7]">
      {/* Hero Section */}
      <section className="border-b border-slate-200/70 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#DCECE3] px-3.5 py-1 text-xs font-semibold text-[#126E4B]">
              <MapPin className="h-3.5 w-3.5" />
              India-wide Civic Transparency Platform
            </span>

            <h1 className="mt-6 text-4xl font-semibold tracking-tight text-[#172033] sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              Report Problems.
              <br />
              <span className="text-[#16865C]">Improve Communities.</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              CivicFix connects citizens across India with verified local authorities. Document local
              civic issues with photographic evidence, pinpoint them on an interactive map, and track
              every official update on a permanent public timeline.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <Link to={ROUTES.REPORT}>
                <Button size="lg">
                  <PlusCircle className="h-5 w-5" />
                  Report Issue
                </Button>
              </Link>
              <Link to={ROUTES.EXPLORE}>
                <Button variant="secondary" size="lg">
                  <Compass className="h-5 w-5" />
                  Explore Reports
                </Button>
              </Link>
            </div>

            <p className="mx-auto mt-6 max-w-xl rounded-xl bg-[#F5F5F7] px-4 py-2.5 text-xs text-slate-500">
              Independent civic platform: submitting a report on CivicFix creates a public tracking
              record and notifies verified platform authorities; it does not directly file a
              statutory municipal grievance.
            </p>
          </div>
        </div>
      </section>

      {/* Live Statistics Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          {[
            { label: 'Total Civic Reports', value: stats.totalReports, tone: 'text-[#172033]' },
            { label: 'Active & In Progress', value: stats.inProgress, tone: 'text-indigo-700' },
            { label: 'Resolved & Closed', value: stats.resolved, tone: 'text-[#16865C]' },
            { label: 'Verified Authorities', value: stats.verifiedAuthorities, tone: 'text-[#172033]' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
            >
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                {stat.label}
              </p>
              <p className={`mt-2 text-3xl font-semibold tracking-tight ${stat.tone}`}>
                {loading ? '—' : stat.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Issue Categories */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#172033]">
              Issue Categories
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Select a category to browse active neighborhood reports and status updates.
            </p>
          </div>
          <Link
            to={ROUTES.EXPLORE}
            className="inline-flex items-center gap-1 text-sm font-medium text-[#16865C] hover:underline"
          >
            Browse all reports
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.icon] || Construction;
            return (
              <Link
                key={cat.id}
                to={`${ROUTES.EXPLORE}?category=${cat.id}`}
                className="group flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#16865C]/40 hover:shadow-md"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#DCECE3] text-[#16865C] transition-colors group-hover:bg-[#16865C] group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#172033]">{cat.name}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-500">{cat.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recent Civic Reports */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#172033]">
              Recent Civic Reports
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Latest submissions from citizens across Indian cities and towns.
            </p>
          </div>
          <Link
            to={ROUTES.EXPLORE}
            className="inline-flex items-center gap-1 text-sm font-medium text-[#16865C] hover:underline"
          >
            View full directory
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6">
          {loading ? (
            <CardSkeletonGrid count={3} />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {issues.slice(0, 6).map((issue) => (
                <IssueCard key={issue.id} issue={issue} onVote={handleVote} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Interactive Map Preview */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-[#172033]">
                Live India Issue Map
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Click any color-coded pin to inspect tracking status and jump directly to the full
                timeline.
              </p>
            </div>
            <Link to={ROUTES.EXPLORE}>
              <Button variant="secondary" size="sm">
                Open Map Explorer
              </Button>
            </Link>
          </div>

          <IssueMap issues={issues} height="h-[420px]" />
        </div>
      </section>

      {/* About CivicFix & How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-white p-8 shadow-xs border border-slate-200/80 sm:p-10">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-[#172033]">
              Built for transparent civic resolution
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Every issue follows a permanent, auditable lifecycle—never silently overwritten—so
              citizens and verified authorities stay aligned from submission to closure.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                icon: PlusCircle,
                title: '1. Pin & Document',
                desc: 'Submit a clear photo, select a category and jurisdiction, and drop an exact map pin.',
              },
              {
                icon: ShieldCheck,
                title: '2. Verify & Assign',
                desc: 'Platform administrators verify official authority credentials and route cases cleanly.',
              },
              {
                icon: CheckCircle2,
                title: '3. Track & Resolve',
                desc: 'Verified authorities publish progress notes and resolution evidence on a permanent timeline.',
              },
            ].map((step) => {
              const StepIcon = step.icon;
              return (
                <div key={step.title} className="rounded-2xl bg-[#F5F5F7] p-6">
                  <StepIcon className="h-6 w-6 text-[#16865C]" />
                  <h3 className="mt-4 text-base font-semibold text-[#172033]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
