import { Route, Routes } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import DashboardHome from "./student/Dashboard";
import StudentProfile from "./student/Profile";
import Resumes from "./student/Resumes";
import ResumeEditor from "./student/ResumeEditor";
import AtsChecker from "./student/AtsChecker";
import CareerAssistant from "./student/CareerAssistant";
import StudentRecommended from "./student/Recommended";
import StudentSkillGap from "./student/SkillGap";
import StudentProjects from "./student/Projects";
import StudentAssessments from "./student/Assessments";
import StudentBookmarks from "./student/Bookmarks";
import StudentNotifications from "./student/Notifications";
import StudentChat from "./student/Chat";
import Settings from "./student/Settings";
import Applications from "./student/Applications";

export default function FreelancerDashboard() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <DashboardLayout
            title="Freelancer dashboard"
            links={[
              { to: "/freelancer", label: "Dashboard" },
              { to: "/freelancer/profile", label: "Profile" },
              { to: "/freelancer/resumes", label: "Resumes" },
              { to: "/freelancer/ats-checker", label: "ATS Checker" },
              { to: "/freelancer/career-assistant", label: "Career Assistant" },
              { to: "/freelancer/career-assistant?tab=interview", label: "Interview Prep" },
              { to: "/freelancer/recommended", label: "Recommended" },
              { to: "/freelancer/skill-gap", label: "Skill Gap" },
              { to: "/freelancer/projects", label: "Freelance projects" },
              { to: "/freelancer/applications", label: "Applications" },
              { to: "/freelancer/assessments", label: "Assessments" },
              { to: "/freelancer/bookmarks", label: "Saved" },
              { to: "/freelancer/notifications", label: "Notifications" },
              { to: "/freelancer/chat", label: "Chat" },
              { to: "/freelancer/settings", label: "Settings" },
            ]}
          />
        }
      >
        <Route index element={<DashboardHome />} />
        <Route path="profile" element={<StudentProfile />} />
        <Route path="resumes" element={<Resumes />} />
        <Route path="resumes/edit/:id" element={<ResumeEditor />} />
        <Route path="ats-checker" element={<AtsChecker />} />
        <Route path="career-assistant" element={<CareerAssistant />} />
        <Route path="recommended" element={<StudentRecommended />} />
        <Route path="skill-gap" element={<StudentSkillGap />} />
        <Route path="projects" element={<StudentProjects />} />
        <Route path="applications" element={<Applications />} />
        <Route path="assessments" element={<StudentAssessments />} />
        <Route path="bookmarks" element={<StudentBookmarks />} />
        <Route path="notifications" element={<StudentNotifications />} />
        <Route path="chat" element={<StudentChat />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}
