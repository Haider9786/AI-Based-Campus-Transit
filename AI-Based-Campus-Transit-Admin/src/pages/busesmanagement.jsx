import { Bus, MapPin, Wrench, User, Activity, Plus, Search } from "lucide-react";

const mockBuses = [
  {
    id: "BUS012",
    number: "Bus #12",
    model: "Volvo B11R",
    capacity: 50,
    driver: "John Smith",
    route: "Route A",
    status: "active",
    mileage: "45,230 km",
    lastMaintenance: "2025-11-10",
    nextMaintenance: "2025-12-10",
  },
  {
    id: "BUS005",
    number: "Bus #5",
    model: "Mercedes-Benz Travego",
    capacity: 48,
    driver: "Maria Garcia",
    route: "Route B",
    status: "active",
    mileage: "38,450 km",
    lastMaintenance: "2025-11-15",
    nextMaintenance: "2025-12-15",
  },
  {
    id: "BUS018",
    number: "Bus #18",
    model: "Scania Touring",
    capacity: 52,
    driver: "David Lee",
    route: "Route C",
    status: "active",
    mileage: "52,100 km",
    lastMaintenance: "2025-11-08",
    nextMaintenance: "2025-12-08",
  },
  {
    id: "BUS007",
    number: "Bus #7",
    model: "MAN Lion's Coach",
    capacity: 45,
    driver: "Unassigned",
    route: "-",
    status: "maintenance",
    mileage: "61,750 km",
    lastMaintenance: "2025-11-20",
    nextMaintenance: "2025-12-20",
  },
];

export default function BusesManagement() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Buses Management</h1>
          <p className="text-slate-600 mt-1">Monitor and manage fleet vehicles</p>
        </div>

        <button className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700 transition-all">
          <Plus className="w-5 h-5" />
          Add New Bus
        </button>
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Total Fleet</p>
              <h2 className="text-slate-900 mt-2">42</h2>
            </div>
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-gradient-to-br from-blue-500 to-blue-600">
              <Bus className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Active Buses</p>
              <h2 className="text-slate-900 mt-2">38</h2>
            </div>
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-gradient-to-br from-green-500 to-green-600">
              <Activity className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Under Maintenance</p>
              <h2 className="text-slate-900 mt-2">4</h2>
            </div>
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-gradient-to-br from-orange-500 to-orange-600">
              <Wrench className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Avg Utilization</p>
              <h2 className="text-slate-900 mt-2">87%</h2>
            </div>
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-gradient-to-br from-cyan-500 to-cyan-600">
              <Activity className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Bus List */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search buses..."
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {mockBuses.map((bus) => (
            <div
              key={bus.id}
              className="border border-slate-200 rounded-xl p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                      bus.status === "active"
                        ? "bg-gradient-to-br from-green-500 to-green-600"
                        : "bg-gradient-to-br from-orange-500 to-orange-600"
                    }`}
                  >
                    <Bus className="w-6 h-6 text-white" />
                  </div>

                  <div>
                    <h3 className="text-slate-900">{bus.number}</h3>
                    <p className="text-slate-600 text-sm">{bus.model}</p>
                  </div>
                </div>

                <span
                  className={`px-3 py-1 rounded text-xs ${
                    bus.status === "active"
                      ? "bg-green-100 text-green-800"
                      : "bg-orange-100 text-orange-800"
                  }`}
                >
                  {bus.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-slate-600 text-xs">Capacity</p>
                  <p className="text-slate-900 mt-1">{bus.capacity} seats</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-slate-600 text-xs">Mileage</p>
                  <p className="text-slate-900 mt-1">{bus.mileage}</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-slate-500" />
                    <p className="text-slate-600 text-xs">Driver</p>
                  </div>
                  <p className="text-slate-900 mt-1 text-sm">{bus.driver}</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-slate-500" />
                    <p className="text-slate-600 text-xs">Route</p>
                  </div>
                  <p className="text-slate-900 mt-1 text-sm">{bus.route}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between text-sm">
                  <div>
                    <p className="text-slate-600 text-xs">Last Maintenance</p>
                    <p className="text-slate-900 mt-1">{bus.lastMaintenance}</p>
                  </div>

                  <div className="text-right">
                    <p className="text-slate-600 text-xs">Next Maintenance</p>
                    <p className="text-slate-900 mt-1">{bus.nextMaintenance}</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <button className="flex-1 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 text-sm">
                  View Details
                </button>

                <button className="flex-1 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 text-sm text-slate-700">
                  Track Live
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
