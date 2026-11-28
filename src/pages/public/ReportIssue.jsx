import { useCallback, useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, ArrowBigUp, ExternalLink, ImagePlus, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { IssueStatus } from '../../components/issues/IssueStatus';
import { LocationPicker } from '../../components/maps/LocationPicker';
import { useAuth } from '../../hooks/useAuth';
import { useRealtimeRefresh } from '../../hooks/useRealtime';
import { issueService } from '../../services/issueService';
import { PRIORITY_LIST } from '../../utils/constants';
import { formatDistance, haversineMeters, matchJurisdictionFromGeo } from '../../utils/geo';
import { reportIssueSchema, validateImageFile } from '../../utils/validators';

export function ReportIssue() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [jurisdictions, setJurisdictions] = useState([]);
  const [openIssues, setOpenIssues] = useState([]);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(reportIssueSchema),
    defaultValues: {
      title: '',
      categoryId: '',
      priority: 'medium',
      jurisdictionId: '',
      address: '',
      description: '',
      latitude: 19.076,
      longitude: 72.8777,
    },
  });

  const lat = watch('latitude');
  const lng = watch('longitude');
  const selectedCategoryId = watch('categoryId');

  const loadReferenceData = useCallback(async () => {
    try {
      const [cats, jurs, issues] = await Promise.all([
        issueService.listCategories(),
        issueService.listJurisdictions(),
        issueService.listIssues({ sortBy: 'newest' }, profile?.id || null),
      ]);
      setCategories(cats);
      setJurisdictions(jurs);
      setOpenIssues(
        issues.filter((item) => !['closed', 'rejected', 'duplicate'].includes(item.status))
      );
    } catch {
      // keep form functional if open issue lookup fails
    }
  }, [profile?.id]);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  useRealtimeRefresh(() => loadReferenceData());

  const localBodies = useMemo(
    () => jurisdictions.filter((j) => ['municipal', 'panchayat'].includes(j.type)),
    [jurisdictions]
  );

  const nearbyMatches = useMemo(() => {
    if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return [];
    return openIssues
      .map((issue) => ({
        ...issue,
        distanceMeters: haversineMeters(lat, lng, issue.latitude, issue.longitude),
      }))
      .filter((issue) => {
        if (issue.distanceMeters <= 500) return true;
        if (selectedCategoryId && issue.category_id === selectedCategoryId) {
          return issue.distanceMeters <= 1500;
        }
        return false;
      })
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
      .slice(0, 3);
  }, [lat, lng, selectedCategoryId, openIssues]);

  const handleLocationResolved = (place, { fromSearch = false } = {}) => {
    if (!place) return;
    const currentAddress = (getValues('address') || '').trim();
    if (place.displayName && (fromSearch || !currentAddress)) {
      setValue('address', place.displayName.slice(0, 240), { shouldValidate: true });
    }
    const matchedJurisdictionId = matchJurisdictionFromGeo(place, localBodies);
    const currentJur = getValues('jurisdictionId');
    if (matchedJurisdictionId && (fromSearch || !currentJur)) {
      setValue('jurisdictionId', matchedJurisdictionId, { shouldValidate: true });
    }
  };

  const handleSupportNearby = async (issueId) => {
    if (!profile?.id) return;
    try {
      await issueService.toggleVote(issueId, profile.id);
      await loadReferenceData();
      toast.success('Updated community support');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleFilesSelected = (e) => {
    const selected = Array.from(e.target.files || []);
    const valid = [];
    for (const file of selected) {
      const err = validateImageFile(file);
      if (err) {
        toast.error(err);
      } else {
        valid.push(file);
      }
    }
    if (!valid.length) return;
    const nextFiles = [...files, ...valid].slice(0, 4);
    setFiles(nextFiles);
    setPreviews(nextFiles.map((f) => URL.createObjectURL(f)));
  };

  const removeFile = (index) => {
    const next = files.filter((_, idx) => idx !== index);
    setFiles(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  };

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const created = await issueService.createIssue(values, files, profile);
      toast.success(`Report ${created.tracking_number} submitted!`);
      navigate(`/issues/${created.id}`);
    } catch (err) {
      toast.error(err.message || 'Could not submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-[#172033]">
          Report a Civic Issue
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Provide accurate details, a photograph, and an exact map pin so local authorities can
          verify and resolve the issue quickly.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-6">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-5">
          <h2 className="text-base font-semibold text-[#172033]">1. Issue Details</h2>

          <div>
            <label htmlFor="title" className="block text-sm font-medium text-[#172033]">
              Issue Title
            </label>
            <input
              id="title"
              type="text"
              placeholder="e.g., Water pipe leakage near MG Road Metro Exit"
              {...register('title')}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3.5 text-sm text-[#172033] focus:border-[#16865C] focus:bg-white focus:outline-none"
            />
            {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="categoryId" className="block text-sm font-medium text-[#172033]">
                Category
              </label>
              <select
                id="categoryId"
                {...register('categoryId')}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm text-[#172033] focus:border-[#16865C] focus:bg-white focus:outline-none"
              >
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.categoryId && (
                <p className="mt-1 text-xs text-red-600">{errors.categoryId.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="priority" className="block text-sm font-medium text-[#172033]">
                Urgency / Priority
              </label>
              <select
                id="priority"
                {...register('priority')}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm text-[#172033] focus:border-[#16865C] focus:bg-white focus:outline-none"
              >
                {PRIORITY_LIST.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-[#172033]">
              Detailed Description
            </label>
            <textarea
              id="description"
              rows={4}
              placeholder="Describe the exact problem, duration, safety impact, and nearby landmarks..."
              {...register('description')}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] p-3.5 text-sm text-[#172033] focus:border-[#16865C] focus:bg-white focus:outline-none"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-5">
          <h2 className="text-base font-semibold text-[#172033]">2. Jurisdiction & Map Pin</h2>

          <LocationPicker
            latitude={lat}
            longitude={lng}
            nearbyIssues={nearbyMatches}
            onLocationResolved={handleLocationResolved}
            onChange={(nextLat, nextLng) => {
              setValue('latitude', nextLat, { shouldValidate: true });
              setValue('longitude', nextLng, { shouldValidate: true });
            }}
          />

          {/* Nearby Possible Duplicate Detector */}
          {nearbyMatches.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <h3 className="text-sm font-semibold text-[#172033]">
                    Possible Nearby Reports Already Open ({nearbyMatches.length})
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    If one of these matches your issue, upvoting it concentrates community support
                    instead of splitting duplicates. You can still submit if yours is separate.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {nearbyMatches.map((near) => (
                  <div
                    key={near.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-white p-3.5"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-500">
                          {near.tracking_number}
                        </span>
                        <IssueStatus status={near.status} />
                        <span className="text-xs font-medium text-amber-700">
                          {formatDistance(near.distanceMeters)}
                        </span>
                      </div>
                      <p className="truncate text-sm font-semibold text-[#172033]">{near.title}</p>
                      <p className="truncate text-xs text-slate-500">{near.address}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={near.has_voted ? 'primary' : 'secondary'}
                        onClick={() => handleSupportNearby(near.id)}
                      >
                        <ArrowBigUp className={`h-4 w-4 ${near.has_voted ? 'fill-current' : ''}`} />
                        Support ({near.vote_count})
                      </Button>

                      <Link
                        to={`/issues/${near.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button type="button" size="sm" variant="outline">
                          View
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="jurisdictionId" className="block text-sm font-medium text-[#172033]">
                Municipal / Panchayat Jurisdiction
              </label>
              <select
                id="jurisdictionId"
                {...register('jurisdictionId')}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm text-[#172033] focus:border-[#16865C] focus:bg-white focus:outline-none"
              >
                <option value="">Select municipal or panchayat body</option>
                {localBodies.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.name} ({j.state_code})
                  </option>
                ))}
              </select>
              {errors.jurisdictionId && (
                <p className="mt-1 text-xs text-red-600">{errors.jurisdictionId.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="address" className="block text-sm font-medium text-[#172033]">
                Street Address, Landmark & PIN Code
              </label>
              <input
                id="address"
                type="text"
                placeholder="e.g., SV Road, Andheri West, Mumbai 400058"
                {...register('address')}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3.5 text-sm text-[#172033] focus:border-[#16865C] focus:bg-white focus:outline-none"
              />
              {errors.address && (
                <p className="mt-1 text-xs text-red-600">{errors.address.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="latitude" className="block text-xs font-medium text-slate-500">
                Latitude
              </label>
              <input
                id="latitude"
                type="number"
                step="0.000001"
                {...register('latitude')}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
              />
              {errors.latitude && (
                <p className="mt-1 text-xs text-red-600">{errors.latitude.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="longitude" className="block text-xs font-medium text-slate-500">
                Longitude
              </label>
              <input
                id="longitude"
                type="number"
                step="0.000001"
                {...register('longitude')}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
              />
              {errors.longitude && (
                <p className="mt-1 text-xs text-red-600">{errors.longitude.message}</p>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-semibold text-[#172033]">
            3. Photographic Evidence (Optional, up to 4 images)
          </h2>
          <p className="text-xs text-slate-500">
            JPEG, PNG, or WebP up to 5 MB each. Executable files are strictly blocked.
          </p>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-[#F5F5F7] p-6 text-center hover:border-[#16865C]/60 transition-colors">
            <ImagePlus className="h-7 w-7 text-[#16865C]" />
            <span className="mt-2 text-sm font-medium text-[#172033]">
              Click to select photographs
            </span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFilesSelected}
              className="hidden"
            />
          </label>

          {previews.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {previews.map((src, idx) => (
                <div key={src} className="relative overflow-hidden rounded-xl border border-slate-200">
                  <img src={src} alt={`Upload preview ${idx + 1}`} className="h-28 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    aria-label="Remove image"
                    className="absolute right-1.5 top-1.5 rounded-lg bg-white/90 p-1 text-red-600 shadow-xs hover:bg-white cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3">
          <Button type="submit" size="lg" loading={submitting}>
            Submit Civic Report
          </Button>
        </div>
      </form>
    </div>
  );
}
