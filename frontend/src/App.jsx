import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import NotificationStack from "./components/NotificationStack";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./layouts/AppLayout";
import AdminPanelPage from "./pages/AdminPanelPage";
import AttendanceMonitoringPage from "./pages/AttendanceMonitoringPage";
import DashboardPage from "./pages/DashboardPage";
import FaceRegistrationPage from "./pages/FaceRegistrationPage";
import LoginPage from "./pages/LoginPage";
import ProfilePage from "./pages/ProfilePage";
import ReportsPage from "./pages/ReportsPage";
import SettingsPage from "./pages/SettingsPage";
import StudentManagementPage from "./pages/StudentManagementPage";
import { initTheme } from "./store/uiStore";

const App = () => {
  useEffect(() => {
    initTheme();
  }, []);

  return (
    <>
      <NotificationStack />
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute roles={["principal", "teacher", "student"]} />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route element={<ProtectedRoute roles={["principal", "teacher"]} />}>
              <Route path="/students" element={<StudentManagementPage />} />
              <Route path="/face-registration" element={<FaceRegistrationPage />} />
              <Route path="/attendance-monitoring" element={<AttendanceMonitoringPage />} />
            </Route>
            <Route element={<ProtectedRoute roles={["principal"]} />}>
              <Route path="/principal" element={<AdminPanelPage />} />
              <Route path="/admin" element={<Navigate to="/principal" replace />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </>
  );
};

export default App;
