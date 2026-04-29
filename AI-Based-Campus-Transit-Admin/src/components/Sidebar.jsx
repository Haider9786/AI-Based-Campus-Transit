import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard,
  Users,
  UserCog,
  Bus,
  Route as RouteIcon,
  MapPin,
  QrCode,
  MessageSquare,
  DollarSign,
  Wrench,
  Clock,
  AlertTriangle,
  BarChart3,
  Settings as SettingsIcon,
  LogOut,
  Cpu
} from "lucide-react";

function Sidebar({ activeScreen, setActiveScreen, isOpen }) {
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [sosActiveCount, setSosActiveCount] = useState(0);
  const { logout } = useAuth();
  const navigate = useNavigate();

  // listen for real-time SOS active count (pending + responding) updates from the SOSEmergency page
  useEffect(() => {
    const handleSosEvent = (event) => {
      const active = event.detail?.active ?? 0;
      setSosActiveCount(active);
    };

    window.addEventListener('sos-pending-count', handleSosEvent);
    return () => window.removeEventListener('sos-pending-count', handleSosEvent);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };
  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "students", label: "Students", icon: Users },
    { id: "drivers", label: "Drivers", icon: UserCog },
    { id: "buses", label: "Buses", icon: Bus },
    { id: "routes", label: "Routes", icon: RouteIcon },
    { id: "tracking", label: "Tracking", icon: MapPin },
    { id: "qr-logs", label: "QR Logs", icon: QrCode },
    { id: "complaints", label: "Complaints", icon: MessageSquare },
    { id: "fees", label: "Fees", icon: DollarSign },
    { id: "maintenance", label: "Maintenance", icon: Wrench },
    { id: "attendance", label: "Attendance", icon: Clock },
    { id: "sos", label: "SOS Alerts", icon: AlertTriangle, badge: true },
    { id: "reports", label: "Reports", icon: BarChart3 },
    { id: "ml-center", label: "ML Control", icon: Cpu },
    { id: "settings", label: "Settings", icon: SettingsIcon },
  ];

  return (
    <aside
      className={`fixed left-0 top-0 h-screen bg-gradient-to-b from-slate-900 to-slate-800 text-white shadow-xl z-40 transition-all duration-300 ${
        isOpen ? "w-64" : "w-20"
      }`}
    >
      {/* Logo Section */}
      <div className="p-6 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center">
            <Bus className="w-6 h-6" />
          </div>

          {isOpen && (
            <div>
              <h1 className="text-white font-semibold">AI Campus Transit</h1>
              <p className="text-xs text-slate-400">Admin Dashboard</p>
            </div>
          )}
        </div>
      </div>

      {/* Menu Items */}
      <nav className="py-4 overflow-y-auto h-[calc(100vh-180px)]">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeScreen === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveScreen(item.id)}
              className={`w-full px-6 py-3 flex items-center gap-4 transition-all ${
                isActive
                  ? "bg-gradient-to-r from-cyan-600 to-blue-600 border-l-4 border-cyan-400"
                  : "hover:bg-slate-700/50 border-l-4 border-transparent"
              }`}
            >
              <Icon
                className={`${isOpen ? "w-6 h-6" : "w-8 h-8"} ${
                  isActive ? "text-white" : "text-slate-400"
                }`}
              />

              {isOpen && (
                <span
                  className={`${isActive ? "text-white" : "text-slate-300"} text-base font-medium flex-1 overflow-hidden whitespace-nowrap text-ellipsis`}
                >
                  {item.label}
                </span>
              )}

              {/* SOS Badge */}
              {item.badge && isOpen && sosActiveCount > 0 && (
                <span className="ml-auto bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                  {sosActiveCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Logout Button */}
      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-700">
        <button 
          onClick={() => setShowLogoutConfirm(true)}
          className={`w-full py-3 flex items-center hover:bg-slate-700/50 rounded-lg transition-all ${
            isOpen ? "px-6 gap-3 justify-start" : "justify-center"
          }`}
        >
          <LogOut className={isOpen ? "w-5 h-5 text-slate-400" : "w-6 h-6 text-slate-200"} />
          {isOpen && <span className="text-slate-300">Logout</span>}
        </button>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Logout</h3>
            <p className="text-gray-600 mb-6">Are you sure you want to logout?</p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-md"
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

export default Sidebar;
