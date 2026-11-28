import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { userService } from '../../services/userService';

export function Profile() {
  const { profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setPhone(profile?.phone || '');
  }, [profile?.full_name, profile?.phone]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await userService.updateProfile(profile.id, { fullName, phone });
      await refreshProfile();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <h1 className="text-xl font-semibold text-[#172033]">Personal Profile</h1>
        <p className="mt-1 text-xs text-slate-500">
          Your phone number and email are kept private and never exposed on public reports.
        </p>

        <form onSubmit={handleSaveProfile} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-600">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">Email</label>
            <input
              type="email"
              disabled
              value={profile?.email || ''}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 text-sm text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXXXXXXX"
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
            />
          </div>
          <div className="flex items-end">
            <Button type="submit" loading={savingProfile}>
              Save Profile
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
