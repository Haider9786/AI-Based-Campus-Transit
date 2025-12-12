import { useState, useEffect } from 'react';
import { Users, UserCog, Bus, AlertTriangle, DollarSign, CheckCircle2, TrendingUp, Activity } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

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

export function DashboardHome() {
const [now, setNow] = useState(new Date());

useEffect(() => {
  const id = setInterval(() => setNow(new Date()), 60_000); // update every minute
  return () => clearInterval(id);
}, []);

const formattedDate = now.toLocaleDateString(undefined, {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

const stats = [
{ label: 'Total Students', value: '2,847', icon: Users, color: 'from-blue-500 to-blue-600', change: '+12%' },
{ label: 'Total Drivers', value: '48', icon: UserCog, color: 'from-green-500 to-green-600', change: '+3%' },
{ label: 'Active Buses', value: '42', icon: Bus, color: 'from-purple-500 to-purple-600', change: '+5%' },
{ label: "Today's Complaints", value: '8', icon: AlertTriangle, color: 'from-orange-500 to-orange-600', change: '-15%' },
{ label: 'Pending Fees', value: '127', icon: DollarSign, color: 'from-red-500 to-red-600', change: '-8%' },
{ label: 'Fee Verified', value: '2,720', icon: CheckCircle2, color: 'from-cyan-500 to-cyan-600', change: '+18%' },
];

const maintenanceAlerts = [
{ bus: 'Bus #7', issue: 'Engine oil level low', priority: 'high', date: '2025-11-24' },
{ bus: 'Bus #15', issue: 'Brake pads need replacement', priority: 'medium', date: '2025-11-25' },
{ bus: 'Bus #23', issue: 'AC system malfunction', priority: 'low', date: '2025-11-26' },
];

const recentActivity = [
{ time: '10:45 AM', action: 'Student #ST2847 boarded Bus #12', type: 'info' },
{ time: '10:30 AM', action: 'Driver John Smith marked attendance', type: 'success' },
{ time: '10:15 AM', action: 'Fee payment approved for Student #ST2156', type: 'success' },
{ time: '10:00 AM', action: 'Bus #8 completed Route B', type: 'info' },
{ time: '9:45 AM', action: 'New complaint filed for Route C', type: 'warning' },
];

const sosAlerts = [
{ id: 'SOS-001', student: 'Sarah Johnson', bus: 'Bus #12', time: '2 min ago', status: 'pending' },
{ id: 'SOS-002', student: 'Mike Chen', bus: 'Bus #5', time: '15 min ago', status: 'responding' },
{ id: 'SOS-003', student: 'Emma Davis', bus: 'Bus #18', time: '1 hr ago', status: 'resolved' },
];

return ( <div className="space-y-6">
{/* Header */} <div className="flex items-center justify-between"> <div> <h1 className="text-slate-900">Dashboard Overview</h1> <p className="text-slate-600 mt-1">Welcome back! Here's what's happening today.</p> </div> <div className="text-right"> <p className="text-sm text-slate-600">Today's Date</p> <p className="text-slate-900">{formattedDate}</p> </div> </div>

  {/* Stats Grid */}  
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">  
    {stats.map((stat, i) => {  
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
      <button className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">View All Alerts</button>  
    </div>  
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">  
      {sosAlerts.map((alert) => (  
        <div key={alert.id} className="bg-white rounded-lg p-4 border-l-4 border-red-500">  
          <div className="flex items-start justify-between mb-2">  
            <span className="text-xs px-2 py-1 bg-red-100 text-red-800 rounded">{alert.id}</span>  
            <span className={`text-xs px-2 py-1 rounded ${  
              alert.status === 'pending' ? 'bg-red-100 text-red-800' :  
              alert.status === 'responding' ? 'bg-yellow-100 text-yellow-800' :  
              'bg-green-100 text-green-800'  
            }`}>  
              {alert.status}  
            </span>  
          </div>  
          <p className="text-slate-900 text-sm">{alert.student}</p>  
          <p className="text-slate-600 text-xs mt-1">{alert.bus}</p>  
          <p className="text-slate-500 text-xs mt-2">{alert.time}</p>  
          {alert.status === 'pending' && (  
            <button className="w-full mt-3 px-3 py-1.5 bg-red-600 text-white rounded hover:bg-red-700 transition-colors text-sm">Respond Now</button>  
          )}  
        </div>  
      ))}  
    </div>  
  </div>  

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
        {maintenanceAlerts.map((alert, i) => (  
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
        ))}  
      </div>  
    </div>  

    {/* Recent Activity */}  
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">  
      <h3 className="text-slate-900 mb-4">Recent Activity</h3>  
      <div className="space-y-4">  
        {recentActivity.map((activity, i) => (  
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
        ))}  
      </div>  
    </div>  
  </div>  
</div>  
);
}

export default DashboardHome;
