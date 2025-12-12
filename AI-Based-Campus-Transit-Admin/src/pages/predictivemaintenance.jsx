import { Wrench, AlertTriangle, CheckCircle, Calendar } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

const maintenanceAlerts = [
  { bus: "Bus #7", issue: "Engine oil level critically low", priority: "critical", predictedDate: "2025-11-25", mileage: "61,750 km", lastService: "2025-10-10" },
  { bus: "Bus #15", issue: "Brake pads need replacement soon", priority: "high", predictedDate: "2025-11-27", mileage: "58,200 km", lastService: "2025-10-15" },
  { bus: "Bus #23", issue: "AC system showing signs of malfunction", priority: "medium", predictedDate: "2025-11-30", mileage: "52,100 km", lastService: "2025-10-20" },
  { bus: "Bus #8", issue: "Tire pressure monitoring alert", priority: "medium", predictedDate: "2025-12-02", mileage: "47,800 km", lastService: "2025-10-25" },
  { bus: "Bus #12", issue: "Routine maintenance due", priority: "low", predictedDate: "2025-12-10", mileage: "45,230 km", lastService: "2025-11-10" }
];

const maintenanceTrendData = [
  { month: "Jul", predicted: 8, actual: 7 },
  { month: "Aug", predicted: 6, actual: 6 },
  { month: "Sep", predicted: 10, actual: 9 },
  { month: "Oct", predicted: 7, actual: 8 },
  { month: "Nov", predicted: 12, actual: 10 }
];

const serviceHistory = [
  { bus: "Bus #12", service: "Oil Change & Filter Replacement", date: "2025-11-10", cost: "$280", status: "completed" },
  { bus: "Bus #5", service: "Brake System Inspection", date: "2025-11-15", cost: "$420", status: "completed" },
  { bus: "Bus #18", service: "AC System Repair", date: "2025-11-08", cost: "$650", status: "completed" },
  { bus: "Bus #7", service: "Engine Diagnostics", date: "2025-10-10", cost: "$380", status: "completed" }
];

export default function PredictiveMaintenance() {
  const criticalCount = maintenanceAlerts.filter(a => a.priority === "critical").length;
  const highCount = maintenanceAlerts.filter(a => a.priority === "high").length;
  const upcomingCount = maintenanceAlerts.length;

  return (
    <div className="space-y-6">
      
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Predictive Maintenance</h1>
          <p className="text-slate-600 mt-1">AI-powered maintenance prediction and scheduling</p>
        </div>

        <button className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700 transition-all">
          <Calendar className="w-5 h-5" />
          Schedule Maintenance
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Critical Alerts</p>
              <h2 className="text-slate-900 mt-2">{criticalCount}</h2>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">High Priority</p>
              <h2 className="text-slate-900 mt-2">{highCount}</h2>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
              <Wrench className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Upcoming Services</p>
              <h2 className="text-slate-900 mt-2">{upcomingCount}</h2>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-lg flex items-center justify-center">
              <Calendar className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Avg Monthly Cost</p>
              <h2 className="text-slate-900 mt-2">$3,240</h2>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Alerts + Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Maintenance Alerts */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-slate-900 mb-4">Maintenance Predictions</h3>

          <div className="space-y-3">
            {maintenanceAlerts.map((alert, index) => (
              <div
                key={index}
                className={`p-4 rounded-lg border-l-4 ${
                  alert.priority === "critical"
                    ? "bg-red-50 border-red-500"
                    : alert.priority === "high"
                    ? "bg-orange-50 border-orange-500"
                    : alert.priority === "medium"
                    ? "bg-yellow-50 border-yellow-500"
                    : "bg-blue-50 border-blue-500"
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-slate-900">{alert.bus}</h4>
                      <span
                        className={`px-2 py-0.5 rounded text-xs ${
                          alert.priority === "critical"
                            ? "bg-red-200 text-red-900"
                            : alert.priority === "high"
                            ? "bg-orange-200 text-orange-900"
                            : alert.priority === "medium"
                            ? "bg-yellow-200 text-yellow-900"
                            : "bg-blue-200 text-blue-900"
                        }`}
                      >
                        {alert.priority}
                      </span>
                    </div>

                    <p className="text-slate-700 text-sm mb-2">{alert.issue}</p>

                    <div className="flex items-center gap-4 text-xs text-slate-600">
                      <span>Predicted: {alert.predictedDate}</span>
                      <span>•</span>
                      <span>Mileage: {alert.mileage}</span>
                    </div>
                  </div>

                  <button
                    className={`px-3 py-1 rounded text-sm ${
                      alert.priority === "critical" || alert.priority === "high"
                        ? "bg-red-600 text-white hover:bg-red-700"
                        : "bg-slate-600 text-white hover:bg-slate-700"
                    }`}
                  >
                    Schedule Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-slate-900 mb-4">Maintenance Prediction Accuracy</h3>

          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={maintenanceTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="predicted" stroke="#06b6d4" strokeWidth={2} name="AI Predicted" />
              <Line type="monotone" dataKey="actual" stroke="#10b981" strokeWidth={2} name="Actual" />
            </LineChart>
          </ResponsiveContainer>

          <div className="mt-6 p-4 bg-green-50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <span className="text-green-900">Prediction Accuracy: 94%</span>
            </div>
            <p className="text-green-800 text-sm">
              Our AI model predicts maintenance needs with high accuracy, reducing unexpected breakdowns.
            </p>
          </div>
        </div>

      </div>

      {/* Service History */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-slate-900 mb-4">Recent Service History</h3>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-3 px-4 text-slate-700">Bus</th>
                <th className="text-left py-3 px-4 text-slate-700">Service Type</th>
                <th className="text-left py-3 px-4 text-slate-700">Date</th>
                <th className="text-left py-3 px-4 text-slate-700">Cost</th>
                <th className="text-left py-3 px-4 text-slate-700">Status</th>
              </tr>
            </thead>

            <tbody>
              {serviceHistory.map((service, index) => (
                <tr key={index} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-3 px-4 text-slate-900">{service.bus}</td>
                  <td className="py-3 px-4 text-slate-900">{service.service}</td>
                  <td className="py-3 px-4 text-slate-900">{service.date}</td>
                  <td className="py-3 px-4 text-slate-900">{service.cost}</td>
                  <td className="py-3 px-4">
                    <span className="px-3 py-1 bg-green-100 text-green-800 rounded text-sm">{service.status}</span>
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
