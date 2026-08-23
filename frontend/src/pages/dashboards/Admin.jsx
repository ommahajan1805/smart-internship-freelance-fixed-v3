import { Route, Routes } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import AdminOverview from "./admin/Overview";
import Settings from "./student/Settings";

export default function AdminDashboard() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <DashboardLayout
            title="Admin dashboard"
            links={[
              { to: "/admin", label: "Manage" },
              { to: "/admin/settings", label: "Settings" },
            ]}
          />
        }
      >
        <Route index element={<AdminOverview />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}

