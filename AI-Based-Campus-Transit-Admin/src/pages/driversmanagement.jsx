import { Search, Plus, Phone, Eye } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const mockDrivers = [
  {
    id: 'DRV001',
    name: 'Ali Haider',
    phone: '+1 234-567-9001',
    license: 'DL-2025-001',
    bus: 'Bus #12',
    route: 'Route A',
    attendance: 95,
    status: 'active',
    shift: 'Morning'
  },
  {
    id: 'DRV002',
    name: 'Rashed Khan',
    phone: '+1 234-567-9002',
    license: 'DL-2025-002',
    bus: 'Bus #5',
    route: 'Route B',
    attendance: 88,
    status: 'active',
    shift: 'Morning'
  },
  {
    id: 'DRV003',
    name: 'Sajjad Gul',
    phone: '+1 234-567-9003',
    license: 'DL-2025-003',
    bus: 'Bus #18',
    route: 'Route C',
    attendance: 92,
    status: 'active',
    shift: 'Evening'
  },
  {
    id: 'DRV004',
    name: 'Shaukat khan',
    phone: '+1 234-567-9004',
    license: 'DL-2025-004',
    bus: 'Unassigned',
    route: '-',
    attendance: 78,
    status: 'inactive',
    shift: 'Morning'
  },
];

const attendanceData = [
  { month: 'Jul', attendance: 92 },
  { month: 'Aug', attendance: 88 },
  { month: 'Sep', attendance: 95 },
  { month: 'Oct', attendance: 90 },
  { month: 'Nov', attendance: 94 },
];

export function DriversManagement() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Drivers Management</h1>
          <p className="text-slate-600 mt-1">Manage bus drivers and their assignments</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700 transition-all">
          <Plus className="w-5 h-5" />
          Add New Driver
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard label="Total Drivers" value="48" />
        <StatCard label="Active Drivers" value="42" />
        <StatCard label="Avg Attendance" value="92%" />
        <StatCard label="On Duty Now" value="38" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Drivers List */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Search drivers..."
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
          </div>

          <div className="space-y-3">
            {mockDrivers.map((driver) => (
              <DriverCard key={driver.id} driver={driver} />
            ))}
          </div>
        </div>

        {/* Attendance Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-slate-900 mb-4">Average Attendance Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={attendanceData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Bar dataKey="attendance" fill="#06b6d4" />
            </BarChart>
          </ResponsiveContainer>

          <div className="mt-6 space-y-3">
            <AttendanceLevel label="Excellent (>90%)" count="32 drivers" bgColor="bg-green-50" textColor="text-green-900" />
            <AttendanceLevel label="Good (80-90%)" count="12 drivers" bgColor="bg-yellow-50" textColor="text-yellow-900" />
            <AttendanceLevel label="Below Avg (<80%)" count="4 drivers" bgColor="bg-red-50" textColor="text-red-900" />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <p className="text-slate-600 text-sm">{label}</p>
      <h2 className="text-slate-900 mt-2">{value}</h2>
    </div>
  );
}

function DriverCard({ driver }) {
  return (
    <div className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-full flex items-center justify-center text-white">
          {driver.name.charAt(0)}
        </div>
        <div>
          <p className="text-slate-900">{driver.name}</p>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-slate-600 text-sm">{driver.id}</span>
            <span className="text-slate-500 text-sm">•</span>
            <span className="text-slate-600 text-sm">{driver.license}</span>
          </div>
        </div>
      </div>
      <div className="text-right">
        <p className="text-slate-900">{driver.bus}</p>
        <p className="text-slate-600 text-sm mt-1">{driver.route}</p>
      </div>
      <div className="flex flex-col items-end gap-2">
        <span className={`px-3 py-1 rounded text-xs ${
          driver.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-800'
        }`}>
          {driver.status}
        </span>
        <div className="flex items-center gap-2">
          <button className="p-2 hover:bg-blue-50 rounded-lg transition-colors">
            <Phone className="w-4 h-4 text-blue-600" />
          </button>
          <button className="p-2 hover:bg-green-50 rounded-lg transition-colors">
            <Eye className="w-4 h-4 text-green-600" />
          </button>
        </div>
      </div>
    </div>
  );
}

function AttendanceLevel({ label, count, bgColor, textColor }) {
  return (
    <div className={`p-3 ${bgColor} rounded-lg`}>
      <div className="flex items-center justify-between">
        <span className={`${textColor} text-sm`}>{label}</span>
        <span className={textColor}>{count}</span>
      </div>
    </div>
  );
}

export default DriversManagement;
