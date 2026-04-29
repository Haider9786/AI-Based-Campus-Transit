import { useEffect, useState } from 'react';
import { aiMlApi, routeApi } from '../services/api';
import { socketService } from '../services/socket';

export default function MLControlCenter() {
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [maintenanceAlerts, setMaintenanceAlerts] = useState([]);
  const [stopSuggestions, setStopSuggestions] = useState([]);
  const [optimizationResult, setOptimizationResult] = useState(null);
  const [runs, setRuns] = useState([]);

  const load = async () => {
    try {
      const [routesRes, runsRes] = await Promise.all([routeApi.list(), aiMlApi.listRuns({ limit: 30 })]);
      setRoutes(routesRes || []);
      if (!selectedRouteId && routesRes?.length) setSelectedRouteId(routesRes[0]._id);
      setRuns(runsRes?.runs || []);
    } catch (error) {
      setMessage(`Failed to load ML page data: ${error.message}`);
    }
  };

  useEffect(() => {
    load();
    // load is stable enough for initial page boot in this screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    socketService.onMaintenanceAlerts((data) => setMaintenanceAlerts(Array.isArray(data) ? data : []));
    socketService.onStopSuggestions((data) => setStopSuggestions(Array.isArray(data) ? data : []));
    socketService.onRouteOptimized((data) => setOptimizationResult(data || null));
    return () => {
      socketService.off('maintenance:alerts');
      socketService.off('stops:suggestions');
      socketService.off('route:optimized');
    };
  }, []);

  const runMaintenance = async () => {
    try {
      setBusy('maintenance');
      const res = await aiMlApi.runMaintenanceAnalysis({
        useDataset: true,
        thresholds: { mileageSinceServiceKm: 7000, engineHours: 220, daysSinceService: 75 },
      });
      setMaintenanceAlerts(res.alerts || []);
      setMessage(`Maintenance run completed (${res.count || 0} alerts)`);
      await load();
    } catch (error) {
      setMessage(`Maintenance run failed: ${error.message}`);
    } finally {
      setBusy('');
    }
  };

  const runStopSuggestions = async () => {
    try {
      setBusy('stops');
      const res = await aiMlApi.suggestStops({ useDataset: true });
      setStopSuggestions(res.suggestions || []);
      setMessage(`Stop suggestion completed (k=${res.k || 0})`);
      await load();
    } catch (error) {
      setMessage(`Stop suggestion failed: ${error.message}`);
    } finally {
      setBusy('');
    }
  };

  const runRouteOptimization = async () => {
    try {
      if (!selectedRouteId) {
        setMessage('Select a route first');
        return;
      }
      setBusy('routes');
      const res = await aiMlApi.optimizeRoute({
        routeId: selectedRouteId,
        useDataset: true,
        maxRideMinutes: 75,
        driverShiftLimitMinutes: 480,
      });
      setOptimizationResult(res);
      setMessage(`Route optimization completed with ${res.solver}`);
      await load();
    } catch (error) {
      setMessage(`Route optimization failed: ${error.message}`);
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-slate-900">ML Control Center</h1>
        <p className="text-slate-600 mt-1">Central place to run and monitor all ML workflows.</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-sm text-slate-700 block mb-1">Target Route for Optimization</label>
            <select
              value={selectedRouteId}
              onChange={(e) => setSelectedRouteId(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
            >
              <option value="">Select route</option>
              {routes.map((route) => (
                <option key={route._id} value={route._id}>
                  {route.code} - {route.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button onClick={runMaintenance} disabled={busy !== ''} className="px-4 py-2 rounded-lg bg-red-600 text-white disabled:opacity-50">
            {busy === 'maintenance' ? 'Running...' : 'Run Maintenance'}
          </button>
          <button onClick={runStopSuggestions} disabled={busy !== ''} className="px-4 py-2 rounded-lg bg-cyan-600 text-white disabled:opacity-50">
            {busy === 'stops' ? 'Running...' : 'Suggest Main Stops'}
          </button>
          <button onClick={runRouteOptimization} disabled={busy !== ''} className="px-4 py-2 rounded-lg bg-purple-600 text-white disabled:opacity-50">
            {busy === 'routes' ? 'Running...' : 'Optimize Route'}
          </button>
        </div>

        {message && <p className="text-sm text-slate-700">{message}</p>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-sm text-slate-600">Maintenance Alerts</p>
          <p className="text-2xl text-slate-900 mt-1">{maintenanceAlerts.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-sm text-slate-600">Suggested Main Stops</p>
          <p className="text-2xl text-slate-900 mt-1">{stopSuggestions.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-sm text-slate-600">Optimized ETA (min)</p>
          <p className="text-2xl text-slate-900 mt-1">{optimizationResult?.estimatedTotalMinutes || '-'}</p>
          <p className="text-xs text-slate-500 mt-1">{optimizationResult?.trafficProvider || 'no run yet'}</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <h3 className="text-slate-900 mb-3">Recent ML Runs</h3>
        <div className="space-y-2">
          {runs.length ? (
            runs.map((run) => (
              <div key={run._id} className="flex justify-between text-sm border-b border-slate-100 pb-2">
                <span className="text-slate-800">{run.algorithm}</span>
                <span className={run.status === 'success' ? 'text-green-700' : 'text-red-700'}>{run.status}</span>
                <span className="text-slate-500">{new Date(run.runAt).toLocaleString()}</span>
              </div>
            ))
          ) : (
            <p className="text-slate-500 text-sm">No runs yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
