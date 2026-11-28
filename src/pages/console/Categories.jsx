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
import { categorySchema } from '../../utils/validators';

export function Categories() {
  const { profile } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', description: '', icon: 'Construction' },
  });

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const rows = await issueService.listCategories({ includeInactive: true });
      setCategories(rows);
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
      await adminService.createCategory(values, profile.id);
      toast.success('Category created');
      reset();
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggle = async (cat) => {
    try {
      await adminService.toggleCategory(cat.id, !cat.is_active, profile.id);
      toast.success(cat.is_active ? 'Category deactivated' : 'Category activated');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <Loader label="Loading issue categories..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#172033]">Category Management</h1>
        <p className="text-sm text-slate-500">
          Add or toggle civic issue categories available in the citizen reporting flow.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onCreate)}
        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4"
      >
        <h2 className="text-sm font-semibold text-[#172033]">Add Issue Category</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <input
              type="text"
              placeholder="Category Name"
              {...register('name')}
              className="h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
            />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
          </div>

          <div>
            <select
              {...register('icon')}
              className="h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
            >
              <option value="Construction">Road / Infrastructure</option>
              <option value="Trash2">Waste Management</option>
              <option value="Lightbulb">Lighting & Electricity</option>
              <option value="Droplets">Water Supply</option>
              <option value="Waves">Drainage & Sanitation</option>
              <option value="Trees">Parks & Facilities</option>
            </select>
          </div>

          <Button type="submit" loading={isSubmitting}>
            <Plus className="h-4 w-4" />
            Add Category
          </Button>
        </div>
        <div>
          <input
            type="text"
            placeholder="Concise description of issues covered..."
            {...register('description')}
            className="h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>
          )}
        </div>
      </form>

      <div className="space-y-3">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
          >
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-[#172033]">{cat.name}</h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    cat.is_active ? 'bg-[#DCECE3] text-[#126E4B]' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {cat.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">{cat.description}</p>
            </div>

            <Button variant="outline" size="sm" onClick={() => handleToggle(cat)}>
              {cat.is_active ? 'Deactivate' : 'Activate'}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
