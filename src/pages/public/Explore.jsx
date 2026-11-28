import { useEffect, useState } from 'react';
import { LayoutGrid, Map as MapIcon, PlusCircle } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { CardSkeletonGrid } from '../../components/common/Loader';
import { IssueCard } from '../../components/issues/IssueCard';
import { IssueFilters } from '../../components/issues/IssueFilters';
import { IssueMap } from '../../components/maps/IssueMap';
import { useAuth } from '../../hooks/useAuth';
import { useIssues } from '../../hooks/useIssues';
import { issueService } from '../../services/issueService';
import { ROUTES } from '../../utils/constants';

export function Explore() {
  const [searchParams] = useSearchParams();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState('list');

  const initialCategory = searchParams.get('category') || '';
  const { issues, categories, jurisdictions, filters, setFilters, loading, error, refresh } =
    useIssues({ categoryId: initialCategory, sortBy: 'newest' });

  useEffect(() => {
    const cat = searchParams.get('category') || '';
    if (cat && cat !== filters.categoryId) {
      setFilters((prev) => ({ ...prev, categoryId: cat }));
    }
  }, [searchParams]);

  const handleVote = async (issueId) => {
    if (!profile) {
      toast.info('Please sign in to upvote civic issues.');
      navigate(ROUTES.LOGIN);
      return;
    }
    try {
      await issueService.toggleVote(issueId, profile.id);
      await refresh();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#172033]">
            Explore Civic Issues
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter, and inspect public civic reports across India.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                viewMode === 'list' ? 'bg-[#172033] text-white' : 'text-slate-600 hover:text-[#172033]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                viewMode === 'map' ? 'bg-[#172033] text-white' : 'text-slate-600 hover:text-[#172033]'
              }`}
            >
              <MapIcon className="h-4 w-4" />
              Map
            </button>
          </div>

          <Link to={ROUTES.REPORT}>
            <Button size="sm">
              <PlusCircle className="h-4 w-4" />
              Report Issue
            </Button>
          </Link>
        </div>
      </div>

      <div className="mt-6">
        <IssueFilters
          filters={filters}
          onChange={setFilters}
          categories={categories}
          jurisdictions={jurisdictions}
        />
      </div>

      <div className="mt-6 flex items-center justify-between text-xs font-medium text-slate-500">
        <span>
          Showing {issues.length} {issues.length === 1 ? 'report' : 'reports'}
        </span>
      </div>

      {error && (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="mt-4">
        {loading ? (
          <CardSkeletonGrid count={6} />
        ) : issues.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center shadow-xs">
            <h3 className="text-lg font-semibold text-[#172033]">No matching reports found</h3>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing your filters or submit a new civic report in this area.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Button
                variant="secondary"
                onClick={() =>
                  setFilters({
                    search: '',
                    categoryId: '',
                    status: '',
                    stateCode: '',
                    priority: '',
                    sortBy: 'newest',
                  })
                }
              >
                Reset Filters
              </Button>
              <Link to={ROUTES.REPORT}>
                <Button>Report New Issue</Button>
              </Link>
            </div>
          </div>
        ) : viewMode === 'map' ? (
          <IssueMap issues={issues} height="h-[580px]" fitBounds />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {issues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} onVote={handleVote} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
