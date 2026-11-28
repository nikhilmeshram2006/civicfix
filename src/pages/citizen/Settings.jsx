import { useState } from 'react';
import { Download, KeyRound, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../services/authService';
import { userService } from '../../services/userService';
import { GRIEVANCE_CONTACT } from '../../utils/constants';

export function Settings() {
  const { profile } = useAuth();
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const payload = await userService.exportPersonalData(profile.id);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `civicfix-personal-data-${profile.id.slice(0, 8)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Personal data export downloaded');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setExporting(false);
    }
  };

  const handlePasswordReset = async () => {
    try {
      const res = await authService.resetPassword(profile.email);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
        <h1 className="text-xl font-semibold text-[#172033]">Account & Privacy Settings</h1>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#F5F5F7] p-4">
          <div>
            <p className="text-sm font-semibold text-[#172033]">Password & Recovery</p>
            <p className="text-xs text-slate-500">
              Send a secure password reset link to {profile?.email}.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={handlePasswordReset}>
            <KeyRound className="h-4 w-4" />
            Send Reset Link
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#F5F5F7] p-4">
          <div>
            <p className="text-sm font-semibold text-[#172033]">
              Download Personal Data (DPDP Act)
            </p>
            <p className="text-xs text-slate-500">
              Export your profile, submitted issues, and comments in JSON format.
            </p>
          </div>
          <Button variant="secondary" size="sm" loading={exporting} onClick={handleExport}>
            <Download className="h-4 w-4" />
            Export My Data
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50/60 p-4">
          <div>
            <p className="text-sm font-semibold text-red-800">Request Account & Data Deletion</p>
            <p className="text-xs text-red-700/80">
              Contact {GRIEVANCE_CONTACT.email} from your registered address to erase personal
              identifiers while preserving anonymized civic logs.
            </p>
          </div>
          <a href={`mailto:${GRIEVANCE_CONTACT.email}?subject=CivicFix%20Account%20Deletion%20Request`}>
            <Button variant="outline" size="sm">
              <Trash2 className="h-4 w-4 text-red-600" />
              Request Deletion
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}
