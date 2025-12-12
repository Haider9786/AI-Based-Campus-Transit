import { MapPin, Clock, Plus, Edit, Sparkles } from 'lucide-react';

const mockRoutes = [
  {
    id: 'ROUTE-A',
    name: 'Route A - North Campus',
    bus: 'Bus #12',
    driver: 'John Smith',
    stops: 8,
    distance: '12.5 km',
    avgTime: '45 min',
    students: 156,
    schedule: [
      { stop: 'Main Gate', time: '7:00 AM' },
      { stop: 'North Plaza', time: '7:15 AM' },
      { stop: 'University Avenue', time: '7:30 AM' },
      { stop: 'Campus Entrance', time: '7:45 AM' },
    ]
  },
  {
    id: 'ROUTE-B',
    name: 'Route B - South Campus',
    bus: 'Bus #5',
    driver: 'Maria Garcia',
    stops: 10,
    distance: '15.2 km',
    avgTime: '55 min',
    students: 182,
    schedule: [
      { stop: 'South Station', time: '7:00 AM' },
      { stop: 'Market Street', time: '7:20 AM' },
      { stop: 'Park Avenue', time: '7:35 AM' },
      { stop: 'Campus Entrance', time: '7:55 AM' },
    ]
  },
  {
    id: 'ROUTE-C',
    name: 'Route C - East Campus',
    bus: 'Bus #18',
    driver: 'David Lee',
    stops: 7,
    distance: '10.8 km',
    avgTime: '40 min',
    students: 134,
    schedule: [
      { stop: 'East Terminal', time: '7:00 AM' },
      { stop: 'Commerce Center', time: '7:15 AM' },
      { stop: 'Tech Park', time: '7:25 AM' },
      { stop: 'Campus Entrance', time: '7:40 AM' },
    ]
  },
];

export function RoutesScheduling() {
  return (
    <div className="space-y-8">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Routes & Scheduling</h1>
          <p className="text-slate-600 mt-1">Manage bus routes and optimize schedules</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 border border-purple-300 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-all">
            <Sparkles className="w-5 h-5" />
            AI Route Optimization
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700 transition-all shadow-md">
            <Plus className="w-5 h-5" />
            Create New Route
          </button>
        </div>
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard title="Total Routes" value="12" />
        <StatCard title="Active Routes" value="10" />
        <StatCard title="Total Stops" value="95" />
        <StatCard title="Avg On-Time %" value="92%" />
      </div>

      {/* Routes List */}
      <div className="space-y-8">
        {mockRoutes.map((route) => (
          <RouteCard key={route.id} route={route} />
        ))}
      </div>

    </div>
  );
}

export default RoutesScheduling;

/* --- Small Reusable Component for Stats --- */
function StatCard({ title, value }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <p className="text-slate-600 text-sm">{title}</p>
      <h2 className="text-slate-900 mt-2">{value}</h2>
    </div>
  );
}

/* --- Reusable Route Card Component --- */
function RouteCard({ route }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      
      {/* Header Row */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center shadow">
            <MapPin className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-slate-900">{route.name}</h3>
            <p className="text-slate-600 text-sm">{route.id}</p>
          </div>
        </div>

        <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-all">
          <Edit className="w-4 h-4 text-slate-600" />
          Edit Route
        </button>
      </div>

      {/* Route Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        <RouteInfo title="Assigned Bus" value={route.bus} color="blue" />
        <RouteInfo title="Driver" value={route.driver} color="green" />
        <RouteInfo title="Total Stops" value={route.stops} color="purple" />
        <RouteInfo title="Distance" value={route.distance} color="orange" />
        <RouteInfo title="Students" value={route.students} color="cyan" />
      </div>

      {/* Schedule */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Clock className="w-4 h-4 text-slate-600" />
          <h4 className="text-slate-900">Schedule & Stops</h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {route.schedule.map((stop, index) => (
            <div key={index} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
              <div className="w-8 h-8 bg-cyan-600 text-white rounded-full flex items-center justify-center text-sm">
                {index + 1}
              </div>
              <div>
                <p className="text-slate-900 text-sm">{stop.stop}</p>
                <p className="text-slate-600 text-xs mt-1">{stop.time}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

/* --- Route Info Box --- */
function RouteInfo({ title, value, color }) {
  return (
    <div className={`p-3 rounded-lg bg-${color}-50`}>
      <p className={`text-${color}-700 text-xs`}>{title}</p>
      <p className={`text-${color}-900 mt-1`}>{value}</p>
    </div>
  );
}
