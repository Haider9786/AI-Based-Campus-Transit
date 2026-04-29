import { useEffect, useState } from 'react';
import { MapPin, Clock, Plus, Edit, Sparkles, Users, Bus, User, Calendar, AlertTriangle } from 'lucide-react';
import { routeApi, driverApi, busApi, absenceApi, aiMlApi } from '../services/api';
import { socketService } from '../services/socket';
import Modal, { FormField } from '../components/Modal';

const emptyForm = { code: '', name: '', description: '', distanceKm: '' };
const emptyAssignmentForm = { busId: '', driverId: '', effectiveFrom: new Date().toISOString().split('T')[0], effectiveTo: '', isPrimary: true };

export function RoutesScheduling() {
  const [routes, setRoutes] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [assignmentForm, setAssignmentForm] = useState(emptyAssignmentForm);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showAssignmentForm, setShowAssignmentForm] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [showAbsenceModal, setShowAbsenceModal] = useState(false);
  const [absenceForm, setAbsenceForm] = useState({
    routeId: '',
    date: new Date().toISOString().split('T')[0],
    shift: 'morning',
    reason: 'personal',
    note: ''
  });
  const [mlStatus, setMlStatus] = useState('');
  const [mlBusy, setMlBusy] = useState(false);

  const activeRoutesCount = routes.filter((r) => r.isActive).length;

  const loadAbsences = async () => {
    try {
      setError('');
      await absenceApi.list();
    } catch (err) {
      setError(err.message || 'Failed to load absences');
    }
  };

  const onAbsenceChange = (e) => {
    const { name, value } = e.target;
    setAbsenceForm({ ...absenceForm, [name]: value });
  };

  const handleMarkAbsence = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await absenceApi.mark(absenceForm);
      setAbsenceForm({
        routeId: '',
        date: new Date().toISOString().split('T')[0],
        shift: 'morning',
        reason: 'personal',
        note: ''
      });
      setShowAbsenceModal(false);
      await loadAbsences();
    } catch (err) {
      setError(err.message || 'Failed to mark absence');
    } finally {
      setSaving(false);
    }
  };

  const load = async () => {
    try {
      setError('');
      const [routesData, driversData, busesData] = await Promise.all([
        routeApi.list(),
        driverApi.list(),
        busApi.list()
      ]);
      console.log('Loaded data:', { routes: routesData, drivers: driversData, buses: busesData });
      setRoutes(routesData);
      setDrivers(driversData);
      setBuses(busesData);
    } catch (err) {
      console.error('Load error:', err);
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const loadAssignments = async (routeId) => {
    try {
      const data = await routeApi.getAssignments(routeId);
      setAssignments(data);
    } catch (err) {
      console.error('Failed to load assignments:', err);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    socketService.onRouteOptimized((data) => {
      setMlStatus(
        `Realtime optimized route received for ${data?.routeCode || 'route'} (${data?.estimatedTotalMinutes || '-'} min)`
      );
    });

    socketService.on('assignment:deleted', (data) => {
      console.log('[Routes] Assignment deleted:', data);
      if (selectedRoute?._id) {
        loadAssignments(selectedRoute._id);
      }
    });

    return () => {
      socketService.off('route:optimized');
      socketService.off('assignment:deleted');
    };
  }, [selectedRoute]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const onAssignmentChange = (e) => {
    const { name, value, type, checked } = e.target;
    setAssignmentForm({ ...assignmentForm, [name]: type === 'checkbox' ? checked : value });
  };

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

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await routeApi.createAssignment(selectedRoute._id, {
        ...assignmentForm,
        effectiveFrom: new Date(assignmentForm.effectiveFrom),
        effectiveTo: assignmentForm.effectiveTo ? new Date(assignmentForm.effectiveTo) : undefined
      });
      setAssignmentForm(emptyAssignmentForm);
      setShowAssignmentForm(false);
      await loadAssignments(selectedRoute._id);
    } catch (err) {
      setError(err.message || 'Assignment failed');
    } finally {
      setSaving(false);
    }
  };

  const openAssignmentForm = (route) => {
    console.log('Opening assignment form for route:', route);
    console.log('Available drivers:', drivers);
    console.log('Available buses:', buses);
    setSelectedRoute(route);
    setAssignmentForm(emptyAssignmentForm);
    setShowAssignmentForm(true);
    loadAssignments(route._id);
  };

  const handleCancelAssignment = async (routeId, assignmentId) => {
    try {
      if (!confirm('Are you sure you want to cancel this assignment?')) {
        return;
      }
      await routeApi.deleteAssignment(routeId, assignmentId);
      if (selectedRoute?._id === routeId) {
        loadAssignments(routeId);
      }
    } catch (err) {
      setError(err.message || 'Failed to cancel assignment');
    }
  };

  const runRouteOptimization = async () => {
    try {
      if (!selectedRoute && !routes[0]) {
        setError('No route available for optimization');
        return;
      }
      const targetRoute = selectedRoute || routes[0];
      setMlBusy(true);
      setError('');
      const response = await aiMlApi.optimizeRoute({
        routeId: targetRoute._id,
        useDataset: true,
        maxRideMinutes: 75,
        driverShiftLimitMinutes: 480,
      });
      setMlStatus(
        `Optimized ${response.routeCode || targetRoute.code} using ${response.solver} (${response.estimatedTotalMinutes} min)`
      );
    } catch (err) {
      setError(err.message || 'Route optimization failed');
    } finally {
      setMlBusy(false);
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
          <button
            className="flex items-center gap-2 px-4 py-2 border border-purple-300 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-all disabled:opacity-50"
            onClick={runRouteOptimization}
            disabled={mlBusy || loading}
          >
            <Sparkles className="w-5 h-5" />
            {mlBusy ? 'Optimizing...' : 'AI Route Optimization'}
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all" onClick={() => setShowAbsenceModal(true)}>
            <AlertTriangle className="w-4 h-4" />
            Mark Absence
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
      {mlStatus && <div className="p-3 rounded border border-purple-200 bg-purple-50 text-purple-800 text-sm">{mlStatus}</div>}

      {/* Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard title="Total Routes" value={routes.length} />
        <StatCard title="Active Routes" value={activeRoutesCount} />
        <StatCard title="Total Stops" value="95" />
        <StatCard title="Avg On-Time %" value="92%" />
      </div>

      {/* Routes List */}
      <div className="space-y-8">
        {loading ? (
          <p className="text-slate-600">Loading routes...</p>
        ) : routes.length ? (
          routes.map((route) => (
            <RouteCard
              key={route._id}
              route={route}
              onAssign={() => openAssignmentForm(route)}
              onCancelAssignment={handleCancelAssignment}
              assignments={assignments}
              selectedRoute={selectedRoute}
            />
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

      {/* Assignment Modal */}
      <Modal
        open={showAssignmentForm}
        title={`Assign Bus & Driver - ${selectedRoute?.name}`}
        onClose={() => {
          setAssignmentForm(emptyAssignmentForm);
          setShowAssignmentForm(false);
          setSelectedRoute(null);
        }}
        width="max-w-2xl"
        editingId={null}
        saving={saving}
      >
        <form id="modal-form" onSubmit={handleCreateAssignment} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              label="Bus"
              name="busId"
              value={assignmentForm.busId}
              onChange={onAssignmentChange}
              required
              type="select"
            >
              <option value="">Select a bus</option>
              {buses.map(bus => (
                <option key={bus._id} value={bus._id}>{bus.code} - {bus.make} {bus.model}</option>
              ))}
            </FormField>
            
            <FormField
              label="Driver"
              name="driverId"
              value={assignmentForm.driverId}
              onChange={onAssignmentChange}
              required
              type="select"
            >
              <option value="">Select a driver</option>
              {drivers.filter(d => d.status === 'active').map(driver => (
                <option key={driver._id} value={driver._id}>{driver.name} - {driver.phone}</option>
              ))}
            </FormField>
            
            <FormField
              label="Effective From"
              name="effectiveFrom"
              type="date"
              value={assignmentForm.effectiveFrom}
              onChange={onAssignmentChange}
              required
            />
            
            <FormField
              label="Effective To (Optional)"
              name="effectiveTo"
              type="date"
              value={assignmentForm.effectiveTo}
              onChange={onAssignmentChange}
            />
          </div>
          
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              name="isPrimary"
              id="isPrimary"
              checked={assignmentForm.isPrimary}
              onChange={onAssignmentChange}
              className="rounded border-slate-300"
            />
            <label htmlFor="isPrimary" className="text-sm text-slate-700">Primary Assignment</label>
          </div>
          
          {/* Current Assignments */}
          {assignments.length > 0 && (
            <div className="mt-6">
              <h4 className="text-sm font-medium text-slate-900 mb-3">Current Assignments</h4>
              <div className="space-y-2">
                {assignments.map(assignment => (
                  <div key={assignment._id} className="p-3 bg-slate-50 rounded-lg text-sm">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-medium">{assignment.busId?.code} - {assignment.busId?.make}</span>
                        <span className="text-slate-600 mx-2">•</span>
                        <span>{assignment.driverId?.name}</span>
                      </div>
                      <span className="text-slate-500">
                        {new Date(assignment.effectiveFrom).toLocaleDateString()}
                        {assignment.effectiveTo && ` - ${new Date(assignment.effectiveTo).toLocaleDateString()}`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      </Modal>

      {/* Absence Modal */}
      <Modal
        open={showAbsenceModal}
        title="Mark Absence"
        onClose={() => {
          setShowAbsenceModal(false);
        }}
        width="max-w-md"
        editingId={null}
        saving={saving}
      >
        <form id="modal-form" onSubmit={handleMarkAbsence} className="space-y-6">
          <FormField
            label="Route"
            name="routeId"
            value={absenceForm.routeId}
            onChange={onAbsenceChange}
            required
            type="select"
          >
            <option value="">Select a route</option>
            {routes.map(route => (
              <option key={route._id} value={route._id}>{route.name} ({route.code})</option>
            ))}
          </FormField>
          
          <FormField
            label="Date"
            name="date"
            type="date"
            value={absenceForm.date}
            onChange={onAbsenceChange}
            required
          />
          
          <FormField
            label="Shift"
            name="shift"
            value={absenceForm.shift}
            onChange={onAbsenceChange}
            required
            type="select"
          >
            <option value="morning">Morning</option>
            <option value="evening">Evening</option>
          </FormField>
          
          <FormField
            label="Reason"
            name="reason"
            value={absenceForm.reason}
            onChange={onAbsenceChange}
            type="select"
          >
            <option value="personal">Personal</option>
            <option value="holiday">Holiday</option>
            <option value="exam">Exam</option>
            <option value="other">Other</option>
          </FormField>
          
          <FormField
            label="Note (Optional)"
            name="note"
            type="textarea"
            value={absenceForm.note}
            onChange={onAbsenceChange}
            placeholder="Enter any additional notes"
          />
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
function RouteCard({ route, onAssign, onCancelAssignment, assignments, selectedRoute }) {
  const isActive = selectedRoute?._id === route._id;
  const routeAssignments = assignments.filter(a => a.routeId === route._id);

  return (
    <div className={`bg-white rounded-xl shadow-sm border ${isActive ? 'border-blue-300' : 'border-slate-200'} p-6`}>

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

        <div className="flex gap-2">
          <button
            onClick={onAssign}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all"
          >
            <Users className="w-4 h-4" />
            Assign
          </button>
          <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-slate-400 cursor-not-allowed" disabled>
            <Edit className="w-4 h-4" />
            Edit (coming soon)
          </button>
        </div>
      </div>

      {/* Route Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <RouteInfo title="Distance" value={route.distanceKm ? `${route.distanceKm} km` : '-'} color="orange" />
        <RouteInfo title="Active" value={route.isActive ? 'Yes' : 'No'} color="green" />
        <RouteInfo title="Created" value={route.createdAt ? route.createdAt.slice(0, 10) : '-'} color="blue" />
        <RouteInfo title="Assignments" value={routeAssignments.length} color="purple" />
      </div>

      {/* Current Assignments Summary */}
      {routeAssignments.length > 0 && (
        <div className="mt-4 p-3 bg-slate-50 rounded-lg">
          <h4 className="text-sm font-medium text-slate-900 mb-2">Current Assignments</h4>
          <div className="space-y-2">
            {routeAssignments.map(assignment => (
              <div key={assignment._id} className="flex items-center justify-between p-2 bg-white rounded border border-slate-200">
                <div className="flex items-center gap-4 text-sm text-slate-600">
                  <div className="flex items-center gap-1">
                    <Bus className="w-3 h-3" />
                    <span>{assignment.busId?.code}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <User className="w-3 h-3" />
                    <span>{assignment.driverId?.name}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>{new Date(assignment.effectiveFrom).toLocaleDateString()}</span>
                  </div>
                </div>
                <button
                  onClick={() => onCancelAssignment(route._id, assignment._id)}
                  className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition"
                >
                  Cancel
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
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
