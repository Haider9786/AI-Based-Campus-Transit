import { useState, useEffect } from 'react';
import { Users, UserCog, Bus, AlertTriangle, DollarSign, CheckCircle2, TrendingUp, Activity, RefreshCw } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { dashboardApi, sosApi, complaintApi, feePaymentApi, busApi } from '../services/api';

export function DashboardHome() {
  const [now, setNow] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [feePayments, setFeePayments] = useState([]);
  const [buses, setBuses] = useState([]);

  // Update time every minute
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  // Fetch all dashboard data
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [
        statsData,
        sosData,
        complaintsData,
        feePaymentsData,
        busesData
      ] = await Promise.all([
        dashboardApi.stats(),
        sosApi.list(),
        complaintApi.list(),
        feePaymentApi.list(),
        busApi.list()
      ]);

      setStats(statsData);
      setSosAlerts(sosData.slice(0, 3)); // Show only first 3
      setComplaints(complaintsData.slice(0, 5));
      setFeePayments(feePaymentsData);
      setBuses(busesData);
    } catch (err) {
      setError(`Failed to load dashboard data: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Initial data fetch and periodic refresh
  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const formattedDate = now.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Handle SOS response
  const handleSOSResponse = async (sosId) => {
    try {
      await sosApi.update(sosId, { status: 'responding' });
      fetchDashboardData(); // Refresh data
    } catch (err) {
      console.error('Failed to respond to SOS:', err);
    }
  };

  // Calculate statistics for display
  const displayStats = stats ? [
    { 
      label: 'Total Students', 
      value: stats.totalStudents.toLocaleString(), 
      icon: Users, 
      color: 'from-blue-500 to-blue-600', 
      change: '+12%' 
    },
    { 
      label: 'Total Drivers', 
      value: stats.totalDrivers.toString(), 
      icon: UserCog, 
      color: 'from-green-500 to-green-600', 
      change: '+3%' 
    },
    { 
      label: 'Active Buses', 
      value: stats.totalBuses.toString(), 
      icon: Bus, 
      color: 'from-purple-500 to-purple-600', 
      change: '+5%' 
    },
    { 
      label: "Today's Complaints", 
      value: stats.todayComplaints.toString(), 
      icon: AlertTriangle, 
      color: 'from-orange-500 to-orange-600', 
      change: '-15%' 
    },
    { 
      label: 'Pending Fees', 
      value: stats.pendingFees.toString(), 
      icon: DollarSign, 
      color: 'from-red-500 to-red-600', 
      change: '-8%' 
    },
    { 
      label: 'Fee Verified', 
      value: stats.verifiedFees.toLocaleString(), 
      icon: CheckCircle2, 
      color: 'from-cyan-500 to-cyan-600', 
      change: '+18%' 
    },
  ] : [];

  // Generate mock chart data (replace with real data later)
  const busUtilizationData = [
    { day: 'Mon', passengers: 420, capacity: 500 },
    { day: 'Tue', passengers: 465, capacity: 500 },
    { day: 'Wed', passengers: 490, capacity: 500 },
    { day: 'Thu', passengers: 445, capacity: 500 },
    { day: 'Fri', passengers: 510, capacity: 500 },
    { day: 'Sat', passengers: 280, capacity: 500 },
  ];

  const routePerformanceData = [
    { route: 'Route A', onTime: 95, delayed: 5 },
    { route: 'Route B', onTime: 88, delayed: 12 },
    { route: 'Route C', onTime: 92, delayed: 8 },
    { route: 'Route D', onTime: 85, delayed: 15 },
  ];

  // Generate maintenance alerts from buses
  const maintenanceAlerts = buses
    .filter(bus => bus.status === 'maintenance' || bus.nextServiceDueAt)
    .slice(0, 3)
    .map(bus => ({
      bus: `Bus ${bus.code}`,
      issue: bus.status === 'maintenance' ? 'Under maintenance' : 'Service due soon',
      priority: bus.status === 'maintenance' ? 'high' : 'medium',
      date: bus.nextServiceDueAt ? new Date(bus.nextServiceDueAt).toLocaleDateString() : 'TBD'
    }));

  // Generate recent activity from complaints and fee payments
  const recentActivity = [
    ...complaints.slice(0, 3).map(c => ({
      time: new Date(c.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      action: `New complaint filed by ${c.studentId?.name || 'Student'}`,
      type: 'warning'
    })),
    ...feePayments.slice(0, 2).map(f => ({
      time: new Date(f.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      action: `Fee payment submitted by ${f.studentId?.name || 'Student'}`,
      type: f.status === 'verified' ? 'success' : 'info'
    }))
  ].sort((a, b) => b.time.localeCompare(a.time)).slice(0, 5);

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
        <span className="ml-2 text-gray-600">Loading dashboard...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800">{error}</p>
        <button 
          onClick={fetchDashboardData}
          className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with refresh button */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Dashboard Overview</h1>
          <p className="text-slate-600 mt-1">Welcome back! Here's what's happening today.</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={fetchDashboardData}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            title="Refresh dashboard"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <div className="text-right">
            <p className="text-sm text-slate-600">Today's Date</p>
            <p className="text-slate-900">{formattedDate}</p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {displayStats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-slate-600 text-sm">{stat.label}</p>
                  <h2 className="text-slate-900 mt-2">{stat.value}</h2>
                  <div className="flex items-center gap-1 mt-2">
                    <TrendingUp className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-600">{stat.change}</span>
                    <span className="text-xs text-slate-500 ml-1">vs last month</span>
                  </div>
                </div>
                <div className={`w-12 h-12 bg-gradient-to-br ${stat.color} rounded-lg flex items-center justify-center`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* SOS Alerts */}
      {sosAlerts.length > 0 && (
        <div className="bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center animate-pulse">
                <AlertTriangle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-red-900">SOS Emergency Alerts</h2>
                <p className="text-red-700 text-sm">{sosAlerts.length} active alerts require attention</p>
              </div>
            </div>
            <button className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">
              View All Alerts
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {sosAlerts.map((alert) => (
              <div key={alert._id} className="bg-white rounded-lg p-4 border-l-4 border-red-500">
                <div className="flex items-start justify-between mb-2">
                  <span className="text-xs px-2 py-1 bg-red-100 text-red-800 rounded">{alert.code}</span>
                  <span className={`text-xs px-2 py-1 rounded ${
                    alert.status === 'pending' ? 'bg-red-100 text-red-800' :
                    alert.status === 'responding' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {alert.status}
                  </span>
                </div>
                <p className="text-slate-900 text-sm">{alert.studentId?.name || 'Unknown Student'}</p>
                <p className="text-slate-600 text-xs mt-1">{alert.busId?.code || 'Unknown Bus'}</p>
                <p className="text-slate-500 text-xs mt-2">
                  {new Date(alert.raisedAt).toLocaleString()}
                </p>
                {alert.status === 'pending' && (
                  <button 
                    onClick={() => handleSOSResponse(alert._id)}
                    className="w-full mt-3 px-3 py-1.5 bg-red-600 text-white rounded hover:bg-red-700 transition-colors text-sm"
                  >
                    Respond Now
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bus Utilization */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-slate-900">Bus Utilization (This Week)</h3>
            <Activity className="w-5 h-5 text-slate-400" />
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={busUtilizationData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="day" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="passengers" stroke="#06b6d4" strokeWidth={2} name="Passengers" />
              <Line type="monotone" dataKey="capacity" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" name="Capacity" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Route Performance */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-slate-900">Route Performance</h3>
            <Activity className="w-5 h-5 text-slate-400" />
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={routePerformanceData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="route" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Legend />
              <Bar dataKey="onTime" fill="#10b981" name="On Time %" />
              <Bar dataKey="delayed" fill="#f97316" name="Delayed %" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Row: Maintenance & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Maintenance Alerts */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-slate-900 mb-4">Maintenance Alerts</h3>
          <div className="space-y-3">
            {maintenanceAlerts.length > 0 ? maintenanceAlerts.map((alert, i) => (
              <div key={i} className={`p-4 rounded-lg border-l-4 ${
                alert.priority === 'high' ? 'bg-red-50 border-red-500' :
                alert.priority === 'medium' ? 'bg-yellow-50 border-yellow-500' :
                'bg-blue-50 border-blue-500'
              }`}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-slate-900">{alert.bus}</p>
                    <p className="text-slate-600 text-sm mt-1">{alert.issue}</p>
                    <p className="text-slate-500 text-xs mt-2">Due: {alert.date}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded ${
                    alert.priority === 'high' ? 'bg-red-200 text-red-900' :
                    alert.priority === 'medium' ? 'bg-yellow-200 text-yellow-900' :
                    'bg-blue-200 text-blue-900'
                  }`}>
                    {alert.priority}
                  </span>
                </div>
              </div>
            )) : (
              <p className="text-gray-500 text-center py-4">No maintenance alerts</p>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-slate-900 mb-4">Recent Activity</h3>
          <div className="space-y-4">
            {recentActivity.length > 0 ? recentActivity.map((activity, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className={`w-2 h-2 rounded-full mt-2 ${
                  activity.type === 'success' ? 'bg-green-500' :
                  activity.type === 'warning' ? 'bg-yellow-500' :
                  'bg-blue-500'
                }`}></div>
                <div className="flex-1">
                  <p className="text-slate-900 text-sm">{activity.action}</p>
                  <p className="text-slate-500 text-xs mt-1">{activity.time}</p>
                </div>
              </div>
            )) : (
              <p className="text-gray-500 text-center py-4">No recent activity</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default DashboardHome;
