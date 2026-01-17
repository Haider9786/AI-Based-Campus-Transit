import { User, Bell, Shield, Database, Users, Mail } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export function Settings() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingSecurity, setSavingSecurity] = useState(false);
  const [savingBackup, setSavingBackup] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [profile, setProfile] = useState({
    name: '',
    email: '',
    phone: '',
    department: '',
  });

  const [prefs, setPrefs] = useState({
    sos: true,
    maintenance: true,
    complaints: true,
    feePayments: false,
    emailSummaries: true,
  });

  const [security, setSecurity] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });

  const [lastBackupAt, setLastBackupAt] = useState(null);

  const [users, setUsers] = useState([]);
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'manager' });

  const supportEmail = useMemo(() => 'support@campustransit.edu', []);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        setSuccess('');

        const me = await adminApi.me();
        if (!mounted) return;

        setProfile({
          name: me?.name || '',
          email: me?.email || '',
          phone: me?.phone || '',
          department: me?.department || '',
        });

        setPrefs({
          sos: me?.notificationPrefs?.sos ?? true,
          maintenance: me?.notificationPrefs?.maintenance ?? true,
          complaints: me?.notificationPrefs?.complaints ?? true,
          feePayments: me?.notificationPrefs?.feePayments ?? false,
          emailSummaries: me?.notificationPrefs?.emailSummaries ?? true,
        });

        setLastBackupAt(me?.lastBackupAt || null);

        if (user?.role === 'admin') {
          const list = await adminApi.listUsers();
          if (!mounted) return;
          setUsers(Array.isArray(list) ? list : []);
        }
      } catch (e) {
        if (!mounted) return;
        setError(e?.message || 'Failed to load settings');
      } finally {
        if (!mounted) return;
        setLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, []);

  const updateProfile = async () => {
    try {
      setSavingProfile(true);
      setError('');
      setSuccess('');

      const updated = await adminApi.updateMe({
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        department: profile.department,
        notificationPrefs: prefs,
      });

      localStorage.setItem('adminUser', JSON.stringify({
        id: updated.id || updated._id || user?.id,
        name: updated.name,
        email: updated.email,
        role: updated.role || user?.role,
      }));

      setSuccess('Profile updated successfully');
    } catch (e) {
      setError(e?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const deleteUser = async (id, email) => {
    try {
      setError('');
      setSuccess('');

      const ok = window.confirm(`Delete user ${email || ''}?`);
      if (!ok) return;

      await adminApi.removeUser(id);
      setUsers((prev) => prev.filter((u) => String(u._id || u.id) !== String(id)));
      setSuccess('User deleted successfully');
    } catch (e) {
      setError(e?.message || 'Failed to delete user');
    }
  };

  const changePassword = async () => {
    try {
      setSavingSecurity(true);
      setError('');
      setSuccess('');

      if (!security.currentPassword || !security.newPassword || !security.confirmNewPassword) {
        setError('Please fill all password fields');
        return;
      }
      if (security.newPassword.length < 6) {
        setError('New password must be at least 6 characters');
        return;
      }
      if (security.newPassword !== security.confirmNewPassword) {
        setError('New password and confirm password do not match');
        return;
      }

      await adminApi.changePassword({
        currentPassword: security.currentPassword,
        newPassword: security.newPassword,
      });

      setSecurity({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      setSuccess('Password updated successfully');
    } catch (e) {
      setError(e?.message || 'Failed to change password');
    } finally {
      setSavingSecurity(false);
    }
  };

  const createBackup = async () => {
    try {
      setSavingBackup(true);
      setError('');
      setSuccess('');

      const resp = await adminApi.createBackup();
      setLastBackupAt(resp?.lastBackupAt || new Date().toISOString());
      setSuccess('Backup created successfully');
    } catch (e) {
      setError(e?.message || 'Failed to create backup');
    } finally {
      setSavingBackup(false);
    }
  };

  const contactSupport = () => {
    const subject = encodeURIComponent('Campus Transit Admin Support');
    const body = encodeURIComponent(`Hello Support,\n\nI need help with: \n\nAdmin: ${user?.email || ''}\n`);
    window.location.href = `mailto:${supportEmail}?subject=${subject}&body=${body}`;
  };

  const createUser = async () => {
    try {
      setCreatingUser(true);
      setError('');
      setSuccess('');

      if (!newUser.name || !newUser.email || !newUser.password) {
        setError('Please fill name, email and password');
        return;
      }
      if (newUser.password.length < 6) {
        setError('Password must be at least 6 characters');
        return;
      }

      const created = await adminApi.createUser({
        name: newUser.name,
        email: newUser.email,
        password: newUser.password,
        role: newUser.role,
      });

      setUsers((prev) => [created, ...prev]);
      setNewUser({ name: '', email: '', password: '', role: 'manager' });
      setShowAddUser(false);
      setSuccess('User created successfully');
    } catch (e) {
      setError(e?.message || 'Failed to create user');
    } finally {
      setCreatingUser(false);
    }
  };

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-slate-900">Settings</h1>
        <p className="text-slate-600 mt-1">Manage system configuration and preferences</p>
      </div>

      {(error || success) && (
        <div className={`rounded-lg border p-4 ${error ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}`}>
          <p className={`${error ? 'text-red-800' : 'text-green-800'}`}>{error || success}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT MAIN PANELS */}
        <div className="lg:col-span-2 space-y-6">

          {/* Admin Profile */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-slate-900">Admin Profile</h3>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Input label="Full Name" value={profile.name} onChange={(v) => setProfile((p) => ({ ...p, name: v }))} disabled={loading} />
                <Input label="Email Address" value={profile.email} onChange={(v) => setProfile((p) => ({ ...p, email: v }))} disabled={loading} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input label="Phone Number" value={profile.phone} onChange={(v) => setProfile((p) => ({ ...p, phone: v }))} disabled={loading} />
                <Input label="Department" value={profile.department} onChange={(v) => setProfile((p) => ({ ...p, department: v }))} disabled={loading} />
              </div>

              <button
                onClick={updateProfile}
                disabled={loading || savingProfile}
                className="px-6 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700 transition-all disabled:opacity-50"
              >
                Update Profile
              </button>
            </div>
          </div>

          {/* Notification Preferences */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Bell className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-slate-900">Notification Preferences</h3>
            </div>

            <div className="space-y-4">
              <ToggleSwitch
                label="SOS Emergency Alerts"
                description="Receive immediate notifications for emergency alerts"
                checked={prefs.sos}
                onChange={(checked) => setPrefs((p) => ({ ...p, sos: checked }))}
              />
              <ToggleSwitch
                label="Maintenance Alerts"
                description="Get notified about vehicle maintenance needs"
                checked={prefs.maintenance}
                onChange={(checked) => setPrefs((p) => ({ ...p, maintenance: checked }))}
              />
              <ToggleSwitch
                label="Complaint Notifications"
                description="Receive alerts for new student complaints"
                checked={prefs.complaints}
                onChange={(checked) => setPrefs((p) => ({ ...p, complaints: checked }))}
              />
              <ToggleSwitch
                label="Fee Payment Updates"
                description="Get notified about pending fee approvals"
                checked={prefs.feePayments}
                onChange={(checked) => setPrefs((p) => ({ ...p, feePayments: checked }))}
              />
              <ToggleSwitch
                label="Email Notifications"
                description="Receive email summaries of daily activities"
                checked={prefs.emailSummaries}
                onChange={(checked) => setPrefs((p) => ({ ...p, emailSummaries: checked }))}
              />
            </div>
          </div>

          {/* Security Settings */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-slate-900">Security Settings</h3>
            </div>

            <div className="space-y-4">
              <Input
                type="password"
                label="Current Password"
                placeholder="Enter current password"
                value={security.currentPassword}
                onChange={(v) => setSecurity((s) => ({ ...s, currentPassword: v }))}
                disabled={savingSecurity}
              />
              <Input
                type="password"
                label="New Password"
                placeholder="Enter new password"
                value={security.newPassword}
                onChange={(v) => setSecurity((s) => ({ ...s, newPassword: v }))}
                disabled={savingSecurity}
              />
              <Input
                type="password"
                label="Confirm New Password"
                placeholder="Confirm new password"
                value={security.confirmNewPassword}
                onChange={(v) => setSecurity((s) => ({ ...s, confirmNewPassword: v }))}
                disabled={savingSecurity}
              />

              <button
                onClick={changePassword}
                disabled={savingSecurity}
                className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                Change Password
              </button>
            </div>
          </div>

        </div>

        {/* RIGHT SIDE PANELS */}
        <div className="space-y-6">

          {/* User Management */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-slate-900">User Management</h3>
            </div>

            <p className="text-slate-600 text-sm mb-4">Manage sub-administrators and staff access</p>

            {user?.role !== 'admin' ? (
              <div className="p-3 bg-slate-50 rounded-lg mb-3">
                <p className="text-slate-900 text-sm">Access Restricted</p>
                <p className="text-slate-600 text-xs">Only admins can manage users</p>
              </div>
            ) : (
              <>
                {(users.length ? users : []).slice(0, 5).map((u) => (
                  <RoleItem
                    key={u._id || u.id || u.email}
                    role={`${u.name || 'User'} (${u.role || 'manager'})`}
                    access={u.email}
                    onDelete={() => deleteUser(u._id || u.id, u.email)}
                  />
                ))}

                <button
                  onClick={() => setShowAddUser((v) => !v)}
                  className="w-full px-4 py-2 border border-green-600 text-green-700 rounded-lg hover:bg-green-50 text-sm"
                >
                  Add New User
                </button>

                {showAddUser && (
                  <div className="mt-4 space-y-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        label="Full Name"
                        value={newUser.name}
                        onChange={(v) => setNewUser((p) => ({ ...p, name: v }))}
                        disabled={creatingUser}
                      />
                      <Input
                        label="Email Address"
                        value={newUser.email}
                        onChange={(v) => setNewUser((p) => ({ ...p, email: v }))}
                        disabled={creatingUser}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        type="password"
                        label="Temporary Password"
                        value={newUser.password}
                        onChange={(v) => setNewUser((p) => ({ ...p, password: v }))}
                        disabled={creatingUser}
                      />
                      <div>
                        <label className="block text-sm text-slate-700 mb-2">Role</label>
                        <select
                          value={newUser.role}
                          disabled={creatingUser}
                          onChange={(e) => setNewUser((p) => ({ ...p, role: e.target.value }))}
                          className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 disabled:opacity-50"
                        >
                          <option value="manager">Transport Manager</option>
                          <option value="admin">Super Admin</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={createUser}
                        disabled={creatingUser}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm disabled:opacity-50"
                      >
                        Create User
                      </button>
                      <button
                        onClick={() => setShowAddUser(false)}
                        disabled={creatingUser}
                        className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-white text-sm disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* System Info */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
                <Database className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-slate-900">System Info</h3>
            </div>

            <div className="space-y-3">
              <InfoRow label="Version" value="v2.5.1" />
              <InfoRow label="Database" value="MongoDB" />
              <InfoRow label="Last Backup" value={lastBackupAt ? new Date(lastBackupAt).toLocaleString() : 'Never'} />
              <InfoRow label="Storage Used" value="24.5 GB" />
            </div>

            <button
              onClick={createBackup}
              disabled={savingBackup}
              className="w-full mt-4 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 text-sm disabled:opacity-50"
            >
              Create Backup
            </button>
          </div>

          {/* Support */}
          <div className="bg-gradient-to-br from-cyan-50 to-blue-50 border border-cyan-200 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center">
                <Mail className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-cyan-900">Need Help?</h3>
            </div>

            <p className="text-cyan-800 text-sm mb-4">Contact our support team for assistance</p>

            <button
              onClick={contactSupport}
              className="w-full px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 text-sm"
            >
              Contact Support
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}

export default Settings;

function Input({ label, placeholder, defaultValue, value, onChange, disabled, type = "text" }) {
  return (
    <div>
      <label className="block text-sm text-slate-700 mb-2">{label}</label>
      <input
        type={type}
        placeholder={placeholder}
        defaultValue={defaultValue}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.value)}
        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500 disabled:opacity-50"
      />
    </div>
  );
}

function ToggleSwitch({ label, description, defaultChecked, checked, onChange, disabled }) {
  return (
    <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
      <div>
        <p className="text-slate-900">{label}</p>
        <p className="text-slate-600 text-sm mt-1">{description}</p>
      </div>

      <label className={`relative inline-flex items-center ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
        <input
          type="checkbox"
          className="sr-only peer"
          defaultChecked={defaultChecked}
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange?.(e.target.checked)}
        />
        <div className="w-11 h-6 bg-slate-300 rounded-full peer peer-checked:bg-cyan-600 peer-disabled:opacity-50 peer-checked:after:translate-x-full after:absolute after:content-[''] after:w-5 after:h-5 after:bg-white after:rounded-full after:top-[2px] after:left-[2px] after:transition-all"></div>
      </label>
    </div>
  );
}

function RoleItem({ role, access, onDelete }) {
  return (
    <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg mb-3">
      <div>
        <p className="text-slate-900 text-sm">{role}</p>
        <p className="text-slate-600 text-xs">{access}</p>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-green-600 text-sm">Active</span>
        {onDelete && (
          <button
            onClick={onDelete}
            className="px-3 py-1 border border-red-200 text-red-700 rounded-lg hover:bg-red-50 text-xs"
            type="button"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-600 text-sm">{label}</span>
      <span className="text-slate-900 text-sm">{value}</span>
    </div>
  );
}
