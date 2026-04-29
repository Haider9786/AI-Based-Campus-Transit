import { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { socketService } from "../services/socket";

// Import all pages
import  DashboardHome  from "../pages/dashboardhome";
import StudentsManagement from "../pages/studentsmanagement";
import DriversManagement from "../pages/driversmanagement";
import BusesManagement from "../pages/busesmanagement";
import RoutesScheduling from "../pages/routesscheduling";
import LiveTracking from "../pages/livetracking";
import QRVerificationLogs from "../pages/qrverificationlogs";
import  ComplaintsFeedback  from "../pages/complaintsfeedback";
import FeeManagement from "../pages/feemanagement";
import PredictiveMaintenance from "../pages/predictivemaintenance";
import AttendancePayroll from "../pages/attendancepayroll";
import SOSEmergency from "../pages/sosemergency";
import ReportsAnalytics from "../pages/reportsanalytics";
import Settings from "../pages/settings";
import MLControlCenter from "../pages/mlcontrolcenter";

function MainLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeScreen, setActiveScreen] = useState("dashboard");
  const [isSocketConnected, setIsSocketConnected] = useState(false);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  // Global socket connection for all admin pages
  useEffect(() => {
    const token = localStorage.getItem("adminToken");
    console.log('[MainLayout] Token available:', !!token);
    if (!token) {
      console.log('[MainLayout] No token found, skipping socket connection');
      return;
    }

    console.log('[MainLayout] Connecting socket...');
    socketService.connect(token);
    
    // Give socket time to connect, then check status
    setTimeout(() => {
      const connected = socketService.connected;
      console.log('[MainLayout] Socket connection status:', connected, 'Socket ID:', socketService.getSocket()?.id);
      setIsSocketConnected(connected);
    }, 1000);

    // Listen for connection status changes
    const checkConnection = setInterval(() => {
      const connected = socketService.connected;
      if (connected !== isSocketConnected) {
        console.log('[MainLayout] Socket connection changed:', connected);
        setIsSocketConnected(connected);
      }
    }, 3000);

    return () => {
      clearInterval(checkConnection);
      // Note: We keep the socket connected globally, 
      // individual pages manage their own listeners
    };
  }, []);

  const renderScreen = () => {
    switch (activeScreen) {
      case "dashboard":
        return <DashboardHome />;
      case "students":
        return <StudentsManagement />;
      case "drivers":
        return <DriversManagement />;
      case "buses":
        return <BusesManagement />;
      case "routes":
        return <RoutesScheduling />;
      case "tracking":
        return <LiveTracking />;
      case "qr-logs":
        return <QRVerificationLogs />;
      case "complaints":
        return <ComplaintsFeedback />;
      case "fees":
        return <FeeManagement />;
      case "maintenance":
        return <PredictiveMaintenance />;
      case "attendance":
        return <AttendancePayroll />;
      case "sos":
        return <SOSEmergency />;
      case "reports":
        return <ReportsAnalytics />;
      case "settings":
        return <Settings />;
      case "ml-center":
        return <MLControlCenter />;
      default:
        return <DashboardHome />;
    }
  };

  return (
    <div className="flex bg-slate-100 min-h-screen">
      {/* Sidebar */}
      <Sidebar
        activeScreen={activeScreen}
        setActiveScreen={setActiveScreen}
        isOpen={isSidebarOpen}
      />

      {/* Main content */}
      <div
        className={`flex-1 transition-all duration-300 ${
          isSidebarOpen ? "ml-64" : "ml-20"
        }`}
      >
        {/* Navbar */}
        <Navbar toggleSidebar={toggleSidebar} />

        {/* Page content */}
        <div className="p-6">{renderScreen()}</div>
      </div>
    </div>
  );
}

export default MainLayout;
