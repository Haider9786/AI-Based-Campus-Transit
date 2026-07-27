import { useEffect, useMemo, useState } from "react";
import { Calendar, DollarSign, Download, TrendingUp, RefreshCw, Clock, XCircle } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { payrollApi, driverAttendanceApi, driverApi } from "../services/api";
import { socketService } from "../services/socket";

export default function AttendancePayroll() {
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [attendanceData, setAttendanceData] = useState([]);
  const [payroll, setPayroll] = useState(null);
  const [driverAttendance, setDriverAttendance] = useState([]);
  const [totalDriversCount, setTotalDriversCount] = useState(0);
  const [selectedSlip, setSelectedSlip] = useState(null);
  const [slipLoading, setSlipLoading] = useState(false);
  const [slipError, setSlipError] = useState('');

  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const load = async () => {
    try {
      setError('');
      setLoading(true);
      const [weekly, summary, driverAtt, drivers] = await Promise.all([
        payrollApi.weeklyAttendance(),
        payrollApi.summary({ month, year }),
        driverAttendanceApi.getAll(),
        driverApi.list(),
      ]);

      setAttendanceData(Array.isArray(weekly) ? weekly : []);
      setPayroll(summary);
      setDriverAttendance(Array.isArray(driverAtt) ? driverAtt : []);
      setTotalDriversCount(Array.isArray(drivers) ? drivers.length : 0);
    } catch (e) {
      setError(e?.message || 'Failed to load payroll data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();

    const setupSocketListeners = () => {
      // Socket event listeners for real-time updates
      socketService.onDriverCreated((data) => {
        console.log('[AttendancePayroll] Driver created:', data);
        load();
      });

      socketService.onDriverUpdated((data) => {
        console.log('[AttendancePayroll] Driver updated:', data);
        load();
      });

      socketService.onDriverDeleted((data) => {
        console.log('[AttendancePayroll] Driver deleted:', data);
        load();
      });

      socketService.onDashboardUpdate((data) => {
        console.log('[AttendancePayroll] Dashboard update:', data);
        if (data.type === 'driver' || data.type === 'assignment') {
          load();
        }
      });
    };

    // Check if socket is already connected
    if (socketService.connected) {
      console.log('[AttendancePayroll] Socket already connected, setting up listeners');
      setupSocketListeners();
    } else {
      console.log('[AttendancePayroll] Socket not connected yet, waiting...');
      // Wait for socket to connect
      const checkInterval = setInterval(() => {
        if (socketService.connected) {
          console.log('[AttendancePayroll] Socket connected, setting up listeners');
          clearInterval(checkInterval);
          setupSocketListeners();
        }
      }, 500);

      return () => {
        clearInterval(checkInterval);
      };
    }

    return () => {
      socketService.off('driver:created');
      socketService.off('driver:updated');
      socketService.off('driver:deleted');
      socketService.off('dashboard:update');
    };
  }, []);

  const driverPayroll = useMemo(() => {
    const payouts = payroll?.payouts || [];
    const mapped = payouts.map((p, index) => {
      const d = p.driverId;
      const base = Number(d?.baseSalary) || 40000;
      return {
        driverId: d?._id || '',
        id: d?.code || (d?._id ? String(d._id).slice(-6) : `driver-${index}`),
        driver: d?.name || 'Unknown',
        daysPresent: p.daysPresent ?? 0,
        basicSalary: `PKR ${base.toLocaleString()}`,
        ta: `PKR ${Number(p.ta || 0).toLocaleString()}`,
        da: `PKR ${Number(p.da || 0).toLocaleString()}`,
        totalSalary: `PKR ${Number(p.gross || 0).toLocaleString()}`,
        status: p.status || 'pending',
        payslipUrl: p.payslipUrl,
      };
    });
    return mapped;
  }, [payroll]);

  const totalDrivers = totalDriversCount || 0;
  const presentToday = attendanceData.length ? (attendanceData[attendanceData.length - 1]?.present || 0) : 0;
  const attendanceRate = totalDrivers ? Math.round((presentToday / totalDrivers) * 100) : 0;
  const monthlyPayroll = `PKR ${driverPayroll.reduce((s, p) => {
    const numeric = Number(String(p.totalSalary).replace(/[^0-9.-]+/g, '')) || 0;
    return s + numeric;
  }, 0).toLocaleString()}`;

  const exportCsv = () => {
    const header = ['driver', 'code', 'daysPresent', 'basicSalary', 'ta', 'da', 'totalSalary', 'status'];
    const csv = [
      header.join(','),
      ...driverPayroll.map((r) => [
        JSON.stringify(r.driver),
        JSON.stringify(r.id),
        JSON.stringify(r.daysPresent),
        JSON.stringify(r.basicSalary),
        JSON.stringify(r.ta),
        JSON.stringify(r.da),
        JSON.stringify(r.totalSalary),
        JSON.stringify(r.status),
      ].join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payroll-${year}-${String(month).padStart(2, '0')}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const processPayroll = async () => {
    try {
      setProcessing(true);
      setError('');
      await payrollApi.process({ month, year });
      await load();
    } catch (e) {
      setError(e?.message || 'Failed to process payroll');
    } finally {
      setProcessing(false);
    }
  };

  const viewSlip = async (item) => {
    setSelectedSlip({ ...item, month, year, payroll: null });
    setSlipError('');
    try {
      setSlipLoading(true);
      const slip = item.driverId
        ? await payrollApi.slip({ month, year, driverId: item.driverId })
        : null;

      if (slip) {
        setSelectedSlip((current) => ({
          ...(current || item),
          ...slip,
        }));
      }
    } catch (e) {
      setSlipError(e?.message || 'Failed to load salary slip');
    } finally {
      setSlipLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {selectedSlip && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6"
          onClick={() => setSelectedSlip(null)}
        >
          <div
            className="relative w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedSlip(null)}
              className="absolute right-3 top-3 rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
              aria-label="Close salary slip preview"
            >
              <XCircle className="h-6 w-6" />
            </button>

            <div className="mb-4">
              <h2 className="text-slate-900">Salary Slip Preview</h2>
              <p className="text-slate-600 text-sm mt-1">
                {selectedSlip.monthLabel || new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}
              </p>
              {slipLoading && <p className="text-slate-500 text-sm mt-2">Loading real payroll data...</p>}
              {slipError && <p className="text-red-600 text-sm mt-2">{slipError}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <p className="text-slate-500 text-sm">Driver</p>
                <p className="text-slate-900">{selectedSlip.driver?.name || selectedSlip.driver}</p>
                <p className="text-slate-600 text-sm">{selectedSlip.driver?.code || selectedSlip.id}</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">Status</p>
                <p className="text-slate-900">{selectedSlip.payroll?.status || selectedSlip.status || 'pending'}</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">Days Present</p>
                <p className="text-slate-900">{selectedSlip.payroll?.daysPresent ?? selectedSlip.daysPresent}/26</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">Basic Salary</p>
                <p className="text-slate-900">PKR {Number(selectedSlip.payroll?.basicSalary ?? selectedSlip.driver?.baseSalary ?? 0).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">TA</p>
                <p className="text-slate-900">PKR {Number(selectedSlip.payroll?.ta ?? 0).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-slate-500 text-sm">DA</p>
                <p className="text-slate-900">PKR {Number(selectedSlip.payroll?.da ?? 0).toLocaleString()}</p>
              </div>
              <div className="md:col-span-2">
                <p className="text-slate-500 text-sm">Total Salary</p>
                <p className="text-2xl text-slate-900">PKR {Number(selectedSlip.payroll?.gross ?? 0).toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Attendance & Payroll Automation</h1>
          <p className="text-slate-600 mt-1">
            Automated driver attendance tracking and salary calculation
          </p>
        </div>

        <div className="flex gap-3">
          <button onClick={exportCsv} className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition">
            <Download className="w-5 h-5 text-slate-600" />
            Export Report
          </button>

          <button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition disabled:opacity-50"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            onClick={processPayroll}
            disabled={processing || payroll?.mode === 'existing' || payroll?.mode === 'processed'}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700 transition disabled:opacity-50"
          >
            <DollarSign className="w-5 h-5" />
            {processing ? 'Processing...' : 'Process Payroll'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Present Today */}
        <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Present Today</p>
              <h2 className="text-slate-900 mt-2">
                {presentToday}/{totalDrivers}
              </h2>
            </div>
            <div className="w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center">
              <Calendar className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        {/* Attendance Rate */}
        <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Attendance Rate</p>
              <h2 className="text-slate-900 mt-2">{attendanceRate}%</h2>
            </div>
            <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        {/* Monthly Payroll */}
        <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Monthly Payroll</p>
              <h2 className="text-slate-900 mt-2">{monthlyPayroll}</h2>
            </div>
            <div className="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        {/* Avg Salary */}
        <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Avg Salary</p>
              <h2 className="text-slate-900 mt-2">{`PKR ${driverPayroll.length ? Math.round(driverPayroll.reduce((s, p) => {
                const numeric = Number(String(p.totalSalary).replace(/[^0-9.-]+/g, '')) || 0;
                return s + numeric;
              }, 0) / driverPayroll.length).toLocaleString() : '0'}`}</h2>
            </div>
            <div className="w-12 h-12 bg-cyan-600 rounded-lg flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts + Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance Chart */}
        <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm">
          <h3 className="text-slate-900 mb-4">Weekly Attendance Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={attendanceData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="present" fill="#10b981" name="Present" />
              <Bar dataKey="absent" fill="#ef4444" name="Absent" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* TA/DA Calculator */}
        <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm space-y-4">
          <h3 className="text-slate-900 mb-4">Automated TA/DA Calculator</h3>

          <div className="p-4 bg-blue-50 rounded-lg">
            <h4 className="text-blue-900 mb-1">Basic Salary</h4>
            <p className="text-blue-700 text-sm mb-3">Monthly fixed salary (40,000 PKR)</p>
            <div className="flex justify-between">
              <span className="text-blue-600 text-sm">Avg per driver</span>
              <span className="text-blue-900">PKR 40,000/month</span>
            </div>
          </div>

          <div className="p-4 bg-green-50 rounded-lg">
            <h4 className="text-green-900 mb-1">Travel Allowance (TA)</h4>
            <p className="text-green-700 text-sm mb-3">Fuel + travel support (5% of base)</p>
            <div className="flex justify-between">
              <span className="text-green-600 text-sm">Avg per driver</span>
              <span className="text-green-900">PKR 2,000/month</span>
            </div>
          </div>

          <div className="p-4 bg-purple-50 rounded-lg">
            <h4 className="text-purple-900 mb-1">Total Salary</h4>
            <p className="text-purple-700 text-sm mb-3">Basic + TA</p>
            <div className="flex justify-between">
              <span className="text-purple-600 text-sm">Avg per driver</span>
              <span className="text-purple-900">PKR 42,000/month</span>
            </div>
          </div>
        </div>
      </div>

      {/* Payroll Table */}
      <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-slate-900">
            Driver Payroll Summary ({new Date().toLocaleString('default', { month: 'long', year: 'numeric' })})
          </h3>
          <button
            onClick={exportCsv}
            className="px-4 py-2 border border-green-600 text-green-700 rounded-lg hover:bg-green-50 text-sm"
          >
            Generate Salary Slips
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="py-3 px-4 text-left text-slate-700">Driver</th>
                <th className="py-3 px-4 text-left text-slate-700">
                  Days Present
                </th>
                <th className="py-3 px-4 text-left text-slate-700">
                  Basic Salary
                </th>
                <th className="py-3 px-4 text-left text-slate-700">TA</th>
                <th className="py-3 px-4 text-left text-slate-700">DA</th>
                <th className="py-3 px-4 text-left text-slate-700">
                  Total Salary
                </th>
                <th className="py-3 px-4 text-left text-slate-700">Status</th>
                <th className="py-3 px-4 text-left text-slate-700">Action</th>
              </tr>
            </thead>

            <tbody>
              {driverPayroll.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-slate-100 hover:bg-slate-50"
                >
                  <td className="py-3 px-4">
                    <p className="text-slate-900">{item.driver}</p>
                    <p className="text-slate-600 text-sm">{item.id}</p>
                  </td>

                  <td className="py-3 px-4 text-slate-900">
                    {item.daysPresent}/26
                  </td>

                  <td className="py-3 px-4 text-slate-900">
                    {item.basicSalary}
                  </td>

                  <td className="py-3 px-4 text-slate-900">{item.ta}</td>

                  <td className="py-3 px-4 text-slate-900">{item.da}</td>

                  <td className="py-3 px-4 text-slate-900">
                    {item.totalSalary}
                  </td>

                  <td className="py-3 px-4">
                    <span
                      className={`px-3 py-1 rounded text-sm ${
                        item.status === "processed"
                          ? "bg-green-100 text-green-800"
                          : "bg-yellow-100 text-yellow-800"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td className="py-3 px-4">
                    <button
                      className="text-blue-600 hover:text-blue-700 text-sm"
                      type="button"
                      onClick={() => viewSlip(item)}
                      disabled={slipLoading}
                    >
                      View Slip
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Driver Attendance Events Table */}
      <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-slate-900">Driver Attendance & Trip Events</h3>
          <button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition disabled:opacity-50 text-sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="py-3 px-4 text-left text-slate-700">Driver</th>
                <th className="py-3 px-4 text-left text-slate-700">Date</th>
                <th className="py-3 px-4 text-left text-slate-700">Attendance</th>
                <th className="py-3 px-4 text-left text-slate-700">Check-in Time</th>
                <th className="py-3 px-4 text-left text-slate-700">Trip Start</th>
                <th className="py-3 px-4 text-left text-slate-700">Trip End</th>
                <th className="py-3 px-4 text-left text-slate-700">Status</th>
              </tr>
            </thead>

            <tbody>
              {driverAttendance.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No attendance records found
                  </td>
                </tr>
              ) : (
                driverAttendance.map((record) => (
                  <tr
                    key={record._id}
                    className="border-b border-slate-100 hover:bg-slate-50"
                  >
                    <td className="py-3 px-4">
                      <p className="text-slate-900">{record.driverId?.name || 'Unknown'}</p>
                      <p className="text-slate-600 text-sm">{record.driverId?.code || record.driverId?._id?.slice(-6)}</p>
                    </td>

                    <td className="py-3 px-4 text-slate-900">
                      {new Date(record.attendanceDate).toLocaleDateString()}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`px-3 py-1 rounded text-sm ${
                          record.status === 'present'
                            ? 'bg-green-100 text-green-800'
                            : record.status === 'absent'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-900">
                      {record.checkInAt ? new Date(record.checkInAt).toLocaleTimeString() : '-'}
                    </td>

                    <td className="py-3 px-4 text-slate-900">
                      {record.tripStartAt ? (
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4 text-green-600" />
                          {new Date(record.tripStartAt).toLocaleTimeString()}
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-slate-900">
                      {record.tripEndAt ? (
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4 text-red-600" />
                          {new Date(record.tripEndAt).toLocaleTimeString()}
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      {record.tripStartAt && !record.tripEndAt ? (
                        <span className="px-3 py-1 rounded text-sm bg-blue-100 text-blue-800">
                          On Trip
                        </span>
                      ) : record.tripStartAt && record.tripEndAt ? (
                        <span className="px-3 py-1 rounded text-sm bg-green-100 text-green-800">
                          Completed
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded text-sm bg-slate-100 text-slate-800">
                          No Trip
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
