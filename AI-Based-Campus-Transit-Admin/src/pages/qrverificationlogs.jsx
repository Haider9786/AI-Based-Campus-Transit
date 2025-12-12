import { Search, Filter, Download, CheckCircle, XCircle, Clock } from "lucide-react";

const mockLogs = [
  { id: "008", student: "Ali haider ", studentId: "ST2840", bus: "Bus #12", date: "2025-11-24", time: "08:02 AM", status: "success", location: "North Plaza" },
  { id: "001", student: "Haider Khan", studentId: "ST2847", bus: "Bus #12", date: "2025-11-24", time: "07:45 AM", status: "success", location: "North Plaza" },
  { id: "002", student: "Saqib Gill", studentId: "ST2846", bus: "Bus #5", date: "2025-11-24", time: "07:48 AM", status: "success", location: "Market Street" },
  { id: "003", student: "Ahmed Ali", studentId: "ST2845", bus: "Bus #18", date: "2025-11-24", time: "07:50 AM", status: "expired", location: "Tech Park" },
  { id: "004", student: "Ali Akbar ", studentId: "ST2844", bus: "Bus #12", date: "2025-11-24", time: "07:52 AM", status: "success", location: "North Plaza" },
  { id: "005", student: "Abbas Khan", studentId: "ST2843", bus: "Bus #23", date: "2025-11-24", time: "07:55 AM", status: "invalid", location: "West Terminal" },
  { id: "006", student: "Salman murtaza", studentId: "ST2842", bus: "Bus #5", date: "2025-11-24", time: "07:58 AM", status: "success", location: "Market Street" },
  { id: "007", student: "Adil Raja", studentId: "ST2841", bus: "Bus #18", date: "2025-11-24", time: "08:00 AM", status: "success", location: "Tech Park" },
];

export default function QRVerificationLogs() {
  const successCount = mockLogs.filter(log => log.status === "success").length;
  const failedCount = mockLogs.filter(log => log.status !== "success").length;

  return (
    <div className="space-y-6">

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">QR Code Verification Logs</h1>
          <p className="text-slate-600 mt-1">Track student boarding verification history</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">
          <Download className="w-5 h-5 text-slate-600" />
          Export Logs
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Total Scans Today</p>
              <h2 className="text-slate-900 mt-2">{mockLogs.length}</h2>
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
                {Math.round((successCount / mockLogs.length) * 100)}%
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
            />
          </div>

          <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">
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
              {mockLogs.map(log => (
                <tr key={log.id} className="border-b border-slate-100 hover:bg-slate-50">

                  <td className="py-3 px-4 text-slate-900">#{log.id}</td>

                  <td className="py-3 px-4">
                    <p className="text-slate-900">{log.student}</p>
                    <p className="text-slate-600 text-sm">{log.studentId}</p>
                  </td>

                  <td className="py-3 px-4 text-slate-900">{log.bus}</td>
                  <td className="py-3 px-4 text-slate-900">{log.location}</td>
                  <td className="py-3 px-4 text-slate-900">{log.date}</td>
                  <td className="py-3 px-4 text-slate-900">{log.time}</td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      {log.status === "success" && (
                        <>
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <span className="px-3 py-1 bg-green-100 text-green-800 rounded text-sm">Success</span>
                        </>
                      )}

                      {log.status === "expired" && (
                        <>
                          <Clock className="w-4 h-4 text-yellow-600" />
                          <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded text-sm">Expired</span>
                        </>
                      )}

                      {log.status === "invalid" && (
                        <>
                          <XCircle className="w-4 h-4 text-red-600" />
                          <span className="px-3 py-1 bg-red-100 text-red-800 rounded text-sm">Invalid</span>
                        </>
                      )}
                    </div>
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
