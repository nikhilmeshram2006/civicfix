import { useCallback, useEffect, useState } from 'react';
import { Search, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';
import { useAuth } from '../../hooks/useAuth';
import { useRealtimeRefresh } from '../../hooks/useRealtime';
import { adminService } from '../../services/adminService';
import { issueService } from '../../services/issueService';
import { formatDate } from '../../utils/formatDate';

export function Users() {
  const { profile: currentAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [jurisdictions, setJurisdictions] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [govForm, setGovForm] = useState({
    fullName: '',
    email: '',
    password: '',
    jurisdictionId: '',
  });
  const [creatingGov, setCreatingGov] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [userRows, jurRows] = await Promise.all([
        adminService.listUsers(),
        issueService.listJurisdictions(),
      ]);
      setUsers(userRows);
      setJurisdictions(jurRows.filter((j) => ['municipal', 'panchayat', 'district'].includes(j.type)));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useRealtimeRefresh(() => load({ silent: true }));

  const handleCreateGov = async (e) => {
    e.preventDefault();
    setCreatingGov(true);
    try {
      await adminService.createGovAccount(govForm);
      toast.success(`Private official account created for ${govForm.email}`);
      setGovForm({ fullName: '', email: '', password: '', jurisdictionId: '' });
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreatingGov(false);
    }
  };

  const handleRoleChange = async (userId, nextRole) => {
    try {
      await adminService.updateUser(userId, { role: nextRole }, currentAdmin.id);
      toast.success('User role updated');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleActive = async (user) => {
    if (user.id === currentAdmin.id) {
      toast.error('You cannot suspend your own active session.');
      return;
    }
    try {
      await adminService.updateUser(user.id, { is_active: !user.is_active }, currentAdmin.id);
      toast.success(user.is_active ? 'User suspended' : 'User reactivated');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <Loader label="Loading users & officials..." />;

  const filtered = users.filter((u) => {
    if (roleFilter && u.role !== roleFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${u.full_name} ${u.email}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#172033]">User & Official Access</h1>
        <p className="text-sm text-slate-500">
          Provision private government official accounts for authorized personnel and manage citizen
          accounts.
        </p>
      </div>

      {/* Private Invite-Only Government Account Provisioning */}
      <form
        onSubmit={handleCreateGov}
        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-[#16865C]" />
          <h2 className="text-sm font-semibold text-[#172033]">
            Create Private Government Account
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            required
            placeholder="Official Full Name & Ward"
            value={govForm.fullName}
            onChange={(e) => setGovForm((p) => ({ ...p, fullName: e.target.value }))}
            className="h-10 rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
          />
          <input
            type="email"
            required
            placeholder="official@department.gov.in"
            value={govForm.email}
            onChange={(e) => setGovForm((p) => ({ ...p, email: e.target.value }))}
            className="h-10 rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Password (8+ chars)"
            value={govForm.password}
            onChange={(e) => setGovForm((p) => ({ ...p, password: e.target.value }))}
            className="h-10 rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
          />
          <select
            value={govForm.jurisdictionId}
            onChange={(e) => setGovForm((p) => ({ ...p, jurisdictionId: e.target.value }))}
            className="h-10 rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
          >
            <option value="">Select jurisdiction (optional)</option>
            {jurisdictions.map((j) => (
              <option key={j.id} value={j.id}>
                {j.name} ({j.state_code})
              </option>
            ))}
          </select>
        </div>

        <Button type="submit" size="sm" loading={creatingGov}>
          <UserPlus className="h-4 w-4" />
          Provision Private Official Account
        </Button>
      </form>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="relative flex-1 min-w-55">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users by name or email..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-[#F5F5F7] px-3 text-sm"
        >
          <option value="">All Roles</option>
          <option value="citizen">Citizen</option>
          <option value="authority">Government Official</option>
          <option value="admin">Moderator</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-[#F5F5F7] text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Jurisdiction</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <p className="font-medium text-[#172033]">{u.full_name}</p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    disabled={u.id === currentAdmin?.id}
                    className="rounded-lg border border-slate-200 bg-[#F5F5F7] px-2.5 py-1 text-xs font-medium"
                  >
                    <option value="citizen">Citizen</option>
                    <option value="authority">Government Official</option>
                    <option value="admin">Moderator</option>
                  </select>
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">
                  {u.jurisdiction?.name || '—'}
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{formatDate(u.created_at)}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      u.is_active ? 'bg-[#DCECE3] text-[#126E4B]' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {u.is_active ? 'Active' : 'Suspended'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={u.id === currentAdmin?.id}
                    onClick={() => handleToggleActive(u)}
                  >
                    {u.is_active ? 'Suspend' : 'Activate'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
