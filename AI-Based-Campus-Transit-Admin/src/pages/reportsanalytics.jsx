import {
  Download,
  TrendingUp,
  BarChart3,
  PieChart as PieChartIcon,
} from "lucide-react";

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const ridershipData = [
  { month: "Jun", riders: 2650 },
  { month: "Jul", riders: 2720 },
  { month: "Aug", riders: 2680 },
  { month: "Sep", riders: 2750 },
  { month: "Oct", riders: 2820 },
  { month: "Nov", riders: 2847 },
];

const busEfficiencyData = [
  { bus: "Bus #12", efficiency: 95 },
  { bus: "Bus #5", efficiency: 88 },
  { bus: "Bus #18", efficiency: 92 },
  { bus: "Bus #23", efficiency: 85 },
  { bus: "Bus #7", efficiency: 78 },
];

const complaintCategoriesData = [
  { name: "Late Arrival", value: 35, color: "#ef4444" },
  { name: "Driver Behavior", value: 20, color: "#f97316" },
  { name: "Bus Condition", value: 25, color: "#eab308" },
  { name: "Route Issues", value: 15, color: "#3b82f6" },
  { name: "Other", value: 5, color: "#8b5cf6" },
];

const revenueData = [
  { name: "Verified Payments", value: 2720, color: "#10b981" },
  { name: "Pending", value: 127, color: "#eab308" },
];

const routeUsageData = [
  { route: "Route A", usage: 156 },
  { route: "Route B", usage: 182 },
  { route: "Route C", usage: 134 },
  { route: "Route D", usage: 98 },
];

export default function ReportsAnalytics() {
  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Reports & Analytics</h1>
          <p className="text-slate-600 mt-1">Comprehensive system analytics and insights</p>
        </div>

        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">
            <Download className="w-5 h-5 text-slate-600" />
            Export PDF
          </button>
          <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">
            <Download className="w-5 h-5 text-slate-600" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">

        {/* Revenue */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Total Revenue</p>
              <h2 className="text-slate-900 mt-2">PKR 1.28M</h2>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600">+12.5%</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        {/* Ridership */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Total Ridership</p>
              <h2 className="text-slate-900 mt-2">2,847</h2>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600">+8.2%</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        {/* Efficiency */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Fleet Efficiency</p>
              <h2 className="text-slate-900 mt-2">87.6%</h2>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600">+3.1%</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        {/* Satisfaction */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Satisfaction Rate</p>
              <h2 className="text-slate-900 mt-2">94.2%</h2>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600">+5.4%</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
              <PieChartIcon className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

      </div>

      {/* Ridership Trends */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">

        <div className="flex items-center justify-between mb-4">
          <h3 className="text-slate-900">Ridership Trends (Last 6 Months)</h3>
          <button className="text-cyan-600 hover:text-cyan-700 text-sm">View Details</button>
        </div>

        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={ridershipData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="month" stroke="#64748b" />
            <YAxis stroke="#64748b" />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="riders" stroke="#06b6d4" strokeWidth={3} name="Total Riders" />
          </LineChart>
        </ResponsiveContainer>

      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Bus Efficiency */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-slate-900 mb-4">Bus Efficiency Comparison</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={busEfficiencyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="bus" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Bar dataKey="efficiency" fill="#06b6d4" name="Efficiency %" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Complaint Categories */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-slate-900 mb-4">Complaint Categories Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={complaintCategoriesData}
                cx="50%"
                cy="50%"
                outerRadius={100}
                dataKey="value"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
              >
                {complaintCategoriesData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Revenue Summary */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-slate-900 mb-4">Revenue Summary (Fall 2025)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={revenueData}
                cx="50%"
                cy="50%"
                outerRadius={100}
                dataKey="value"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
              >
                {revenueData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Route Usage */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-slate-900 mb-4">Route Usage Statistics</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={routeUsageData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="route" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Bar dataKey="usage" fill="#8b5cf6" name="Students" />
            </BarChart>
          </ResponsiveContainer>
        </div>

      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        <div className="bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-200 rounded-xl p-6">
          <h4 className="text-blue-900 mb-4">Operational Highlights</h4>
          <ul className="space-y-2 text-blue-800 text-sm">
            <li>• 42 buses operating daily</li>
            <li>• 12 routes covering all campus areas</li>
            <li>• 95% on-time performance</li>
            <li>• 87% average bus utilization</li>
          </ul>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-6">
          <h4 className="text-green-900 mb-4">Financial Summary</h4>
          <ul className="space-y-2 text-green-800 text-sm">
            <li>• Total revenue: PKR 1.28M</li>
            <li>• Monthly expenses: PKR 187K</li>
            <li>• Operating profit: 23.4%</li>
            <li>• 95.5% payment collection rate</li>
          </ul>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-xl p-6">
          <h4 className="text-purple-900 mb-4">Safety & Satisfaction</h4>
          <ul className="space-y-2 text-purple-800 text-sm">
            <li>• 94.2% student satisfaction</li>
            <li>• 3 SOS alerts responded to</li>
            <li>• 8 complaints resolved today</li>
            <li>• Zero safety incidents this month</li>
          </ul>
        </div>

      </div>

    </div>
  );
}
