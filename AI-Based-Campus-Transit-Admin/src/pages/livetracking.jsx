import { MapPin, Bus, Phone, Clock } from "lucide-react";

const activeBuses = [
  { id: "BUS012", number: "Bus #12", route: "Route A", driver: "John Smith", phone: "+1 234-567-9001", location: "North Plaza", eta: "5 min", passengers: 42, status: "on-route" },
  { id: "BUS005", number: "Bus #5", route: "Route B", driver: "Maria Garcia", phone: "+1 234-567-9002", location: "Market Street", eta: "12 min", passengers: 38, status: "on-route" },
  { id: "BUS018", number: "Bus #18", route: "Route C", driver: "David Lee", phone: "+1 234-567-9003", location: "Tech Park", eta: "8 min", passengers: 35, status: "on-route" },
  { id: "BUS023", number: "Bus #23", route: "Route D", driver: "Sarah Wilson", phone: "+1 234-567-9005", location: "West Terminal", eta: "15 min", passengers: 28, status: "delayed" }
];

export default function LiveTracking() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-slate-900">Live Bus Tracking</h1>
        <p className="text-slate-600 mt-1">Real-time location monitoring for all active buses</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Live Map Section */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="h-[600px] bg-slate-100 flex items-center justify-center relative">
            <div className="text-center">
              <MapPin className="w-16 h-16 text-cyan-600 mx-auto mb-4" />

              <h3 className="text-slate-900 mb-2">Live Map View</h3>
              <p className="text-slate-600">Real-time GPS tracking of all active buses</p>

              <div className="mt-6 grid grid-cols-2 gap-4 max-w-md mx-auto">
                <div className="p-4 bg-white rounded-lg shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-sm text-slate-700">Active Buses</span>
                  </div>
                  <p className="text-slate-900">38</p>
                </div>

                <div className="p-4 bg-white rounded-lg shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    <span className="text-sm text-slate-700">Delayed</span>
                  </div>
                  <p className="text-slate-900">3</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Active Bus List */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-slate-900 mb-4">Active Buses</h3>

          <div className="space-y-3 max-h-[550px] overflow-y-auto">
            {activeBuses.map((bus) => (
              <div
                key={bus.id}
                className={`p-4 rounded-lg border-2 transition-all cursor-pointer hover:shadow-md ${
                  bus.status === "delayed"
                    ? "border-red-200 bg-red-50"
                    : "border-slate-200 hover:border-cyan-400"
                }`}
              >
                {/* Bus Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        bus.status === "delayed"
                          ? "bg-red-500"
                          : "bg-gradient-to-br from-cyan-500 to-blue-600"
                      }`}
                    >
                      <Bus className="w-5 h-5 text-white" />
                    </div>

                    <div>
                      <p className="text-slate-900">{bus.number}</p>
                      <p className="text-slate-600 text-xs">{bus.route}</p>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-1 rounded text-xs ${
                      bus.status === "delayed"
                        ? "bg-red-200 text-red-900"
                        : "bg-green-200 text-green-900"
                    }`}
                  >
                    {bus.status}
                  </span>
                </div>

                {/* Bus Details */}
                <div className="space-y-2 mb-3">
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-slate-500" />
                    <span className="text-slate-700">{bus.location}</span>
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="w-4 h-4 text-slate-500" />
                    <span className="text-slate-700">ETA: {bus.eta}</span>
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-slate-600">Passengers: {bus.passengers}</span>
                  </div>
                </div>

                {/* Contact Driver */}
                <div className="pt-3 border-t border-slate-200">
                  <p className="text-xs text-slate-600 mb-1">Driver: {bus.driver}</p>

                  <button className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors text-sm">
                    <Phone className="w-4 h-4" />
                    Contact Driver
                  </button>
                </div>

              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
