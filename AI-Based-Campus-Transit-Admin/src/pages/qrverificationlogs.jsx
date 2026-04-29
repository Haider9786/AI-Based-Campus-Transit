import { useEffect, useMemo, useState } from "react";
import { Search, Filter, Download, CheckCircle, XCircle, Clock } from "lucide-react";
import { qrLogApi } from "../services/api";
import { socketService } from "../services/socket";

export default function QRVerificationLogs() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [logs, setLogs] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterDriver, setFilterDriver] = useState('');
  const [filterBus, setFilterBus] = useState('');

  const load = async () => {
    try {
      setError('');
      setLoading(true);
      const data = await qrLogApi.list({ limit: 200 });
      setLogs(Array.isArray(data.logs) ? data.logs : []);
    } catch (e) {
      setError(e?.message || 'Failed to load QR logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();

    // Listen for real-time QR log updates
    socketService.on('qrlog:new', (data) => {
      console.log('[QR Logs] New log received:', data);
      setLogs((prevLogs) => [data.qrLog, ...prevLogs]);
    });

    return () => {
      socketService.off('qrlog:new');
    };
  }, []);

  const filtered = useMemo(() => {
    let result = logs;

    console.log('[QR Logs Filter] Applying filters:', { search, filterStatus, filterDate, filterDriver, filterBus });
    console.log('[QR Logs Filter] Total logs before filter:', result.length);

    // Apply search filter
    if (search) {
      const q = search.toLowerCase();
      result = result.filter((l) => {
        return (
          l.studentName?.toLowerCase().includes(q) ||
          l.studentEmail?.toLowerCase().includes(q) ||
          l.driverName?.toLowerCase().includes(q) ||
          l.busCode?.toLowerCase().includes(q) ||
          l.routeName?.toLowerCase().includes(q) ||
          l.status?.toLowerCase().includes(q)
        );
      });
      console.log('[QR Logs Filter] After search filter:', result.length);
    }

    // Apply status filter
    if (filterStatus) {
      result = result.filter((l) => l.status === filterStatus);
      console.log('[QR Logs Filter] After status filter:', result.length);
    }

    // Apply date filter
    if (filterDate) {
      const filterDateStr = new Date(filterDate).toISOString().slice(0, 10);
      result = result.filter((l) => {
        const logDate = l.scanDate ? new Date(l.scanDate).toISOString().slice(0, 10) : '';
        return logDate === filterDateStr;
      });
      console.log('[QR Logs Filter] After date filter:', result.length);
    }

    // Apply driver filter
    if (filterDriver) {
      result = result.filter((l) =>
        l.driverName?.toLowerCase().includes(filterDriver.toLowerCase())
      );
      console.log('[QR Logs Filter] After driver filter:', result.length);
    }

    // Apply bus filter
    if (filterBus) {
      result = result.filter((l) =>
        l.busCode?.toLowerCase().includes(filterBus.toLowerCase())
      );
      console.log('[QR Logs Filter] After bus filter:', result.length);
    }

    console.log('[QR Logs Filter] Final filtered count:', result.length);
    return result;
  }, [logs, search, filterStatus, filterDate, filterDriver, filterBus]);

  const todayKey = new Date().toISOString().slice(0, 10);
  const logsToday = logs.filter((l) => (l.scanDate ? String(l.scanDate).slice(0, 10) : '') === todayKey);

  const successCount = logsToday.filter((log) => log.status === "verified").length;
  const failedCount = logsToday.filter((log) => log.status !== "verified").length;
  const successRate = logsToday.length ? Math.round((successCount / logsToday.length) * 100) : 0;

  const exportCsv = (data = filtered, filename = `qr-logs-${new Date().toISOString().slice(0, 10)}.csv`) => {
    const rows = data.map((l) => {
      const dt = l.scanDate ? new Date(l.scanDate) : null;
      return {
        id: l._id,
        student: l.studentName || '',
        studentEmail: l.studentEmail || '',
        driver: l.driverName || '',
        bus: l.busCode || '',
        route: l.routeName || '',
        location: l.locationName || '-',
        scanDate: dt ? dt.toISOString() : '',
        scanTime: l.scanTime || '',
        status: l.status || '',
      };
    });

    const header = ['id', 'student', 'studentEmail', 'driver', 'bus', 'route', 'location', 'scanDate', 'scanTime', 'status'];
    const csv = [header.join(','), ...rows.map((r) => header.map((k) => JSON.stringify(r[k] ?? '')).join(','))].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">QR Code Verification Logs</h1>
          <p className="text-slate-600 mt-1">Track student boarding verification history</p>
        </div>
        <button onClick={exportCsv} className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">
          <Download className="w-5 h-5 text-slate-600" />
          Export Logs
        </button>
      </div>

      {error && (
        <div className="p-3 rounded border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Total Scans Today</p>
              <h2 className="text-slate-900 mt-2">{logsToday.length}</h2>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
              <Clock className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Successful</p>
              <h2 className="text-slate-900 mt-2">{successCount}</h2>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Failed</p>
              <h2 className="text-slate-900 mt-2">{failedCount}</h2>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center">
              <XCircle className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Success Rate</p>
              <h2 className="text-slate-900 mt-2">
                {successRate}%
              </h2>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">

        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by student name, ID, or bus number..."
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <Filter className="w-5 h-5 text-slate-600" />
            Filter
          </button>

          <button
            onClick={() => exportCsv(logs, `qr-logs-all-${new Date().toISOString().slice(0, 10)}.csv`)}
            className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors"
          >
            <Download className="w-5 h-5" />
            Export All
          </button>

          <button
            onClick={() => exportCsv(filtered, `qr-logs-filtered-${new Date().toISOString().slice(0, 10)}.csv`)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-colors"
            disabled={filtered.length === 0}
          >
            <Download className="w-5 h-5" />
            Export Filtered
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <option value="">All Statuses</option>
                <option value="verified">Verified</option>
                <option value="failed">Failed</option>
                <option value="invalid">Invalid</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Driver</label>
              <input
                type="text"
                placeholder="Driver name..."
                value={filterDriver}
                onChange={(e) => setFilterDriver(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Bus</label>
              <input
                type="text"
                placeholder="Bus code..."
                value={filterBus}
                onChange={(e) => setFilterBus(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            <div className="md:col-span-4 flex justify-end gap-2">
              <button
                onClick={() => {
                  setFilterStatus('');
                  setFilterDate('');
                  setFilterDriver('');
                  setFilterBus('');
                }}
                className="px-4 py-2 text-slate-600 hover:text-slate-800 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full">

            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-3 px-4 text-slate-700">Log ID</th>
                <th className="text-left py-3 px-4 text-slate-700">Student</th>
                <th className="text-left py-3 px-4 text-slate-700">Bus</th>
                <th className="text-left py-3 px-4 text-slate-700">Location</th>
                <th className="text-left py-3 px-4 text-slate-700">Date</th>
                <th className="text-left py-3 px-4 text-slate-700">Time</th>
                <th className="text-left py-3 px-4 text-slate-700">Status</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-600">Loading logs...</td>
                </tr>
              ) : (
                <>
                  {filtered.map((log) => {
                    const dt = log.scanDate ? new Date(log.scanDate) : null;
                    const date = dt ? dt.toLocaleDateString() : '-';
                    const time = log.scanTime || '-';
                    const bus = log.busCode || '-';
                    const location = log.locationName || log.routeName || '-';
                    const status = log.status;
                    return (
                      <tr key={log._id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="py-3 px-4 text-slate-900">#{log._id?.slice(-6)}</td>
                        <td className="py-3 px-4">
                          <p className="text-slate-900">{log.studentName || 'Unknown'}</p>
                          <p className="text-slate-600 text-sm">{log.studentEmail || ''}</p>
                        </td>
                        <td className="py-3 px-4 text-slate-900">{bus}</td>
                        <td className="py-3 px-4 text-slate-900">{location}</td>
                        <td className="py-3 px-4 text-slate-900">{date}</td>
                        <td className="py-3 px-4 text-slate-900">{time}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            {status === "verified" && (
                              <>
                                <CheckCircle className="w-4 h-4 text-green-600" />
                                <span className="px-3 py-1 bg-green-100 text-green-800 rounded text-sm">Verified</span>
                              </>
                            )}
                            {status === "failed" && (
                              <>
                                <XCircle className="w-4 h-4 text-red-600" />
                                <span className="px-3 py-1 bg-red-100 text-red-800 rounded text-sm">Failed</span>
                              </>
                            )}
                            {status === "invalid" && (
                              <>
                                <XCircle className="w-4 h-4 text-red-600" />
                                <span className="px-3 py-1 bg-red-100 text-red-800 rounded text-sm">Invalid</span>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {!filtered.length && (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-slate-600">No logs found.</td>
                    </tr>
                  )}
                </>
              )}
            </tbody>

          </table>
        </div>

      </div>

    </div>
  );
}
