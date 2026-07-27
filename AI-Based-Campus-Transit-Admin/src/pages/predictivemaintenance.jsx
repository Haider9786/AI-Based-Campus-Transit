import { useEffect, useState } from "react";
import { Wrench, AlertTriangle, CheckCircle, RefreshCw } from "lucide-react";
import { maintenanceApi } from "../services/api";

export default function PredictiveMaintenance() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statistics, setStatistics] = useState(null);

  const load = async () => {
    try {
      setError('');
      setLoading(true);
      console.log('[PredictiveMaintenance] Loading real-time data...');
      
      // Fetch real-time statistics from backend (last 24 hours only)
      const stats = await maintenanceApi.getStatistics();
      console.log('[PredictiveMaintenance] Real-time data received:', stats);
      setStatistics(stats);
    } catch (e) {
      console.error('[PredictiveMaintenance] Error loading data:', e);
      setError(e?.message || 'Failed to load maintenance data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // Refresh every 30 seconds for real-time updates
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleSchedule = async (requestId) => {
    if (!requestId) return;
    try {
      await maintenanceApi.updateRequest(requestId, { status: 'in-progress' });
      await load();
    } catch (e) {
      setError(e?.message || 'Failed to schedule maintenance');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Real-Time Maintenance</h1>
          <p className="text-slate-600 mt-1">Live maintenance status from the last 24 hours</p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-3 rounded border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>
      )}

      {loading && (
        <div className="text-center py-12">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-slate-400" />
          <p className="text-slate-600 mt-4">Loading real-time data...</p>
        </div>
      )}

      {!loading && statistics && (
        <>
          {/* Stats - Real-time 24-hour data */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-600 text-sm">Active Requests (24h)</p>
                  <h2 className="text-slate-900 mt-2">{statistics.activeRequestsCount || 0}</h2>
                </div>
                <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-600 text-sm">Completed Actions (24h)</p>
                  <h2 className="text-slate-900 mt-2">{statistics.recentActionsCount || 0}</h2>
                </div>
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-600 text-sm">Total Cost (24h)</p>
                  <h2 className="text-slate-900 mt-2">PKR {(statistics.totalCostLast24h || 0).toLocaleString()}</h2>
                </div>
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                  <Wrench className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          </div>

          {/* Active Maintenance Requests */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-slate-900 mb-4">Active Maintenance Requests (Last 24 Hours)</h3>
            
            {(!statistics.activeRequests || statistics.activeRequests.length === 0) ? (
              <p className="text-slate-600">No active maintenance requests in the last 24 hours.</p>
            ) : (
              <div className="space-y-3">
                {statistics.activeRequests.map((request) => (
                  <div
                    key={request._id}
                    className={`p-4 rounded-lg border-l-4 ${
                      request.priority === "critical"
                        ? "bg-red-50 border-red-500"
                        : request.priority === "high"
                        ? "bg-orange-50 border-orange-500"
                        : "bg-blue-50 border-blue-500"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="text-slate-900">{request.busId?.code || 'Unknown Bus'}</h4>
                          <span className={`px-2 py-0.5 rounded text-xs ${
                            request.priority === "critical"
                              ? "bg-red-200 text-red-900"
                              : request.priority === "high"
                              ? "bg-orange-200 text-orange-900"
                              : "bg-blue-200 text-blue-900"
                          }`}>
                            {request.priority}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-xs ${
                            request.status === 'in-progress'
                              ? "bg-yellow-200 text-yellow-900"
                              : "bg-gray-200 text-gray-900"
                          }`}>
                            {request.status}
                          </span>
                        </div>
                        <p className="text-slate-700 text-sm">{request.issue}</p>
                      </div>
                      {request.status === 'pending' && (
                        <button
                          onClick={() => handleSchedule(request._id)}
                          className="px-3 py-1 rounded text-sm bg-blue-600 text-white hover:bg-blue-700"
                        >
                          Start Work
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Service History */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-slate-900 mb-4">Recent Service History (Last 24 Hours)</h3>
            
            {(!statistics.recentActions || statistics.recentActions.length === 0) ? (
              <p className="text-slate-600">No maintenance actions completed in the last 24 hours.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left py-3 px-4 text-slate-700">Action</th>
                      <th className="text-left py-3 px-4 text-slate-700">Cost</th>
                      <th className="text-left py-3 px-4 text-slate-700">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {statistics.recentActions.map((action, index) => (
                      <tr key={index} className="border-b border-slate-100">
                        <td className="py-3 px-4 text-slate-900">{action.action}</td>
                        <td className="py-3 px-4 text-slate-900">PKR {action.cost || 0}</td>
                        <td className="py-3 px-4 text-slate-900">
                          {new Date(action.performedAt || action.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
