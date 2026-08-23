import { Route, Routes } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import CompanyDashboardHome from "./company/Dashboard";
import CompanyProfile from "./company/Profile";
import CompanyListings from "./company/Listings";
import CompanyPost from "./company/Post";
import CompanyApplicants from "./company/Applicants";
import CompanyChat from "./company/Chat";
import Settings from "./student/Settings";

export default function CompanyDashboard() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <DashboardLayout
            title="Company dashboard"
            links={[
              { to: "/company", label: "Dashboard" },
              { to: "/company/profile", label: "Profile" },
              { to: "/company/listings", label: "My listings" },
              { to: "/company/post", label: "Post new" },
              { to: "/company/applicants", label: "Applicants & bids" },
              { to: "/company/chat", label: "Chat" },
              { to: "/company/settings", label: "Settings" },
            ]}
          />
        }
      >
        <Route index element={<CompanyDashboardHome />} />
        <Route path="profile" element={<CompanyProfile />} />
        <Route path="listings" element={<CompanyListings />} />
        <Route path="post" element={<CompanyPost />} />
        <Route path="applicants" element={<CompanyApplicants />} />
        <Route path="chat" element={<CompanyChat />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}

