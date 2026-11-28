import { RotateCcw, Search } from 'lucide-react';
import { ISSUE_STATUS_LIST, PRIORITY_LIST } from '../../utils/constants';

export function IssueFilters({ filters, onChange, categories = [], jurisdictions = [] }) {
  const states = jurisdictions.filter((j) => j.type === 'state');

  const update = (key, value) => {
    onChange({ ...filters, [key]: value });
  };

  const handleReset = () => {
    onChange({
      search: '',
      categoryId: '',
      status: '',
      stateCode: '',
      priority: '',
      sortBy: 'newest',
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.search || ''}
            onChange={(e) => update('search', e.target.value)}
            placeholder="Search by tracking ID, area, or title..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] pl-10 pr-3 text-sm text-[#172033] placeholder:text-slate-400 focus:border-[#16865C] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={filters.categoryId || ''}
          onChange={(e) => update('categoryId', e.target.value)}
          aria-label="Filter by category"
          className="h-10 rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm text-[#172033] focus:border-[#16865C] focus:bg-white focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={filters.status || ''}
          onChange={(e) => update('status', e.target.value)}
          aria-label="Filter by status"
          className="h-10 rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm text-[#172033] focus:border-[#16865C] focus:bg-white focus:outline-none"
        >
          <option value="">All Statuses</option>
          {ISSUE_STATUS_LIST.map((st) => (
            <option key={st.value} value={st.value}>
              {st.label}
            </option>
          ))}
        </select>

        <select
          value={filters.stateCode || ''}
          onChange={(e) => update('stateCode', e.target.value)}
          aria-label="Filter by state"
          className="h-10 rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm text-[#172033] focus:border-[#16865C] focus:bg-white focus:outline-none"
        >
          <option value="">All India States</option>
          {states.map((st) => (
            <option key={st.id} value={st.state_code}>
              {st.name} ({st.state_code})
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <select
            value={filters.priority || ''}
            onChange={(e) => update('priority', e.target.value)}
            aria-label="Filter by priority"
            className="h-10 flex-1 rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm text-[#172033] focus:border-[#16865C] focus:bg-white focus:outline-none"
          >
            <option value="">Any Priority</option>
            {PRIORITY_LIST.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleReset}
            title="Reset filters"
            aria-label="Reset filters"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-[#172033] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span>Use filters to narrow civic reports across India.</span>
        <div className="flex items-center gap-2">
          <label htmlFor="sortBy" className="font-medium text-slate-600">
            Sort:
          </label>
          <select
            id="sortBy"
            value={filters.sortBy || 'newest'}
            onChange={(e) => update('sortBy', e.target.value)}
            className="rounded-lg border border-slate-200 bg-[#F5F5F7] px-2.5 py-1 text-xs font-medium text-[#172033] focus:outline-none"
          >
            <option value="newest">Newest first</option>
            <option value="most_voted">Most supported</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
      </div>
    </div>
  );
}
