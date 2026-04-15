import { useEffect, useMemo, useState } from "react";
import { Wrench, AlertTriangle, CheckCircle, Calendar, RefreshCw } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { maintenanceApi } from "../services/api";

const maintenanceTrendData = [
  { month: "Jul", predicted: 8, actual: 7 },
  { month: "Aug", predicted: 6, actual: 6 },
  { month: "Sep", predicted: 10, actual: 9 },
  { month: "Oct", predicted: 7, actual: 8 },
  { month: "Nov", predicted: 12, actual: 10 }
];

export default function PredictiveMaintenance() {
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState('');
  const [requests, setRequests] = useState([]);
  const [recentActions, setRecentActions] = useState([]);

  const load = async () => {
    try {
      setError('');
      setLoading(true);
      const data = await maintenanceApi.listRequests();
      const list = Array.isArray(data) ? data : [];
      setRequests(list);

      const top = list.slice(0, 5);
      const actionLists = await Promise.all(
        top.map(async (r) => {
          try {
            const acts = await maintenanceApi.listActions(r._id);
            return (Array.isArray(acts) ? acts : []).map((a) => ({
              ...a,
              busCode: r.busId?.code,
            }));
          } catch {
            return [];
          }
        })
      );
      setRecentActions(actionLists.flat().sort((a, b) => new Date(b.performedAt || b.createdAt) - new Date(a.performedAt || a.createdAt)).slice(0, 10));
    } catch (e) {
      setError(e?.message || 'Failed to load maintenance data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const maintenanceAlerts = useMemo(() => {
    return requests.map((r) => {
      const bus = r.busId;
      const predicted = r.predictedDueAt ? new Date(r.predictedDueAt) : null;
      const lastService = bus?.lastServiceAt ? new Date(bus.lastServiceAt) : null;
      return {
        _id: r._id,
        bus: bus?.code || '-',
        issue: r.issue,
        priority: r.priority,
        predictedDate: predicted ? predicted.toISOString().slice(0, 10) : '-',
        mileage: typeof r.mileageKm === 'number' ? `${r.mileageKm.toLocaleString()} km` : (r.mileageKm ? `${r.mileageKm} km` : '-'),
        lastService: lastService ? lastService.toISOString().slice(0, 10) : '-',
        status: r.status,
      };
    });
  }, [requests]);

  const criticalCount = maintenanceAlerts.filter((a) => a.priority === "critical").length;
  const highCount = maintenanceAlerts.filter((a) => a.priority === "high").length;
  const upcomingCount = maintenanceAlerts.length;

  const handleSchedule = async (alert) => {
    if (!alert?._id) return;
    try {
      setSavingId(alert._id);
      await maintenanceApi.updateRequest(alert._id, { status: 'in-progress' });
      await load();
    } catch (e) {
      setError(e?.message || 'Failed to schedule maintenance');
    } finally {
      setSavingId(null);
    }
  };

  const serviceHistory = useMemo(() => {
    return recentActions.map((a) => {
      const dt = a.performedAt ? new Date(a.performedAt) : (a.createdAt ? new Date(a.createdAt) : null);
      return {
        bus: a.busCode || '-',
        service: a.action,
        date: dt ? dt.toISOString().slice(0, 10) : '-',
        cost: typeof a.cost === 'number' ? `PKR ${a.cost}` : (a.cost ? `PKR ${a.cost}` : '-'),
        status: 'completed',
      };
    });
  }, [recentActions]);

  return (
    <div className="space-y-6">
      
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Predictive Maintenance</h1>
          <p className="text-slate-600 mt-1">AI-powered maintenance prediction and scheduling</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700 transition-all" disabled>
          <Calendar className="w-5 h-5" />
          Schedule Maintenance
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Critical Alerts</p>
              <h2 className="text-slate-900 mt-2">{criticalCount}</h2>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">High Priority</p>
              <h2 className="text-slate-900 mt-2">{highCount}</h2>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
              <Wrench className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Upcoming Services</p>
              <h2 className="text-slate-900 mt-2">{upcomingCount}</h2>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-lg flex items-center justify-center">
              <Calendar className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Avg Monthly Cost</p>
              <h2 className="text-slate-900 mt-2">PKR 3,240</h2>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Alerts + Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Maintenance Alerts */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-slate-900 mb-4">Maintenance Predictions</h3>

          <div className="space-y-3">
            {loading && <p className="text-slate-600">Loading alerts...</p>}
            {!loading && !maintenanceAlerts.length && <p className="text-slate-600">No maintenance requests found.</p>}
            {maintenanceAlerts.map((alert, index) => (
              <div
                key={index}
                className={`p-4 rounded-lg border-l-4 ${
                  alert.priority === "critical"
                    ? "bg-red-50 border-red-500"
                    : alert.priority === "high"
                    ? "bg-orange-50 border-orange-500"
                    : alert.priority === "medium"
                    ? "bg-yellow-50 border-yellow-500"
                    : "bg-blue-50 border-blue-500"
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-slate-900">{alert.bus}</h4>
                      <span
                        className={`px-2 py-0.5 rounded text-xs ${
                          alert.priority === "critical"
                            ? "bg-red-200 text-red-900"
                            : alert.priority === "high"
                            ? "bg-orange-200 text-orange-900"
                            : alert.priority === "medium"
                            ? "bg-yellow-200 text-yellow-900"
                            : "bg-blue-200 text-blue-900"
                        }`}
                      >
                        {alert.priority}
                      </span>
                    </div>

                    <p className="text-slate-700 text-sm mb-2">{alert.issue}</p>

                    <div className="flex items-center gap-4 text-xs text-slate-600">
                      <span>Predicted: {alert.predictedDate}</span>
                      <span>•</span>
                      <span>Mileage: {alert.mileage}</span>
                    </div>
                  </div>

                  <button
                    className={`px-3 py-1 rounded text-sm ${
                      alert.priority === "critical" || alert.priority === "high"
                        ? "bg-red-600 text-white hover:bg-red-700"
                        : "bg-slate-600 text-white hover:bg-slate-700"
                    }`}
                    onClick={() => handleSchedule(alert)}
                    disabled={String(savingId) === String(alert._id)}
                  >
                    Schedule Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-slate-900 mb-4">Maintenance Prediction Accuracy</h3>

          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={maintenanceTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="predicted" stroke="#06b6d4" strokeWidth={2} name="AI Predicted" />
              <Line type="monotone" dataKey="actual" stroke="#10b981" strokeWidth={2} name="Actual" />
            </LineChart>
          </ResponsiveContainer>

          <div className="mt-6 p-4 bg-green-50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <span className="text-green-900">Prediction Accuracy: 94%</span>
            </div>
            <p className="text-green-800 text-sm">
              Our AI model predicts maintenance needs with high accuracy, reducing unexpected breakdowns.
            </p>
          </div>
        </div>

      </div>

      {/* Service History */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-slate-900 mb-4">Recent Service History</h3>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-3 px-4 text-slate-700">Bus</th>
                <th className="text-left py-3 px-4 text-slate-700">Service Type</th>
                <th className="text-left py-3 px-4 text-slate-700">Date</th>
                <th className="text-left py-3 px-4 text-slate-700">Cost</th>
                <th className="text-left py-3 px-4 text-slate-700">Status</th>
              </tr>
            </thead>

            <tbody>
              {serviceHistory.map((service, index) => (
                <tr key={index} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-3 px-4 text-slate-900">{service.bus}</td>
                  <td className="py-3 px-4 text-slate-900">{service.service}</td>
                  <td className="py-3 px-4 text-slate-900">{service.date}</td>
                  <td className="py-3 px-4 text-slate-900">{service.cost}</td>
                  <td className="py-3 px-4">
                    <span className="px-3 py-1 bg-green-100 text-green-800 rounded text-sm">{service.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>

          </table>
        </div>
      </div>

    </div>
  );
}
