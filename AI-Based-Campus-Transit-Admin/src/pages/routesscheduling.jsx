import { useEffect, useState } from 'react';
import { MapPin, Clock, Plus, Edit, Sparkles } from 'lucide-react';
import { routeApi } from '../services/api';
import Modal, { FormField } from '../components/Modal';

const emptyForm = { code: '', name: '', description: '', distanceKm: '' };

export function RoutesScheduling() {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const load = async () => {
    try {
      setError('');
      const data = await routeApi.list();
      setRoutes(data);
    } catch (err) {
      setError(err.message || 'Failed to load routes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await routeApi.create({ ...form, distanceKm: form.distanceKm ? Number(form.distanceKm) : undefined });
      setForm(emptyForm);
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.message || 'Create failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Routes & Scheduling</h1>
          <p className="text-slate-600 mt-1">Manage bus routes and optimize schedules</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 border border-purple-300 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-all" disabled>
            <Sparkles className="w-5 h-5" />
            AI Route Optimization
          </button>
          <button
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700 transition-all shadow-md"
            onClick={() => {
              setForm(emptyForm);
              setShowForm(true);
            }}
          >
            <Plus className="w-5 h-5" />
            New Route
          </button>
        </div>
      </div>

      {error && <div className="p-3 rounded border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>}

      {/* Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard title="Total Routes" value="12" />
        <StatCard title="Active Routes" value="10" />
        <StatCard title="Total Stops" value="95" />
        <StatCard title="Avg On-Time %" value="92%" />
      </div>

      {/* Routes List */}
      <div className="space-y-8">
        {loading ? (
          <p className="text-slate-600">Loading routes...</p>
        ) : routes.length ? (
          routes.map((route) => (
            <RouteCard key={route._id} route={route} />
          ))
        ) : (
          <p className="text-slate-600">No routes yet.</p>
        )}
      </div>

      <Modal
        open={showForm}
        title="Route"
        onClose={() => {
          setForm(emptyForm);
          setShowForm(false);
        }}
        width="max-w-3xl"
        editingId={null}
        saving={saving}
      >
        <form id="modal-form" onSubmit={handleCreate} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              label="Route Code"
              name="code"
              value={form.code}
              onChange={onChange}
              required
              placeholder="Enter route code"
            />
            <FormField
              label="Route Name"
              name="name"
              value={form.name}
              onChange={onChange}
              required
              placeholder="Enter route name"
            />
            <FormField
              label="Distance (km)"
              name="distanceKm"
              type="number"
              value={form.distanceKm}
              onChange={onChange}
              placeholder="Enter distance in km"
            />
            <div className="md:col-span-2">
              <FormField
                label="Description"
                name="description"
                type="textarea"
                value={form.description}
                onChange={onChange}
                placeholder="Enter route description"
                className="md:col-span-2"
              />
            </div>
          </div>
        </form>
      </Modal>

    </div>
  );
}

export default RoutesScheduling;

/* --- Small Reusable Component for Stats --- */
function StatCard({ title, value }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <p className="text-slate-600 text-sm">{title}</p>
      <h2 className="text-slate-900 mt-2">{value}</h2>
    </div>
  );
}

/* --- Reusable Route Card Component --- */
function RouteCard({ route }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      
      {/* Header Row */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center shadow">
            <MapPin className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-slate-900">{route.name}</h3>
            <p className="text-slate-600 text-sm">{route.code}</p>
          </div>
        </div>

        <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-slate-400 cursor-not-allowed" disabled>
          <Edit className="w-4 h-4" />
          Edit (coming soon)
        </button>
      </div>

      {/* Route Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <RouteInfo title="Distance" value={route.distanceKm ? `${route.distanceKm} km` : '-'} color="orange" />
        <RouteInfo title="Active" value={route.isActive ? 'Yes' : 'No'} color="green" />
        <RouteInfo title="Created" value={route.createdAt ? route.createdAt.slice(0, 10) : '-'} color="blue" />
        <RouteInfo title="Updated" value={route.updatedAt ? route.updatedAt.slice(0, 10) : '-'} color="purple" />
      </div>

    </div>
  );
}

/* --- Route Info Box --- */
function RouteInfo({ title, value, color }) {
  return (
    <div className={`p-3 rounded-lg bg-${color}-50`}>
      <p className={`text-${color}-700 text-xs`}>{title}</p>
      <p className={`text-${color}-900 mt-1`}>{value}</p>
    </div>
  );
}
