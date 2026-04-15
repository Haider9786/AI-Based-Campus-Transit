import { useEffect, useMemo, useState } from "react";
import { MapPin, Bus, Phone, Clock, RefreshCw } from "lucide-react";
import { telemetryApi } from "../services/api";

export default function LiveTracking() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [items, setItems] = useState([]);

  const load = async () => {
    try {
      setError('');
      setLoading(true);
      const data = await telemetryApi.latest();
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e?.message || 'Failed to load live tracking data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, []);

  const activeBuses = useMemo(() => {
    return items.map((it) => {
      const bus = it?.bus;
      const telemetry = it?.telemetry;
      const assignment = it?.assignment;

      const coords = telemetry?.location?.coordinates;
      const lat = Array.isArray(coords) && coords.length === 2 ? coords[1] : null;
      const lng = Array.isArray(coords) && coords.length === 2 ? coords[0] : null;

      return {
        id: bus?._id,
        number: bus?.code || '-',
        route: assignment?.routeId?.name || '-',
        driver: assignment?.driverId?.name || '-',
        phone: assignment?.driverId?.phone || '',
        location: lat != null && lng != null ? `${lat.toFixed(5)}, ${lng.toFixed(5)}` : 'Unknown',
        eta: telemetry?.recordedAt ? new Date(telemetry.recordedAt).toLocaleTimeString() : '-',
        passengers: '-',
        status: 'on-route',
      };
    });
  }, [items]);

  const delayedCount = 0;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-slate-900">Live Bus Tracking</h1>
        <p className="text-slate-600 mt-1">Real-time location monitoring for all active buses</p>
      </div>

      {error && (
        <div className="p-3 rounded border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Live Map Section */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="h-[600px] bg-slate-100 flex items-center justify-center relative">
            <div className="text-center">
              <MapPin className="w-16 h-16 text-cyan-600 mx-auto mb-4" />

              <h3 className="text-slate-900 mb-2">Live Map View</h3>
              <p className="text-slate-600">Real-time GPS tracking of all active buses</p>

              <div className="mt-4">
                <button
                  onClick={load}
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-sm disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 max-w-md mx-auto">
                <div className="p-4 bg-white rounded-lg shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-sm text-slate-700">Active Buses</span>
                  </div>
                  <p className="text-slate-900">{activeBuses.length}</p>
                </div>

                <div className="p-4 bg-white rounded-lg shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    <span className="text-sm text-slate-700">Delayed</span>
                  </div>
                  <p className="text-slate-900">{delayedCount}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Active Bus List */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-slate-900 mb-4">Active Buses</h3>

          {loading && <p className="text-slate-600">Loading buses...</p>}

          <div className="space-y-3 max-h-[550px] overflow-y-auto">
            {activeBuses.map((bus) => (
              <div
                key={bus.id}
                className={`p-4 rounded-lg border-2 transition-all cursor-pointer hover:shadow-md ${
                  bus.status === "delayed"
                    ? "border-red-200 bg-red-50"
                    : "border-slate-200 hover:border-cyan-400"
                }`}
              >
                {/* Bus Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        bus.status === "delayed"
                          ? "bg-red-500"
                          : "bg-gradient-to-br from-cyan-500 to-blue-600"
                      }`}
                    >
                      <Bus className="w-5 h-5 text-white" />
                    </div>

                    <div>
                      <p className="text-slate-900">{bus.number}</p>
                      <p className="text-slate-600 text-xs">{bus.route}</p>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-1 rounded text-xs ${
                      bus.status === "delayed"
                        ? "bg-red-200 text-red-900"
                        : "bg-green-200 text-green-900"
                    }`}
                  >
                    {bus.status}
                  </span>
                </div>

                {/* Bus Details */}
                <div className="space-y-2 mb-3">
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-slate-500" />
                    <span className="text-slate-700">{bus.location}</span>
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="w-4 h-4 text-slate-500" />
                    <span className="text-slate-700">ETA: {bus.eta}</span>
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-slate-600">Passengers: {bus.passengers}</span>
                  </div>
                </div>

                {/* Contact Driver */}
                <div className="pt-3 border-t border-slate-200">
                  <p className="text-xs text-slate-600 mb-1">Driver: {bus.driver}</p>

                  <button
                    onClick={() => bus.phone && window.open(`tel:${bus.phone}`)}
                    disabled={!bus.phone}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors text-sm disabled:opacity-50"
                  >
                    <Phone className="w-4 h-4" />
                    Contact Driver
                  </button>
                </div>

              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
