import { useEffect, useState } from "react";
import { Bus, MapPin, Wrench, User, Activity, Plus, Search, Edit, Trash2, Save, X } from "lucide-react";
import { busApi } from "../services/api";
import Modal from "../components/Modal";

const emptyForm = {
  code: "",
  numberPlate: "",
  model: "",
  capacity: "",
  status: "active",
  mileageKm: "",
  lastServiceAt: "",
  nextServiceDueAt: "",
};

export default function BusesManagement() {
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const load = async () => {
    try {
      setError("");
      const data = await busApi.list();
      setBuses(data);
    } catch (err) {
      setError(err.message || "Failed to load buses");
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
      await busApi.create({ ...form, capacity: Number(form.capacity) || undefined, mileageKm: Number(form.mileageKm) || undefined });
      setForm(emptyForm);
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.message || "Create failed");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (bus) => {
    setEditingId(bus._id);
    setForm({
      code: bus.code,
      numberPlate: bus.numberPlate,
      model: bus.model || "",
      capacity: bus.capacity || "",
      status: bus.status || "active",
      mileageKm: bus.mileageKm || "",
      lastServiceAt: bus.lastServiceAt ? bus.lastServiceAt.slice(0, 10) : "",
      nextServiceDueAt: bus.nextServiceDueAt ? bus.nextServiceDueAt.slice(0, 10) : "",
    });
    setShowForm(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editingId) return;
    setSaving(true);
    try {
      await busApi.update(editingId, { ...form, capacity: Number(form.capacity) || undefined, mileageKm: Number(form.mileageKm) || undefined });
      setEditingId(null);
      setForm(emptyForm);
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.message || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this bus?")) return;
    try {
      await busApi.remove(id);
      await load();
    } catch (err) {
      setError(err.message || "Delete failed");
    }
  };

  const filtered = buses.filter((b) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return b.code?.toLowerCase().includes(q) || b.numberPlate?.toLowerCase().includes(q) || b.model?.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Buses Management</h1>
          <p className="text-slate-600 mt-1">Monitor and manage fleet vehicles</p>
        </div>
      </div>

      {error && <div className="p-3 rounded border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>}

      {/* Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Total Fleet</p>
              <h2 className="text-slate-900 mt-2">{buses.length}</h2>
            </div>
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-gradient-to-br from-blue-500 to-blue-600">
              <Bus className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Active Buses</p>
              <h2 className="text-slate-900 mt-2">38</h2>
            </div>
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-gradient-to-br from-green-500 to-green-600">
              <Activity className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Under Maintenance</p>
              <h2 className="text-slate-900 mt-2">4</h2>
            </div>
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-gradient-to-br from-orange-500 to-orange-600">
              <Wrench className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Avg Utilization</p>
              <h2 className="text-slate-900 mt-2">87%</h2>
            </div>
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-gradient-to-br from-cyan-500 to-cyan-600">
              <Activity className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Bus List */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Search buses..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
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
              <Plus className="w-5 h-5" /> New Bus
            </button>
          </div>

          {loading ? (
            <p className="text-slate-600">Loading buses...</p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filtered.map((bus) => (
                <div
                  key={bus._id}
                  className="border border-slate-200 rounded-xl p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                          bus.status === "active"
                            ? "bg-gradient-to-br from-green-500 to-green-600"
                            : "bg-gradient-to-br from-orange-500 to-orange-600"
                        }`}
                      >
                        <Bus className="w-6 h-6 text-white" />
                      </div>

                      <div>
                        <h3 className="text-slate-900">{bus.code}</h3>
                        <p className="text-slate-600 text-sm">{bus.model}</p>
                      </div>
                    </div>

                    <span
                      className={`px-3 py-1 rounded text-xs ${
                        bus.status === "active"
                          ? "bg-green-100 text-green-800"
                          : "bg-orange-100 text-orange-800"
                      }`}
                    >
                      {bus.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="p-3 bg-slate-50 rounded-lg">
                      <p className="text-slate-600 text-xs">Number Plate</p>
                      <p className="text-slate-900 mt-1">{bus.numberPlate}</p>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-lg">
                      <p className="text-slate-600 text-xs">Capacity</p>
                      <p className="text-slate-900 mt-1">{bus.capacity || '-'} seats</p>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-lg">
                      <p className="text-slate-600 text-xs">Mileage</p>
                      <p className="text-slate-900 mt-1">{bus.mileageKm ? `${bus.mileageKm} km` : '-'}</p>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-slate-500" />
                        <p className="text-slate-600 text-xs">Model</p>
                      </div>
                      <p className="text-slate-900 mt-1 text-sm">{bus.model || '-'}</p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200 text-sm flex justify-between">
                    <div>
                      <p className="text-slate-600 text-xs">Last Service</p>
                      <p className="text-slate-900 mt-1">{bus.lastServiceAt ? bus.lastServiceAt.slice(0, 10) : '-'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-slate-600 text-xs">Next Service</p>
                      <p className="text-slate-900 mt-1">{bus.nextServiceDueAt ? bus.nextServiceDueAt.slice(0, 10) : '-'}</p>
                    </div>
                  </div>

                  <div className="flex gap-2 mt-4">
                    <button className="flex-1 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 text-sm text-slate-700" onClick={() => startEdit(bus)}>
                      <Edit className="w-4 h-4 mr-2 inline" /> Edit
                    </button>
                    <button className="flex-1 px-4 py-2 border border-red-300 text-red-700 rounded-lg hover:bg-red-50 text-sm" onClick={() => handleDelete(bus._id)}>
                      <Trash2 className="w-4 h-4 mr-2 inline" /> Delete
                    </button>
                  </div>
                </div>
              ))}
              {!filtered.length && <p className="text-slate-600">No buses match your search.</p>}
            </div>
          )}
        </div>

      <Modal
        open={showForm}
        title={editingId ? "Edit Bus" : "Add Bus"}
        onClose={() => {
          setEditingId(null);
          setForm(emptyForm);
          setShowForm(false);
        }}
      >
        <form onSubmit={editingId ? handleUpdate : handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Bus Code" name="code" value={form.code} onChange={onChange} required />
            <Field label="Number Plate" name="numberPlate" value={form.numberPlate} onChange={onChange} required />
            <Field label="Model" name="model" value={form.model} onChange={onChange} />
            <Field label="Capacity" name="capacity" value={form.capacity} onChange={onChange} type="number" />
            <Field label="Mileage (km)" name="mileageKm" value={form.mileageKm} onChange={onChange} type="number" />
            <div>
              <label className="block text-sm text-slate-700 mb-2">Status</label>
              <select name="status" value={form.status} onChange={onChange} className="w-full px-3 py-2 border rounded-lg">
                <option value="active">Active</option>
                <option value="maintenance">Maintenance</option>
                <option value="reserve">Reserve</option>
              </select>
            </div>
            <Field label="Last Service" name="lastServiceAt" value={form.lastServiceAt} onChange={onChange} type="date" />
            <Field label="Next Service" name="nextServiceDueAt" value={form.nextServiceDueAt} onChange={onChange} type="date" />
          </div>

          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50">
              <Save className="w-4 h-4" /> {editingId ? "Update Bus" : "Add Bus"}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
                setShowForm(false);
              }}
              className="flex items-center gap-2 px-4 py-2 border rounded-lg"
            >
              <X className="w-4 h-4" /> Cancel
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}


function Field({ label, name, value, onChange, required, type = "text" }) {
  return (
    <div>
      <label className="block text-sm text-slate-700 mb-2">{label}</label>
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        required={required}
        className="w-full px-3 py-2 border rounded-lg"
      />
    </div>
  );
}
