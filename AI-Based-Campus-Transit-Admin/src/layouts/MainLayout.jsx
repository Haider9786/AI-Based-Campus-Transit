import { useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

// Import all pages
import { DashboardHome } from "../pages/dashboardhome";
import StudentsManagement from "../pages/studentsmanagement";
import DriversManagement from "../pages/driversmanagement";
import BusesManagement from "../pages/busesmanagement";
import RoutesScheduling from "../pages/routesscheduling";
import LiveTracking from "../pages/livetracking";
import QRVerificationLogs from "../pages/qrverificationlogs";
import { ComplaintsFeedback } from "../pages/complaintsfeedback";
import FeeManagement from "../pages/feemanagement";
import PredictiveMaintenance from "../pages/predictivemaintenance";
import AttendancePayroll from "../pages/attendancepayroll";
import SOSEmergency from "../pages/sosemergency";
import ReportsAnalytics from "../pages/reportsanalytics";
import Settings from "../pages/settings";

function MainLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeScreen, setActiveScreen] = useState("dashboard");

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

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
