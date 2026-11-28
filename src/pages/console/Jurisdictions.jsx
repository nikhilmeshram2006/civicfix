import { useCallback, useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';
import { useAuth } from '../../hooks/useAuth';
import { useRealtimeRefresh } from '../../hooks/useRealtime';
import { adminService } from '../../services/adminService';
import { issueService } from '../../services/issueService';
import { jurisdictionSchema } from '../../utils/validators';

export function Jurisdictions() {
  const { profile } = useAuth();
  const [jurisdictions, setJurisdictions] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(jurisdictionSchema),
    defaultValues: {
      name: '',
      type: 'municipal',
      stateCode: 'MH',
      districtCode: '',
      parentId: '',
    },
  });

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const rows = await issueService.listJurisdictions();
      setJurisdictions(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeRefresh(() => load({ silent: true }));

  const onCreate = async (values) => {
    try {
      await adminService.createJurisdiction(values, profile.id);
      toast.success('Jurisdiction added');
      reset();
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <Loader label="Loading India jurisdictions..." />;

  const filtered = typeFilter
    ? jurisdictions.filter((j) => j.type === typeFilter)
    : jurisdictions;

  const parents = jurisdictions.filter((j) => ['state', 'district'].includes(j.type));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#172033]">Jurisdiction Management</h1>
        <p className="text-sm text-slate-500">
          Maintain Indian states, districts, municipal corporations, and gram panchayats.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onCreate)}
        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4"
      >
        <h2 className="text-sm font-semibold text-[#172033]">Add Jurisdiction</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <input
              type="text"
              placeholder="e.g., Surat Municipal Corporation"
              {...register('name')}
              className="h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
            />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
          </div>

          <select
            {...register('type')}
            className="h-10 rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
          >
            <option value="state">State</option>
            <option value="district">District</option>
            <option value="municipal">Municipal Body</option>
            <option value="panchayat">Gram Panchayat</option>
          </select>

          <div>
            <input
              type="text"
              placeholder="State Code (GJ)"
              {...register('stateCode')}
              className="h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm uppercase"
            />
            {errors.stateCode && (
              <p className="mt-1 text-xs text-red-600">{errors.stateCode.message}</p>
            )}
          </div>

          <select
            {...register('parentId')}
            className="h-10 rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
          >
            <option value="">Parent (optional)</option>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.type})
              </option>
            ))}
          </select>
        </div>

        <Button type="submit" size="sm" loading={isSubmitting}>
          <Plus className="h-4 w-4" />
          Create Jurisdiction
        </Button>
      </form>

      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">
          {filtered.length} jurisdictions listed
        </span>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs"
        >
          <option value="">All Levels</option>
          <option value="state">States</option>
          <option value="district">Districts</option>
          <option value="municipal">Municipal Bodies</option>
          <option value="panchayat">Panchayats</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-[#F5F5F7] text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Level</th>
              <th className="px-4 py-3">State Code</th>
              <th className="px-4 py-3">District Code</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((j) => (
              <tr key={j.id}>
                <td className="px-4 py-3 font-medium text-[#172033]">{j.name}</td>
                <td className="px-4 py-3 capitalize text-xs text-slate-600">{j.type}</td>
                <td className="px-4 py-3 font-mono text-xs">{j.state_code}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-500">
                  {j.district_code || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
