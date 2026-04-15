import { useEffect, useMemo, useState } from "react";
import { Search, Filter, Download, CheckCircle, XCircle, Clock } from "lucide-react";
import { boardingApi } from "../services/api";

export default function QRVerificationLogs() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [logs, setLogs] = useState([]);

  const load = async () => {
    try {
      setError('');
      setLoading(true);
      const data = await boardingApi.list({ limit: 200 });
      setLogs(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e?.message || 'Failed to load QR logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (!search) return logs;
    const q = search.toLowerCase();
    return logs.filter((l) => {
      return (
        l.studentId?.name?.toLowerCase().includes(q) ||
        l.studentId?.code?.toLowerCase().includes(q) ||
        l.busId?.code?.toLowerCase().includes(q) ||
        l.result?.toLowerCase().includes(q)
      );
    });
  }, [logs, search]);

  const todayKey = new Date().toISOString().slice(0, 10);
  const logsToday = logs.filter((l) => (l.scannedAt ? String(l.scannedAt).slice(0, 10) : '') === todayKey);

  const successCount = logsToday.filter((log) => log.result === "success").length;
  const failedCount = logsToday.filter((log) => log.result !== "success").length;
  const successRate = logsToday.length ? Math.round((successCount / logsToday.length) * 100) : 0;

  const exportCsv = () => {
    const rows = filtered.map((l) => {
      const dt = l.scannedAt ? new Date(l.scannedAt) : null;
      return {
        id: l._id,
        student: l.studentId?.name || '',
        studentCode: l.studentId?.code || '',
        bus: l.busId?.code || '',
        scannedAt: dt ? dt.toISOString() : '',
        result: l.result || '',
      };
    });

    const header = ['id', 'student', 'studentCode', 'bus', 'scannedAt', 'result'];
    const csv = [header.join(','), ...rows.map((r) => header.map((k) => JSON.stringify(r[k] ?? '')).join(','))].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qr-logs-${new Date().toISOString().slice(0, 10)}.csv`;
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

          <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors" disabled>
            <Filter className="w-5 h-5 text-slate-600" />
            Filter
          </button>
        </div>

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
                    const dt = log.scannedAt ? new Date(log.scannedAt) : null;
                    const date = dt ? dt.toLocaleDateString() : '-';
                    const time = dt ? dt.toLocaleTimeString() : '-';
                    const bus = log.busId?.code || '-';
                    const location = log.routeStopId?.stopName || '-';
                    const status = log.result;
                    return (
                      <tr key={log._id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="py-3 px-4 text-slate-900">#{log._id?.slice(-6)}</td>
                        <td className="py-3 px-4">
                          <p className="text-slate-900">{log.studentId?.name || 'Unknown'}</p>
                          <p className="text-slate-600 text-sm">{log.studentId?.code || ''}</p>
                        </td>
                        <td className="py-3 px-4 text-slate-900">{bus}</td>
                        <td className="py-3 px-4 text-slate-900">{location}</td>
                        <td className="py-3 px-4 text-slate-900">{date}</td>
                        <td className="py-3 px-4 text-slate-900">{time}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            {status === "success" && (
                              <>
                                <CheckCircle className="w-4 h-4 text-green-600" />
                                <span className="px-3 py-1 bg-green-100 text-green-800 rounded text-sm">Success</span>
                              </>
                            )}
                            {status === "expired" && (
                              <>
                                <Clock className="w-4 h-4 text-yellow-600" />
                                <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded text-sm">Expired</span>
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
