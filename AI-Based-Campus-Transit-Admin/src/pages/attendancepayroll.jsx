import { Calendar, DollarSign, Download, TrendingUp } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const attendanceData = [
  { day: "Mon", present: 42, absent: 6 },
  { day: "Tue", present: 45, absent: 3 },
  { day: "Wed", present: 43, absent: 5 },
  { day: "Thu", present: 46, absent: 2 },
  { day: "Fri", present: 44, absent: 4 },
  { day: "Sat", present: 38, absent: 10 },
];

const driverPayroll = [
  {
    driver: "John Smith",
    id: "DRV001",
    daysPresent: 26,
    basicSalary: "$2,800",
    ta: "$180",
    da: "$240",
    totalSalary: "$3,220",
    status: "processed",
  },
  {
    driver: "Maria Garcia",
    id: "DRV002",
    daysPresent: 24,
    basicSalary: "$2,800",
    ta: "$165",
    da: "$220",
    totalSalary: "$3,185",
    status: "processed",
  },
  {
    driver: "David Lee",
    id: "DRV003",
    daysPresent: 25,
    basicSalary: "$2,800",
    ta: "$172",
    da: "$230",
    totalSalary: "$3,202",
    status: "pending",
  },
  {
    driver: "Robert Brown",
    id: "DRV004",
    daysPresent: 22,
    basicSalary: "$2,800",
    ta: "$150",
    da: "$200",
    totalSalary: "$3,150",
    status: "pending",
  },
];

export default function AttendancePayroll() {
  const totalDrivers = 48;
  const presentToday = 42;
  const attendanceRate = Math.round((presentToday / totalDrivers) * 100);
  const monthlyPayroll = "$154,800";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Attendance & Payroll Automation</h1>
          <p className="text-slate-600 mt-1">
            Automated driver attendance tracking and salary calculation
          </p>
        </div>

        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition">
            <Download className="w-5 h-5 text-slate-600" />
            Export Report
          </button>

          <button className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700 transition">
            <DollarSign className="w-5 h-5" />
            Process Payroll
          </button>
        </div>
      </div>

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
              <h2 className="text-slate-900 mt-2">$3,225</h2>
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

          {/* TA */}
          <div className="p-4 bg-blue-50 rounded-lg">
            <p className="text-blue-900 mb-2">Travel Allowance (TA)</p>
            <p className="text-blue-700 text-sm mb-3">
              Based on route distance & fuel costs
            </p>
            <div className="flex justify-between">
              <span className="text-blue-600 text-sm">Avg per driver</span>
              <span className="text-blue-900">$170/month</span>
            </div>
          </div>

          {/* DA */}
          <div className="p-4 bg-green-50 rounded-lg">
            <p className="text-green-900 mb-2">Dearness Allowance (DA)</p>
            <p className="text-green-700 text-sm mb-3">
              Based on attendance & performance
            </p>
            <div className="flex justify-between">
              <span className="text-green-600 text-sm">Avg per driver</span>
              <span className="text-green-900">$225/month</span>
            </div>
          </div>

          {/* Total */}
          <div className="p-4 bg-purple-50 rounded-lg">
            <p className="text-purple-900 mb-2">Total Additional Benefits</p>
            <p className="text-purple-700 text-sm mb-3">TA + DA + Other</p>
            <div className="flex justify-between">
              <span className="text-purple-600 text-sm">Avg per driver</span>
              <span className="text-purple-900">$425/month</span>
            </div>
          </div>
        </div>
      </div>

      {/* Payroll Table */}
      <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-slate-900">
            Driver Payroll Summary (November 2025)
          </h3>
          <button className="px-4 py-2 border border-green-600 text-green-700 rounded-lg hover:bg-green-50 text-sm">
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
                    <button className="text-blue-600 hover:text-blue-700 text-sm">
                      View Slip
                    </button>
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
