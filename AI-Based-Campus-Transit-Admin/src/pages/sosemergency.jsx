// src/pages/sosemergency.jsx
import { useEffect, useMemo, useState, useRef } from "react";
import {
  AlertTriangle,
  Phone,
  MapPin,
  Clock,
  User,
  Bus,
  CheckCircle,
  Navigation,
  X,
  Search as SearchIcon,
  Filter as FilterIcon,
  RefreshCw
} from "lucide-react";

import { sosApi } from "../services/api";
import { socketService } from "../services/socket";

/* Map view removed: Leaflet imports and marker icon configuration are no longer needed */

export default function SOSEmergency() {
  const [alerts, setAlerts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [showDetail, setShowDetail] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // UI state
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | pending | responding | resolved
  const [priorityFilter, setPriorityFilter] = useState("all"); // all | high | medium | low
  const [toast, setToast] = useState(null); // { type, message }

  // compute derived counts
  const counts = useMemo(() => {
    return {
      pending: alerts.filter((a) => a.status === "pending").length,
      responding: alerts.filter((a) => a.status === "responding").length,
      resolved: alerts.filter((a) => a.status === "resolved").length,
      total: alerts.length,
    };
  }, [alerts]);

  const load = async () => {
    try {
      setError('');
      setLoading(true);
      const data = await sosApi.list();

      const list = Array.isArray(data) ? data : [];
      const mapped = list.map((a) => {
        const raised = a.raisedAt ? new Date(a.raisedAt) : null;
        const minutesAgo = raised ? Math.max(0, Math.floor((Date.now() - raised.getTime()) / 60000)) : null;
        const timeElapsed =
          minutesAgo === null ? '-' : minutesAgo < 60 ? `${minutesAgo} minutes ago` : `${Math.floor(minutesAgo / 60)} hours ago`;

        const coords = a?.location?.coordinates;
        const lat = Array.isArray(coords) && coords.length === 2 ? coords[1] : null;
        const lng = Array.isArray(coords) && coords.length === 2 ? coords[0] : null;

        return {
          _id: a._id,
          id: a.code || a._id,
          studentName: a.studentId?.name || 'Unknown Student',
          studentId: a.studentId?.code || '-',
          busNo: a.busId?.code || '-',
          location: {
            lat,
            lng,
            address: a.addressText || 'Unknown location',
          },
          timestamp: raised ? raised.toLocaleString() : '-',
          status: a.status,
          priority: a.priority,
          timeElapsed,
          studentPhone: a.studentId?.phone || '',
          driverName: '',
          driverPhone: '',
        };
      });

      setAlerts(mapped);
    } catch (e) {
      setError(e?.message || 'Failed to load SOS alerts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Real-time socket.io listeners for SOS (socket connected globally in MainLayout)
  useEffect(() => {
    console.log('[SOS Emergency] Setting up socket listeners. Socket connected:', socketService.connected, 'Socket ID:', socketService.getSocket()?.id);
    
    // Debug: Log all incoming socket events
    const debugListener = (eventName) => (data) => {
      console.log(`[SOS Emergency] Received ${eventName}:`, data);
    };
    
    // Listen for new SOS alerts from mobile app
    socketService.onSOSAlert((data) => {
      console.log('[SOS Emergency] New SOS alert received:', data);
      // Reload alerts to get the new one with populated data
      load();

      // Show toast notification
      const studentName = data.sosAlert?.studentId?.name || 'A student';
      setToast({
        type: 'sos',
        message: `🚨 SOS Alert from ${studentName}!`
      });

      // Auto-hide toast after 5 seconds
      setTimeout(() => setToast(null), 5000);

      // Show browser notification if supported
      if (Notification.permission === 'granted') {
        new Notification('🚨 SOS Alert', {
          body: `Emergency from ${studentName}`,
          icon: '/favicon.ico'
        });
      }
    });

    // Also listen using generic on for debugging
    socketService.on('sos:alert', debugListener('sos:alert'));
    socketService.on('sos:updated', debugListener('sos:updated'));

    // Listen for SOS updates (resolved, responding)
    socketService.onSOSUpdated((data) => {
      console.log('[SOS Emergency] SOS updated:', data);
      load();
    });

    // Request notification permission
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }

    return () => {
      // Clean up listeners only - socket remains connected globally
      socketService.off('sos:alert');
      socketService.off('sos:updated');
    };
  }, []);

  // broadcast active SOS count (pending + responding) so other components (e.g., Sidebar) can show a live badge
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("sos-pending-count", {
          detail: { active: counts.pending + counts.responding },
        })
      );
    }
  }, [counts.pending, counts.responding]);

  // filters + search
  const filtered = useMemo(() => {
    return alerts.filter((a) => {
      // by default, hide resolved alerts from the main list unless explicitly filtering for them
      if (statusFilter === "all" && a.status === "resolved") return false;
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (priorityFilter !== "all" && a.priority !== priorityFilter) return false;
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        a.studentName.toLowerCase().includes(q) ||
        a.studentId.toLowerCase().includes(q) ||
        a.busNo.toLowerCase().includes(q) ||
        a.location.address.toLowerCase().includes(q)
      );
    });
  }, [alerts, statusFilter, priorityFilter, search]);

  // selecting alert: open modal
  const handleViewDetails = (alert) => {
    setSelected(alert);
    setShowDetail(true);
  };

  // mark resolved (persist)
  const handleMarkResolved = async (id) => {
    const alert = alerts.find((a) => a.id === id);
    const dbId = alert?._id;
    if (!dbId) return;
    if (!window.confirm('Mark this SOS alert as resolved?')) return;

    try {
      setSaving(true);
      await sosApi.update(dbId, { status: 'resolved', resolvedAt: new Date().toISOString() });
      await load();
      setShowDetail(false);
      setSelected(null);
    } catch (e) {
      setError(e?.message || 'Failed to resolve SOS alert');
    } finally {
      setSaving(false);
    }
  };

  // call (demo)
  const handleCall = (phone) => {
    // open tel: on devices — for demo we just alert
    window.open(`tel:${phone}`);
  };

  return (
    <div className="space-y-6 relative">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 animate-bounce">
          <div className="bg-red-600 text-white px-6 py-4 rounded-lg shadow-lg flex items-center gap-3">
            <AlertTriangle className="w-6 h-6" />
            <span className="font-semibold">{toast.message}</span>
            <button 
              onClick={() => setToast(null)}
              className="ml-2 text-white/80 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-orange-500 rounded-xl flex items-center justify-center animate-pulse shadow">
            <AlertTriangle className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-slate-900 text-xl md:text-2xl">SOS Emergency Alerts</h1>
            <p className="text-slate-600 mt-1">Real-time emergency response system — monitor, respond and track incidents</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={load}
            disabled={loading}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>
      )}

      {/* Stats / Filters */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard
            label="Pending Alerts"
            value={counts.pending}
            tone="red"
            Icon={AlertTriangle}
            iconBg="bg-red-500"
          />
          <StatCard
            label="In Response"
            value={counts.responding}
            tone="yellow"
            Icon={Navigation}
            iconBg="bg-amber-400"
          />
          <StatCard
            label="Resolved Today"
            value={counts.resolved}
            tone="green"
            Icon={CheckCircle}
            iconBg="bg-emerald-500"
          />
        </div>

        <div className="lg:col-span-2 bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center gap-2 mb-3">
            <div className="relative flex-1">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student, ID, bus or address..."
                className="w-full pl-10 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 border rounded-lg">
                <option value="all">All status</option>
                <option value="pending">Pending</option>
                <option value="responding">Responding</option>
                <option value="resolved">Resolved</option>
              </select>

              <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="px-3 py-2 border rounded-lg">
                <option value="all">All priority</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
          <div className="text-xs text-slate-500">Showing {filtered.length} of {counts.total} alerts</div>
        </div>
      </div>

      {/* Main Grid: Alerts list */}
      <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
        {/* Alerts list — table on desktop, card on mobile */}
        <div className="bg-white rounded-xl p-4 border border-slate-200 overflow-auto">
          <h3 className="text-slate-900 mb-3">All Alerts</h3>

          {loading && <p className="text-slate-600">Loading alerts...</p>}

          {/* Responsive: table for lg up, cards for small */}
          <div className="hidden lg:block">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs text-slate-600 border-b">
                  <th className="py-2 px-3">Alert</th>
                  <th className="py-2 px-3">Location</th>
                  <th className="py-2 px-3">Bus</th>
                  <th className="py-2 px-3">Time</th>
                  <th className="py-2 px-3">Priority</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.id} className={`border-b hover:bg-slate-50 ${a.status === "pending" ? "bg-red-50" : ""}`}>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-red-500 to-orange-500 text-white flex items-center justify-center">
                          {a.studentName.charAt(0)}
                        </div>
                        <div>
                          <div className="font-medium text-slate-900">{a.studentName}</div>
                          <div className="text-xs text-slate-600">{a.studentId}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-900">{a.location.address}</td>
                    <td className="py-3 px-3">{a.busNo}</td>
                    <td className="py-3 px-3">
                      <div className="text-slate-900 text-sm">{a.timeElapsed}</div>
                      <div className="text-xs text-slate-500">{a.timestamp}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-1 rounded text-xs ${
                        a.priority === "high" ? "bg-red-200 text-red-900" :
                        a.priority === "medium" ? "bg-yellow-200 text-yellow-900" :
                        "bg-blue-200 text-blue-900"
                      }`}>{a.priority}</span>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`px-3 py-1 rounded text-xs ${
                        a.status === "pending" ? "bg-red-100 text-red-800" :
                        a.status === "responding" ? "bg-yellow-100 text-yellow-800" :
                        "bg-green-100 text-green-800"
                      }`}>{a.status}</span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleViewDetails(a)}
                          className="px-3 py-1 rounded bg-slate-200 hover:bg-slate-300 text-sm"
                        >
                          Details
                        </button>
                        <button
                          onClick={() => handleCall(a.studentPhone)}
                          disabled={!a.studentPhone}
                          className="px-3 py-1 rounded bg-cyan-600 text-white hover:bg-cyan-700 text-sm"
                        >
                          Call
                        </button>
                        {a.status !== "resolved" && (
                          <button
                            onClick={() => handleMarkResolved(a.id)}
                            disabled={saving}
                            className="px-3 py-1 rounded bg-green-600 text-white hover:bg-green-700 text-sm disabled:opacity-50"
                          >
                            Resolve
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile card list */}
          <div className="lg:hidden space-y-3">
            {filtered.map((a) => (
              <div key={a.id} className={`p-3 rounded-lg border ${a.status === "pending" ? "border-red-300 bg-red-50" : "border-slate-200 bg-white"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-red-500 to-orange-500 text-white flex items-center justify-center">
                        {a.studentName.charAt(0)}
                      </div>
                      <div>
                        <div className="font-medium text-slate-900">{a.studentName}</div>
                        <div className="text-xs text-slate-600">{a.studentId} • {a.busNo}</div>
                      </div>
                    </div>
                    <div className="text-xs text-slate-600 mt-2">{a.location.address}</div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-slate-500">{a.timeElapsed}</div>
                    <div className="mt-2 flex flex-col gap-2">
                      <button
                        onClick={() => handleViewDetails(a)}
                        className="px-3 py-1 rounded bg-slate-200 hover:bg-slate-300 text-sm"
                      >
                        Details
                      </button>
                      <button
                        onClick={() => handleCall(a.studentPhone)}
                        disabled={!a.studentPhone}
                        className="px-3 py-1 rounded bg-cyan-600 text-white hover:bg-cyan-700 text-sm"
                      >
                        Call
                      </button>
                      {a.status !== "resolved" && (
                        <button
                          onClick={() => handleMarkResolved(a.id)}
                          disabled={saving}
                          className="px-3 py-1 rounded bg-green-600 text-white hover:bg-green-700 text-sm disabled:opacity-50"
                        >
                          Resolve
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>

      {/* Detail modal */}
      {showDetail && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            {/* header */}
            <div className="flex items-center justify-between p-4 border-b">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-red-500 text-white flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-lg font-medium">{selected.studentName}</div>
                  <div className="text-xs text-slate-500">{selected.id} • {selected.busNo}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setShowDetail(false)} className="p-2 rounded hover:bg-slate-100"><X /></button>
              </div>
            </div>

            {/* body */}
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-50 rounded p-4">
                  <h4 className="font-medium mb-2 flex items-center gap-2"><User className="w-4 h-4 text-red-600" /> Student</h4>
                  <div className="text-sm text-slate-700">ID: {selected.studentId}</div>
                  <div className="text-sm text-slate-700">Contact: <button onClick={() => handleCall(selected.studentPhone)} className="text-cyan-600 underline">{selected.studentPhone}</button></div>
                  <div className="mt-2">
                    <button onClick={() => handleCall(selected.studentPhone)} className="px-3 py-2 bg-green-600 text-white rounded">Call Student</button>
                  </div>
                </div>

                <div className="bg-slate-50 rounded p-4">
                  <h4 className="font-medium mb-2 flex items-center gap-2"><Bus className="w-4 h-4 text-blue-600" /> Driver / Bus</h4>
                  <div className="text-sm text-slate-700">Bus: {selected.busNo}</div>
                  <div className="text-sm text-slate-700">Driver: {selected.driverName || 'Not available'}</div>
                  <div className="text-sm text-slate-700">Contact: {selected.driverPhone ? <button onClick={() => handleCall(selected.driverPhone)} className="text-cyan-600 underline">{selected.driverPhone}</button> : 'Not available'}</div>
                  <div className="mt-2">
                    <button onClick={() => handleCall(selected.driverPhone)} disabled={!selected.driverPhone} className="px-3 py-2 bg-blue-600 text-white rounded disabled:opacity-50">Call Driver</button>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 rounded p-4">
                <h4 className="font-medium mb-2 flex items-center gap-2"><MapPin className="w-4 h-4 text-red-600" /> Location</h4>
                <div className="text-sm text-slate-700">{selected.location.address}</div>
                <div className="mt-3 flex gap-2">
                  <button
                    className="px-3 py-2 bg-red-600 text-white rounded"
                    onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${selected.location.lat},${selected.location.lng}`)}
                    disabled={selected.location.lat == null || selected.location.lng == null}
                  >
                    <Navigation className="w-4 h-4 inline" /> Directions
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-50 rounded p-4">
                  <p className="text-sm text-slate-600">Alert Time</p>
                  <p className="text-slate-900 mt-1">{selected.timestamp}</p>
                </div>
                <div className="bg-slate-50 rounded p-4">
                  <p className="text-sm text-slate-600">Elapsed</p>
                  <p className="text-slate-900 mt-1">{selected.timeElapsed}</p>
                </div>
              </div>

              <div>
                <label className="block text-sm text-slate-700 mb-2">Response Notes</label>
                <textarea placeholder="Write actions, observations..." className="w-full border p-3 rounded focus:outline-none focus:ring-2 focus:ring-cyan-500" rows={4} />
              </div>

              <div className="flex gap-2">
                {selected.status !== "resolved" && (
                  <button onClick={() => handleMarkResolved(selected.id)} disabled={saving} className="flex-1 px-4 py-3 bg-green-600 text-white rounded disabled:opacity-50">Mark Resolved</button>
                )}
                <button onClick={() => setShowDetail(false)} className="px-6 py-3 border rounded">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

/* ---------- Small helper components ---------- */

function StatCard({ label, value, tone = "blue", Icon, iconBg }) {
  const toneClasses = {
    red: { bg: "from-red-50 to-red-100", border: "border-red-200", text: "text-red-700" },
    yellow: { bg: "from-yellow-50 to-yellow-100", border: "border-yellow-200", text: "text-yellow-700" },
    green: { bg: "from-green-50 to-green-100", border: "border-green-200", text: "text-green-700" },
    blue: { bg: "from-blue-50 to-blue-100", border: "border-blue-200", text: "text-blue-700" },
  }[tone];

  return (
    <div className={`rounded-xl p-4 bg-gradient-to-br ${toneClasses.bg} border ${toneClasses.border} flex items-center justify-between`}>
      <div>
        <p className={`text-sm ${toneClasses.text}`}>{label}</p>
        <div className="text-2xl font-semibold text-slate-900 mt-2">{value}</div>
      </div>
      {Icon && (
        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${iconBg}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      )}
    </div>
  );
}
