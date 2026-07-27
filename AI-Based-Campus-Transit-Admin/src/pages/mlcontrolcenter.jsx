import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Loader2,
  MapPin,
  RefreshCw,
  Route as RouteIcon,
  Target,
  Wrench,
} from 'lucide-react';
import { aiMlApi, routeApi } from '../services/api';
import { socketService } from '../services/socket';

const DEFAULT_THRESHOLDS = {
  mileageSinceServiceKm: 7000,
  engineHours: 220,
  daysSinceService: 75,
};

function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString();
}

function formatSummary(value) {
  if (!value || typeof value !== 'object') return '-';
  const entries = Object.entries(value);
  if (!entries.length) return '-';
  return entries
    .slice(0, 3)
    .map(([key, entryValue]) => `${key}: ${typeof entryValue === 'object' ? JSON.stringify(entryValue) : String(entryValue)}`)
    .join(' | ');
}

function MetricCard({ label, value, detail, icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-2 text-3xl text-slate-900">{value}</p>
          {detail && <p className="mt-2 text-xs text-slate-500">{detail}</p>}
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
          {icon}
        </div>
      </div>
    </div>
  );
}

function SectionCard({ title, subtitle, action, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-slate-900">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function MLControlCenter() {
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');
  const [maintenanceAlerts, setMaintenanceAlerts] = useState([]);
  const [stopSuggestions, setStopSuggestions] = useState([]);
  const [optimizationResult, setOptimizationResult] = useState(null);
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      setMessage('');
      const [routesRes, runsRes] = await Promise.all([routeApi.list(), aiMlApi.listRuns({ limit: 50 })]);
      const routeList = Array.isArray(routesRes) ? routesRes : [];
      setRoutes(routeList);
      setRuns(Array.isArray(runsRes?.runs) ? runsRes.runs : []);
      if (!selectedRouteId && routeList.length) {
        setSelectedRouteId(routeList[0]._id);
      }
      setLastUpdated(new Date().toLocaleString());
    } catch (error) {
      setMessage(`Failed to load ML page data: ${error.message}`);
    } finally {
      setLoading(false);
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

  const selectedRoute = useMemo(
    () => routes.find((route) => String(route._id) === String(selectedRouteId)) || null,
    [routes, selectedRouteId]
  );

  const runCounts = useMemo(() => {
    return runs.reduce(
      (acc, run) => {
        acc.total += 1;
        if (run.algorithm === 'maintenance') acc.maintenance += 1;
        if (run.algorithm === 'stop-suggestions') acc.stops += 1;
        if (run.algorithm === 'route-optimization') acc.routes += 1;
        if (run.status === 'failed') acc.failed += 1;
        return acc;
      },
      { total: 0, maintenance: 0, stops: 0, routes: 0, failed: 0 }
    );
  }, [runs]);

  const latestRuns = useMemo(() => {
    return {
      maintenance: runs.find((run) => run.algorithm === 'maintenance') || null,
      stops: runs.find((run) => run.algorithm === 'stop-suggestions') || null,
      routes: runs.find((run) => run.algorithm === 'route-optimization') || null,
    };
  }, [runs]);

  const runMaintenance = async () => {
    try {
      setBusy('maintenance');
      const res = await aiMlApi.runMaintenanceAnalysis({
        useDataset: true,
        thresholds: DEFAULT_THRESHOLDS,
      });
      setMaintenanceAlerts(Array.isArray(res.alerts) ? res.alerts : []);
      setMessage(`Maintenance analysis completed. Alerts: ${res.count || 0}`);
      await load();
    } catch (error) {
      setMessage(`Maintenance analysis failed: ${error.message}`);
    } finally {
      setBusy('');
    }
  };

  const runStopSuggestions = async () => {
    try {
      if (!selectedRouteId) {
        setMessage('Select a route first');
        return;
      }
      setBusy('stops');
      const res = await aiMlApi.suggestStops({
        useDataset: true,
        route_id: selectedRouteId,
      });
      setStopSuggestions(Array.isArray(res.suggestions) ? res.suggestions : []);
      setMessage(`Stop suggestion completed. Clusters: ${res.k || 0}`);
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
      setOptimizationResult(res || null);
      setMessage(`Route optimization completed with ${res?.solver || 'unknown solver'}`);
      await load();
    } catch (error) {
      setMessage(`Route optimization failed: ${error.message}`);
    } finally {
      setBusy('');
    }
  };

  const runFullSuite = async () => {
    try {
      setBusy('full');
      setMessage('Running full ML suite...');
      await runMaintenance();
      await runStopSuggestions();
      await runRouteOptimization();
      setMessage('Full ML suite completed with live backend data.');
    } finally {
      setBusy('');
    }
  };

  const maintenanceCritical = maintenanceAlerts.filter((item) => item.alert_level === 'critical' || item.priority === 'critical');
  const maintenanceTop = maintenanceAlerts.slice(0, 6);
  const suggestedStops = stopSuggestions.slice(0, 8);
  const orderedStops = Array.isArray(optimizationResult?.orderedStops) ? optimizationResult.orderedStops : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-slate-900">ML Control Center</h1>
          <p className="text-slate-600 mt-1">
            Run predictive maintenance, stop clustering, and route optimization against live backend data.
          </p>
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

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard label="Routes" value={routes.length} detail={lastUpdated ? `Updated ${lastUpdated}` : 'No route data loaded'} icon={<RouteIcon className="h-5 w-5" />} />
        <MetricCard label="Runs" value={runCounts.total} detail="Persisted ML executions" icon={<BarChart3 className="h-5 w-5" />} />
        <MetricCard label="Critical alerts" value={maintenanceCritical.length} detail="From live maintenance analysis" icon={<AlertTriangle className="h-5 w-5" />} />
        <MetricCard label="Last refresh" value={lastUpdated ? 'Loaded' : '-'} detail={lastUpdated || 'Waiting for data'} icon={<Loader2 className="h-5 w-5" />} />
      </div>

      {message && (
        <div className="p-3 rounded border border-slate-200 bg-slate-50 text-slate-700 text-sm">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Maintenance runs"
          value={runCounts.maintenance}
          detail={latestRuns.maintenance ? `Last run: ${formatDate(latestRuns.maintenance.runAt)}` : 'No recorded maintenance run'}
          icon={<Wrench className="h-5 w-5" />}
        />
        <MetricCard
          label="Stop clustering runs"
          value={runCounts.stops}
          detail={latestRuns.stops ? `Last run: ${formatDate(latestRuns.stops.runAt)}` : 'No recorded stop clustering run'}
          icon={<MapPin className="h-5 w-5" />}
        />
        <MetricCard
          label="Route optimization runs"
          value={runCounts.routes}
          detail={latestRuns.routes ? `Last run: ${formatDate(latestRuns.routes.runAt)}` : 'No recorded optimization run'}
          icon={<RouteIcon className="h-5 w-5" />}
        />
        <MetricCard
          label="Failed runs"
          value={runCounts.failed}
          detail="Persisted failure records from backend ML jobs"
          icon={<AlertTriangle className="h-5 w-5" />}
        />
      </div>

      <SectionCard
        title="Controls"
        subtitle="Choose a route and run the live backend workflows."
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-sm text-slate-700">Target route for optimization</label>
            <select
              value={selectedRouteId}
              onChange={(e) => setSelectedRouteId(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            >
              <option value="">Select route</option>
              {routes.map((route) => (
                <option key={route._id} value={route._id}>
                  {route.code} - {route.name}
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-slate-500">
              {selectedRoute
                ? `Selected route: ${selectedRoute.code} - ${selectedRoute.name}${selectedRoute.distanceKm ? ` (${selectedRoute.distanceKm} km)` : ''}`
                : 'No route selected yet.'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-600">Execution status</p>
            <p className="mt-2 text-sm text-slate-900">
              {busy ? (
                <span className="inline-flex items-center gap-2 text-cyan-700">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running {busy === 'full' ? 'full suite' : busy}...
                </span>
              ) : (
                'Idle'
              )}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Results are written to MLRun and mirrored in the dashboard.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            onClick={runMaintenance}
            disabled={busy !== ''}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm text-white transition hover:bg-red-700 disabled:opacity-50"
          >
            <Wrench className="h-4 w-4" />
            {busy === 'maintenance' ? 'Running...' : 'Run maintenance analysis'}
          </button>
          <button
            onClick={runStopSuggestions}
            disabled={busy !== ''}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm text-white transition hover:bg-cyan-700 disabled:opacity-50"
          >
            <MapPin className="h-4 w-4" />
            {busy === 'stops' ? 'Running...' : 'Suggest main stops'}
          </button>
          <button
            onClick={runRouteOptimization}
            disabled={busy !== ''}
            className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm text-white transition hover:bg-purple-700 disabled:opacity-50"
          >
            <RouteIcon className="h-4 w-4" />
            {busy === 'routes' ? 'Running...' : 'Optimize route'}
          </button>
          <button
            onClick={runFullSuite}
            disabled={busy !== ''}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <Target className="h-4 w-4" />
            {busy === 'full' ? 'Running...' : 'Run full ML suite'}
          </button>
        </div>
      </SectionCard>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <SectionCard
          title="Maintenance predictions"
          subtitle={`Live alerts from the backend (${maintenanceAlerts.length} total, ${maintenanceCritical.length} critical).`}
        >
          {maintenanceTop.length ? (
            <div className="space-y-3">
              {maintenanceTop.map((alert, index) => (
                <div key={`${alert.bus_id || alert.busId || index}`} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-slate-900">{alert.bus_code || alert.busCode || `Bus ${index + 1}`}</p>
                      <p className="text-xs text-slate-500">
                        Priority: {alert.alert_level || alert.priority || 'unknown'}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs ${
                        (alert.alert_level || alert.priority) === 'critical'
                          ? 'bg-red-100 text-red-800'
                          : (alert.alert_level || alert.priority) === 'high'
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {alert.predicted_days_remaining ?? alert.score ?? '-'}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-slate-700">
                    <div>
                      <p className="text-xs text-slate-500">Days remaining</p>
                      <p>{alert.predicted_days_remaining ?? '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Confidence</p>
                      <p>{typeof alert.confidence === 'number' ? `${Math.round(alert.confidence * 100)}%` : '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Mileage since service</p>
                      <p>{alert.metrics?.mileageSinceServiceKm ?? alert.current_mileage ?? '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Days since service</p>
                      <p>{alert.metrics?.daysSinceService ?? '-'}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-slate-600">{alert.recommendedAction || alert.recommendation || 'No recommendation returned.'}</p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={<Wrench className="h-5 w-5" />} text="No maintenance alerts loaded yet. Run maintenance analysis to populate real alerts." />
          )}
        </SectionCard>

        <SectionCard
          title="Stop suggestions"
          subtitle={`Clustered stop candidates for the selected route (${suggestedStops.length} shown).`}
        >
          {suggestedStops.length ? (
            <div className="space-y-3">
              {suggestedStops.map((stop, index) => (
                <div key={`${stop.stopName || index}`} className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4">
                  <div>
                    <p className="text-slate-900">{stop.stopName || `Suggested Stop ${index + 1}`}</p>
                    <p className="text-xs text-slate-500">
                      {typeof stop.location?.lat === 'number' && typeof stop.location?.lng === 'number'
                        ? `${stop.location.lat.toFixed(5)}, ${stop.location.lng.toFixed(5)}`
                        : 'No coordinates available'}
                    </p>
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 text-slate-400" />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={<MapPin className="h-5 w-5" />} text="No stop suggestions loaded yet. Run suggestion analysis to generate live clustered stops." />
          )}
        </SectionCard>

        <SectionCard
          title="Route optimization"
          subtitle="Latest route solver output and ordered stops from the backend."
        >
          {optimizationResult ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <InfoTile label="Solver" value={optimizationResult.solver || '-'} />
                <InfoTile label="Traffic provider" value={optimizationResult.trafficProvider || '-'} />
                <InfoTile label="ETA" value={optimizationResult.estimatedTotalMinutes != null ? `${optimizationResult.estimatedTotalMinutes} min` : '-'} />
                <InfoTile label="Stops" value={Array.isArray(optimizationResult.orderedStops) ? optimizationResult.orderedStops.length : 0} />
              </div>
              {optimizationResult.warning && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  {optimizationResult.warning}
                </div>
              )}
              <div>
                <p className="mb-2 text-sm text-slate-600">Ordered stops</p>
                <div className="space-y-2">
                  {orderedStops.length ? (
                    orderedStops.map((stop, index) => (
                      <div key={`${stop.id || stop.stopName || index}`} className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-sm">
                        <span className="text-slate-900">{stop.stopName || stop.name || `Stop ${index + 1}`}</span>
                        <span className="text-slate-500">#{index + 1}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">No ordered stops returned yet.</p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <EmptyState icon={<RouteIcon className="h-5 w-5" />} text="No optimization result loaded yet. Run route optimization to inspect the solver output." />
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Recent ML runs"
        subtitle="Persisted run history from MLRun, newest first."
        action={
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <BarChart3 className="h-4 w-4" />
            {loading ? 'Loading...' : `${runs.length} records`}
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-3 pr-4">Algorithm</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Run at</th>
                <th className="py-3 pr-4">Input summary</th>
                <th className="py-3 pr-4">Output summary</th>
                <th className="py-3 pr-4">Metrics</th>
              </tr>
            </thead>
            <tbody>
              {runs.length ? (
                runs.map((run) => (
                  <tr key={run._id} className="border-b border-slate-100 align-top">
                    <td className="py-3 pr-4 text-slate-900">{run.algorithm}</td>
                    <td className="py-3 pr-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs ${run.status === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {run.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{formatDate(run.runAt)}</td>
                    <td className="py-3 pr-4 text-slate-600">{formatSummary(run.inputSummary)}</td>
                    <td className="py-3 pr-4 text-slate-600">{formatSummary(run.outputSummary)}</td>
                    <td className="py-3 pr-4 text-slate-600">{formatSummary(run.metrics)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No ML runs recorded yet. Run one of the workflows above to generate real history.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

function InfoTile({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-slate-900">{String(value)}</p>
    </div>
  );
}

function EmptyState({ icon, text }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 text-slate-400">{icon}</div>
        <p>{text}</p>
      </div>
    </div>
  );
}
