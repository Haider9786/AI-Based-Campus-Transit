import { useEffect, useState } from 'react';
import { Search, Plus, Phone, Eye, Trash2, Edit, Save, X } from 'lucide-react';
import Modal from '../components/Modal';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { driverApi } from '../services/api';

const attendanceData = [
  { month: 'Jul', attendance: 92 },
  { month: 'Aug', attendance: 88 },
  { month: 'Sep', attendance: 95 },
  { month: 'Oct', attendance: 90 },
  { month: 'Nov', attendance: 94 },
];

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

  useEffect(() => {
    loadDrivers();
  }, []);

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await driverApi.create(form);
      setForm(emptyForm);
      setShowForm(false);
      await loadDrivers();
    } catch (err) {
      setError(err.message || 'Create failed');
    } finally {
      setSaving(false);
    }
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
            <AttendanceLevel label="Excellent (>90%)" count="32 drivers" bgColor="bg-green-50" textColor="text-green-900" />
            <AttendanceLevel label="Good (80-90%)" count="12 drivers" bgColor="bg-yellow-50" textColor="text-yellow-900" />
            <AttendanceLevel label="Below Avg (<80%)" count="4 drivers" bgColor="bg-red-50" textColor="text-red-900" />
          </div>
        </div>
      </div>

      <Modal
        open={showForm}
        title={editingId ? 'Edit Driver' : 'Add Driver'}
        onClose={() => {
          setEditingId(null);
          setForm(emptyForm);
          setShowForm(false);
        }}
        width="max-w-4xl"
      >
        <DriverForm
          form={form}
          onChange={onChange}
          onSubmit={editingId ? handleUpdate : handleCreate}
          onCancel={() => {
            setEditingId(null);
            setForm(emptyForm);
            setShowForm(false);
          }}
          saving={saving}
          editing={!!editingId}
        />
      </Modal>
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

function DriverCard({ driver, onEdit, onDelete }) {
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

// Simple form for create/update
function DriverForm({ form, onChange, onSubmit, onCancel, saving, editing }) {
  return (
    <form onSubmit={onSubmit} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Driver Code" name="code" value={form.code} onChange={onChange} required />
        <Field label="Full Name" name="name" value={form.name} onChange={onChange} required />
        <Field label="Phone" name="phone" value={form.phone} onChange={onChange} />
        <Field label="Email" name="email" value={form.email} onChange={onChange} />
        <Field label="License No" name="licenseNo" value={form.licenseNo} onChange={onChange} />
        <div>
          <label className="block text-sm text-slate-700 mb-2">Shift</label>
          <select name="shift" value={form.shift} onChange={onChange} className="w-full px-3 py-2 border rounded-lg">
            <option value="morning">Morning</option>
            <option value="evening">Evening</option>
          </select>
        </div>
        <div>
          <label className="block text-sm text-slate-700 mb-2">Status</label>
          <select name="status" value={form.status} onChange={onChange} className="w-full px-3 py-2 border rounded-lg">
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50"
        >
          <Save className="w-4 h-4" /> {editing ? 'Update Driver' : 'Add Driver'}
        </button>
        {editing && (
          <button type="button" onClick={onCancel} className="flex items-center gap-2 px-4 py-2 border rounded-lg">
            <X className="w-4 h-4" /> Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function Field({ label, name, value, onChange, required }) {
  return (
    <div>
      <label className="block text-sm text-slate-700 mb-2">{label}</label>
      <input
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        className="w-full px-3 py-2 border rounded-lg"
      />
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
