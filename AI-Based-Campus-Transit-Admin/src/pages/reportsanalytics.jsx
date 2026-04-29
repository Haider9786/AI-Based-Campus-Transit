import { useState, useEffect } from 'react';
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

import { analyticsApi } from "../services/api";
import { socketService } from "../services/socket";

export default function ReportsAnalytics() {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [ridershipData, setRidershipData] = useState([]);
  const [busEfficiencyData, setBusEfficiencyData] = useState([]);
  const [complaintCategoriesData, setComplaintCategoriesData] = useState([]);
  const [revenueData, setRevenueData] = useState([]);
  const [routeUsageData, setRouteUsageData] = useState([]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const [overviewData, ridership, busEff, complaints, revenue, routes] = await Promise.all([
        analyticsApi.overview(),
        analyticsApi.ridershipTrends(),
        analyticsApi.busEfficiency(),
        analyticsApi.complaintCategories(),
        analyticsApi.revenueSummary(),
        analyticsApi.routeUsage(),
      ]);

      setOverview(overviewData);
      setRidershipData(ridership);
      setBusEfficiencyData(busEff);
      setComplaintCategoriesData(complaints);
      setRevenueData(revenue);
      setRouteUsageData(routes);
    } catch (error) {
      console.error('[Reports] Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();

    // Listen for real-time updates
    socketService.on('qr-log-created', () => {
      loadAnalytics();
    });
    socketService.on('payment-verified', () => {
      loadAnalytics();
    });
    socketService.on('complaint-created', () => {
      loadAnalytics();
    });

    return () => {
      socketService.off('qr-log-created');
      socketService.off('payment-verified');
      socketService.off('complaint-created');
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
          <div className="text-slate-600 font-medium">Loading analytics...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Reports & Analytics</h1>
            <p className="text-slate-600 mt-1">Comprehensive system analytics and insights</p>
          </div>

          <div className="flex gap-3">
            <button className="flex items-center gap-2 px-5 py-2.5 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-all font-medium">
              <Download className="w-5 h-5" />
              Export PDF
            </button>
            <button className="flex items-center gap-2 px-5 py-2.5 bg-cyan-600 text-white rounded-xl hover:bg-cyan-700 transition-all font-medium shadow-lg shadow-cyan-500/30">
              <Download className="w-5 h-5" />
              Export CSV
            </button>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

        {/* Revenue */}
        <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-200 p-6 hover:shadow-xl transition-all">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-slate-500 text-sm font-medium uppercase tracking-wide">Total Revenue</p>
              <h2 className="text-3xl font-bold text-slate-900 mt-2">PKR {(overview?.revenue?.total / 1000000).toFixed(2)}M</h2>
              <div className="flex items-center gap-2 mt-3">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-green-600" />
                </div>
                <span className="text-sm font-medium text-green-600">{overview?.revenue?.pending || 0} pending</span>
              </div>
            </div>
            <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-green-600 rounded-2xl flex items-center justify-center shadow-lg shadow-green-500/30">
              <BarChart3 className="w-7 h-7 text-white" />
            </div>
          </div>
        </div>

        {/* Ridership */}
        <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-200 p-6 hover:shadow-xl transition-all">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-slate-500 text-sm font-medium uppercase tracking-wide">Total Ridership</p>
              <h2 className="text-3xl font-bold text-slate-900 mt-2">{overview?.ridership?.total || 0}</h2>
              <div className="flex items-center gap-2 mt-3">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-blue-600" />
                </div>
                <span className="text-sm font-medium text-blue-600">{overview?.ridership?.students || 0} students</span>
              </div>
            </div>
            <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30">
              <BarChart3 className="w-7 h-7 text-white" />
            </div>
          </div>
        </div>

        {/* Efficiency */}
        <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-200 p-6 hover:shadow-xl transition-all">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-slate-500 text-sm font-medium uppercase tracking-wide">Fleet Efficiency</p>
              <h2 className="text-3xl font-bold text-slate-900 mt-2">{overview?.fleet?.efficiency || 0}%</h2>
              <div className="flex items-center gap-2 mt-3">
                <div className="w-8 h-8 bg-cyan-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-cyan-600" />
                </div>
                <span className="text-sm font-medium text-cyan-600">{overview?.fleet?.active || 0} active</span>
              </div>
            </div>
            <div className="w-14 h-14 bg-gradient-to-br from-cyan-500 to-teal-600 rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-500/30">
              <BarChart3 className="w-7 h-7 text-white" />
            </div>
          </div>
        </div>

        {/* Satisfaction */}
        <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-200 p-6 hover:shadow-xl transition-all">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-slate-500 text-sm font-medium uppercase tracking-wide">Satisfaction Rate</p>
              <h2 className="text-3xl font-bold text-slate-900 mt-2">{overview?.complaints?.satisfactionRate || 0}%</h2>
              <div className="flex items-center gap-2 mt-3">
                <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-purple-600" />
                </div>
                <span className="text-sm font-medium text-purple-600">{overview?.complaints?.resolved || 0} resolved</span>
              </div>
            </div>
            <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/30">
              <PieChartIcon className="w-7 h-7 text-white" />
            </div>
          </div>
        </div>

      </div>

      {/* Ridership Trends */}
      <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-200 p-8">

        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Ridership Trends</h3>
            <p className="text-slate-500 text-sm mt-1">Last 6 months performance</p>
          </div>
          <button className="text-cyan-600 hover:text-cyan-700 text-sm font-medium">View Details →</button>
        </div>

        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={ridershipData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
            <YAxis stroke="#64748b" fontSize={12} />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#ffffff', 
                border: '1px solid #e2e8f0', 
                borderRadius: '12px',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
              }} 
            />
            <Legend />
            <Line 
              type="monotone" 
              dataKey="riders" 
              stroke="#06b6d4" 
              strokeWidth={3} 
              name="Total Riders" 
              dot={{ fill: '#06b6d4', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, stroke: '#06b6d4', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>

      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Bus Efficiency */}
        <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-200 p-8">
          <h3 className="text-lg font-bold text-slate-900 mb-2">Bus Efficiency Comparison</h3>
          <p className="text-slate-500 text-sm mb-6">Performance metrics by vehicle</p>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={busEfficiencyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="bus" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#ffffff', 
                  border: '1px solid #e2e8f0', 
                  borderRadius: '12px',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                }} 
              />
              <Bar 
                dataKey="efficiency" 
                fill="#06b6d4" 
                name="Efficiency %" 
                radius={[8, 8, 0, 0]}
              />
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
                cy="45%"
                outerRadius={90}
                dataKey="value"
                labelLine={false}
                label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
              >
                {complaintCategoriesData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Legend 
                layout="horizontal"
                verticalAlign="bottom"
                align="center"
                iconType="circle"
                iconSize={10}
                wrapperStyle={{ paddingTop: '20px', fontSize: '12px' }}
              />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Revenue Summary */}
        <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-200 p-8">
          <h3 className="text-lg font-bold text-slate-900 mb-2">Revenue Summary</h3>
          <p className="text-slate-500 text-sm mb-6">Payment status breakdown</p>
          <ResponsiveContainer width="100%" height={320}>
            <PieChart>
              <Pie
                data={revenueData}
                cx="50%"
                cy="50%"
                outerRadius={110}
                innerRadius={60}
                dataKey="value"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
              >
                {revenueData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#ffffff', 
                  border: '1px solid #e2e8f0', 
                  borderRadius: '12px',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                }} 
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Route Usage */}
        <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-200 p-8">
          <h3 className="text-lg font-bold text-slate-900 mb-2">Route Usage Statistics</h3>
          <p className="text-slate-500 text-sm mb-6">Students per route</p>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={routeUsageData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="route" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#ffffff', 
                  border: '1px solid #e2e8f0', 
                  borderRadius: '12px',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                }} 
              />
              <Bar 
                dataKey="usage" 
                fill="#8b5cf6" 
                name="Students" 
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        <div className="bg-gradient-to-br from-blue-50 to-cyan-100 rounded-2xl p-8 shadow-lg border border-blue-200">
          <h4 className="text-blue-900 font-bold text-lg mb-4 flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            Operational Highlights
          </h4>
          <ul className="space-y-3 text-blue-900">
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
              <span className="font-semibold">{overview?.fleet?.total || 0}</span> buses operating daily
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
              <span className="font-semibold">{overview?.routes?.total || 0}</span> routes covering campus
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
              <span className="font-semibold">{overview?.fleet?.efficiency || 0}%</span> fleet efficiency
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
              <span className="font-semibold">{overview?.ridership?.total || 0}</span> total QR scans
            </li>
          </ul>
        </div>

        <div className="bg-gradient-to-br from-emerald-50 to-green-100 rounded-2xl p-8 shadow-lg border border-emerald-200">
          <h4 className="text-emerald-900 font-bold text-lg mb-4 flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            Financial Summary
          </h4>
          <ul className="space-y-3 text-emerald-900">
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
              Revenue: PKR {(overview?.revenue?.total || 0).toLocaleString()}
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
              Pending: <span className="font-semibold">{overview?.revenue?.pending || 0}</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
              Verified: <span className="font-semibold">{overview?.revenue?.total || 0}</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
              Students: <span className="font-semibold">{overview?.ridership?.students || 0}</span>
            </li>
          </ul>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-pink-100 rounded-2xl p-8 shadow-lg border border-purple-200">
          <h4 className="text-purple-900 font-bold text-lg mb-4 flex items-center gap-2">
            <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center">
              <PieChartIcon className="w-5 h-5 text-white" />
            </div>
            Safety & Satisfaction
          </h4>
          <ul className="space-y-3 text-purple-900">
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
              <span className="font-semibold">{overview?.complaints?.satisfactionRate || 0}%</span> satisfaction
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
              <span className="font-semibold">{overview?.complaints?.total || 0}</span> total complaints
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
              <span className="font-semibold">{overview?.complaints?.resolved || 0}</span> resolved
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
              <span className="font-semibold">{overview?.complaints?.pending || 0}</span> pending
            </li>
          </ul>
        </div>

      </div>

    </div>
  );
}
