import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { issueService } from '../../services/issueService';
import { userService } from '../../services/userService';

export function AuthorityProfile() {
  const { profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [jurisdictionName, setJurisdictionName] = useState('Assigned Jurisdiction');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setPhone(profile?.phone || '');
    if (profile?.jurisdiction_id) {
      issueService
        .listJurisdictions()
        .then((jurs) => {
          const found = jurs.find((j) => j.id === profile.jurisdiction_id);
          if (found) setJurisdictionName(`${found.name} (${found.state_code})`);
        })
        .catch(() => {});
    }
  }, [profile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await userService.updateProfile(profile.id, { fullName, phone });
      await refreshProfile();
      toast.success('Authority profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#16865C]/30 bg-[#DCECE3]/50 p-5 flex items-center gap-3">
        <ShieldCheck className="h-6 w-6 text-[#16865C]" />
        <div>
          <p className="text-sm font-semibold text-[#172033]">Verified Authority Account</p>
          <p className="text-xs text-[#126E4B]">Assigned Jurisdiction: {jurisdictionName}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <h1 className="text-xl font-semibold text-[#172033]">Authority Profile</h1>
        <form onSubmit={handleSave} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-600">Display Name & Title</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">Official Email</label>
            <input
              type="email"
              disabled
              value={profile?.email || ''}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 text-sm text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">Contact Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
            />
          </div>
          <div className="flex items-end">
            <Button type="submit" loading={saving}>
              Save Profile
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
