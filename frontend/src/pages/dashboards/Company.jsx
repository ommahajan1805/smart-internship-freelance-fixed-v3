import { Route, Routes } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import CompanyDashboardHome from "./company/Dashboard";
import CompanyProfile from "./company/Profile";
import CompanyListings from "./company/Listings";
import CompanyPost from "./company/Post";
import CompanyApplicants from "./company/Applicants";
import CompanyChat from "./company/Chat";
import Shortlists from "./company/Shortlists";
import TalentSearch from "./company/TalentSearch";
import RecruiterAssistant from "./company/RecruiterAssistant";
import Analytics from "./company/Analytics";
import Settings from "./student/Settings";

export default function CompanyDashboard() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <DashboardLayout
            title="Recruiter Hub"
            links={[
              { to: "/company", label: "Dashboard" },
              { to: "/company/post", label: "Post Opportunity" },
              { to: "/company/opportunities", label: "Opportunities" },
              { to: "/company/applications", label: "Applications" },
              { to: "/company/talent-search", label: "Talent Search" },
              { to: "/company/shortlists", label: "Shortlists" },
              { to: "/company/analytics", label: "Analytics" },
              { to: "/company/recruiter-ai", label: "AI Assistant" },
              { to: "/company/profile", label: "Company Profile" },
              { to: "/company/chat", label: "Messages" },
              { to: "/company/settings", label: "Settings" },
            ]}
          />
        }
      >
        <Route index element={<CompanyDashboardHome />} />
        <Route path="profile" element={<CompanyProfile />} />
        <Route path="opportunities" element={<CompanyListings />} />
        <Route path="listings" element={<CompanyListings />} />
        <Route path="post" element={<CompanyPost />} />
        <Route path="applications" element={<CompanyApplicants />} />
        <Route path="applicants" element={<CompanyApplicants />} />
        <Route path="talent-search" element={<TalentSearch />} />
        <Route path="shortlists" element={<Shortlists />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="recruiter-ai" element={<RecruiterAssistant />} />
        <Route path="chat" element={<CompanyChat />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}
