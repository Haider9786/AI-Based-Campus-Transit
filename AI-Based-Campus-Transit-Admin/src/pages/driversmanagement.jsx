import { useEffect, useState } from 'react';
import { Search, Plus, Phone, Eye, Trash2, Edit, Key, Copy, Check } from 'lucide-react';
import Modal, { FormField } from '../components/Modal';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { driverApi } from '../services/api';

const emptyForm = {
  code: '',
  name: '',
  phone: '',
  email: '',
  licenseNo: '',
  shift: 'morning',
  status: 'active',
};

export function DriversManagement() {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [credentials, setCredentials] = useState(null);
  const [showCredentials, setShowCredentials] = useState(false);
  const [copied, setCopied] = useState(false);
  const [attendanceData, setAttendanceData] = useState([]);
  const [attendanceLevels, setAttendanceLevels] = useState({ excellent: 0, good: 0, belowAvg: 0, total: 0 });

  const loadDrivers = async () => {
    try {
      setError('');
      const data = await driverApi.list();
      setDrivers(data);
    } catch (err) {
      setError(err.message || 'Failed to load drivers');
    } finally {
      setLoading(false);
    }
  };

  const loadAttendanceStats = async () => {
    try {
      const [monthly, levels] = await Promise.all([
        driverApi.attendanceStats.monthly(),
        driverApi.attendanceStats.levels(),
      ]);
      setAttendanceData(Array.isArray(monthly) ? monthly : []);
      setAttendanceLevels(levels);
    } catch (err) {
      console.error('Failed to load attendance stats:', err);
    }
  };

  useEffect(() => {
    loadDrivers();
    loadAttendanceStats();
  }, []);

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const result = await driverApi.create(form);
      setForm(emptyForm);
      setShowForm(false);
      // Show credentials modal with generated password
      if (result.credentials) {
        setCredentials(result.credentials);
        setShowCredentials(true);
      }
      await loadDrivers();
    } catch (err) {
      setError(err.message || 'Create failed');
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (driver) => {
    if (!window.confirm(`Reset password for ${driver.name}?`)) return;
    try {
      const result = await driverApi.resetPassword(driver._id);
      if (result.credentials) {
        setCredentials(result.credentials);
        setShowCredentials(true);
      }
    } catch (err) {
      setError(err.message || 'Password reset failed');
    }
  };

  const copyCredentials = () => {
    if (!credentials) return;
    const text = `Driver Login Credentials\n\nEmail: ${credentials.email || 'N/A'}\nPhone: ${credentials.phone || 'N/A'}\nPassword: ${credentials.password}\n\nNote: ${credentials.note}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const startEdit = (driver) => {
    setEditingId(driver._id);
    setForm({
      code: driver.code,
      name: driver.name,
      phone: driver.phone || '',
      email: driver.email || '',
      licenseNo: driver.licenseNo || '',
      shift: driver.shift || 'morning',
      status: driver.status || 'active',
    });
    setShowForm(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editingId) return;
    setSaving(true);
    try {
      await driverApi.update(editingId, form);
      setEditingId(null);
      setForm(emptyForm);
      setShowForm(false);
      await loadDrivers();
    } catch (err) {
      setError(err.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this driver?')) return;
    try {
      await driverApi.remove(id);
      await loadDrivers();
    } catch (err) {
      setError(err.message || 'Delete failed');
    }
  };

  const stats = {
    total: drivers.length,
    active: drivers.filter((d) => d.status === 'active').length,
  };

  const filtered = drivers.filter((d) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      d.name?.toLowerCase().includes(q) ||
      d.code?.toLowerCase().includes(q) ||
      d.licenseNo?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Drivers Management</h1>
          <p className="text-slate-600 mt-1">Manage bus drivers and their assignments</p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard label="Total Drivers" value={stats.total} />
        <StatCard label="Active Drivers" value={stats.active} />
        <StatCard label="Avg Attendance" value="--" />
        <StatCard label="On Duty Now" value="--" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Drivers List */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Search drivers..."
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
                setShowForm(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700 transition-all"
            >
              <Plus className="w-5 h-5" />
              New Driver
            </button>
          </div>

          {loading ? (
            <p className="text-slate-600">Loading drivers...</p>
          ) : (
            <div className="space-y-3">
              {filtered.map((driver) => (
                <DriverCard
                  key={driver._id}
                  driver={driver}
                  onEdit={() => startEdit(driver)}
                  onDelete={() => handleDelete(driver._id)}
                  onResetPassword={() => handleResetPassword(driver)}
                />
              ))}
              {!filtered.length && <p className="text-slate-600">No drivers match your search.</p>}
            </div>
          )}
        </div>

        {/* Attendance Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-slate-900 mb-4">Average Attendance Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={attendanceData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Bar dataKey="attendance" fill="#06b6d4" />
            </BarChart>
          </ResponsiveContainer>

          <div className="mt-6 space-y-3">
            <AttendanceLevel label="Excellent (>90%)" count={`${attendanceLevels.excellent} drivers`} bgColor="bg-green-50" textColor="text-green-900" />
            <AttendanceLevel label="Good (80-90%)" count={`${attendanceLevels.good} drivers`} bgColor="bg-yellow-50" textColor="text-yellow-900" />
            <AttendanceLevel label="Below Avg (<80%)" count={`${attendanceLevels.belowAvg} drivers`} bgColor="bg-red-50" textColor="text-red-900" />
          </div>
        </div>
      </div>

      <Modal
        open={showForm}
        title="Driver"
        onClose={() => {
          setEditingId(null);
          setForm(emptyForm);
          setShowForm(false);
        }}
        width="max-w-3xl"
        editingId={editingId}
        saving={saving}
      >
        <form id="modal-form" onSubmit={editingId ? handleUpdate : handleCreate} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              label="Driver Code"
              name="code"
              value={form.code}
              onChange={onChange}
              required
              placeholder="Enter driver code"
            />
            <FormField
              label="Full Name"
              name="name"
              value={form.name}
              onChange={onChange}
              required
              placeholder="Enter full name"
            />
            <FormField
              label="Phone Number"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={onChange}
              placeholder="Enter phone number"
            />
            <FormField
              label="Email Address"
              name="email"
              type="email"
              value={form.email}
              onChange={onChange}
              placeholder="Enter email address"
            />
            <FormField
              label="License Number"
              name="licenseNo"
              value={form.licenseNo}
              onChange={onChange}
              placeholder="Enter license number"
            />
            <FormField
              label="Shift"
              name="shift"
              type="select"
              value={form.shift}
              onChange={onChange}
              options={[
                { value: "morning", label: "Morning" },
                { value: "evening", label: "Evening" }
              ]}
            />
            <FormField
              label="Status"
              name="status"
              type="select"
              value={form.status}
              onChange={onChange}
              options={[
                { value: "active", label: "Active" },
                { value: "inactive", label: "Inactive" }
              ]}
            />
          </div>
        </form>
      </Modal>

      {/* Credentials Modal */}
      {showCredentials && credentials && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center">
                <Key className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Driver Credentials</h3>
                <p className="text-sm text-slate-600">Save these credentials securely</p>
              </div>
            </div>
            
            <div className="bg-slate-50 rounded-lg p-4 space-y-3 mb-4">
              <div className="flex justify-between items-center">
                <span className="text-slate-600 text-sm">Email:</span>
                <span className="text-slate-900 font-medium">{credentials.email || 'N/A'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 text-sm">Phone:</span>
                <span className="text-slate-900 font-medium">{credentials.phone || 'N/A'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 text-sm">Password:</span>
                <span className="text-slate-900 font-mono font-bold text-lg">{credentials.password}</span>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
              <p className="text-amber-800 text-sm">
                <strong>Important:</strong> {credentials.note}
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={copyCredentials}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy All'}
              </button>
              <button
                onClick={() => {
                  setShowCredentials(false);
                  setCredentials(null);
                  setCopied(false);
                }}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700 transition-all"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <p className="text-slate-600 text-sm">{label}</p>
      <h2 className="text-slate-900 mt-2">{value}</h2>
    </div>
  );
}

function DriverCard({ driver, onEdit, onDelete, onResetPassword }) {
  return (
    <div className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-full flex items-center justify-center text-white">
          {driver.name?.charAt(0) || '?'}
        </div>
        <div>
          <p className="text-slate-900">{driver.name}</p>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-slate-600 text-sm">{driver.code}</span>
            <span className="text-slate-500 text-sm">•</span>
            <span className="text-slate-600 text-sm">{driver.licenseNo || 'N/A'}</span>
          </div>
        </div>
      </div>
      <div className="text-right">
        <p className="text-slate-900">{driver.phone || '—'}</p>
        <p className="text-slate-600 text-sm mt-1">{driver.email || ''}</p>
      </div>
      <div className="flex flex-col items-end gap-2">
        <span className={`px-3 py-1 rounded text-xs ${
          driver.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-800'
        }`}>
          {driver.status}
        </span>
        <div className="flex items-center gap-2">
          <button 
            className="p-2 hover:bg-amber-50 rounded-lg transition-colors" 
            onClick={onResetPassword}
            title="Reset Password"
          >
            <Key className="w-4 h-4 text-amber-600" />
          </button>
          <button className="p-2 hover:bg-blue-50 rounded-lg transition-colors" onClick={onEdit}>
            <Edit className="w-4 h-4 text-blue-600" />
          </button>
          <button className="p-2 hover:bg-red-50 rounded-lg transition-colors" onClick={onDelete}>
            <Trash2 className="w-4 h-4 text-red-600" />
          </button>
        </div>
      </div>
    </div>
  );
}

function AttendanceLevel({ label, count, bgColor, textColor }) {
  return (
    <div className={`p-3 ${bgColor} rounded-lg`}>
      <div className="flex items-center justify-between">
        <span className={`${textColor} text-sm`}>{label}</span>
        <span className={textColor}>{count}</span>
      </div>
    </div>
  );
}

export default DriversManagement;
