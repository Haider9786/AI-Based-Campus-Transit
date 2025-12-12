import { useState } from "react";
import { Search, Bell, User, Menu, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from '../contexts/AuthContext';

function Navbar({ toggleSidebar }) {
  const [showNotifications, setShowNotifications] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-30">
      <div className="flex items-center justify-between">
        
        {/* Left Section */}
        <div className="flex items-center gap-4 flex-1">
          {/* Sidebar Toggle */}
          <button
            onClick={toggleSidebar}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <Menu className="w-5 h-5 text-slate-600" />
          </button>

          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search students, drivers, buses..."
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-4">

          {/* Notification Bell */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors relative"
            >
              <Bell className="w-5 h-5 text-slate-600" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>

            {/* Notification Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-slate-200 py-2">
                <div className="px-4 py-2 border-b border-slate-200">
                  <h3 className="text-slate-800 font-medium">Notifications</h3>
                </div>

                <div className="max-h-96 overflow-y-auto">
                  
                  {/* Notification 1 */}
                  <div className="px-4 py-3 hover:bg-slate-50 border-l-4 border-red-500 cursor-pointer">
                    <p className="text-sm text-slate-800">New SOS Alert</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Student emergency reported on Bus #12
                    </p>
                    <p className="text-xs text-slate-400 mt-1">2 minutes ago</p>
                  </div>

                  {/* Notification 2 */}
                  <div className="px-4 py-3 hover:bg-slate-50 border-l-4 border-transparent cursor-pointer">
                    <p className="text-sm text-slate-800">Maintenance Alert</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Bus #7 requires immediate service
                    </p>
                    <p className="text-xs text-slate-400 mt-1">15 minutes ago</p>
                  </div>

                  {/* Notification 3 */}
                  <div className="px-4 py-3 hover:bg-slate-50 border-l-4 border-transparent cursor-pointer">
                    <p className="text-sm text-slate-800">New Complaint</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Late arrival complaint for Route A
                    </p>
                    <p className="text-xs text-slate-400 mt-1">1 hour ago</p>
                  </div>

                </div>
              </div>
            )}
          </div>

          {/* Admin Profile */}
          <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
            <div className="text-right">
              <p className="text-sm text-slate-800 font-medium">{user?.name || 'User'}</p>
              <p className="text-xs text-slate-500 capitalize">{user?.role || 'Admin'} Account</p>
            </div>

            <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
          </div>

        </div>
      </div>
    </nav>
  );
}

export default Navbar;
