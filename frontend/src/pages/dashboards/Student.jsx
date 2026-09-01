import { Route, Routes } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import DashboardHome from "./student/Dashboard";
import StudentProfile from "./student/Profile";
import Resumes from "./student/Resumes";
import ResumeEditor from "./student/ResumeEditor";
import AtsChecker from "./student/AtsChecker";
import CareerAssistant from "./student/CareerAssistant";
import ProGate from "../../ui/ProGate";
import StudentRecommended from "./student/Recommended";
import StudentSkillGap from "./student/SkillGap";
import StudentInternships from "./student/Internships";
import StudentProjects from "./student/Projects";
import StudentAssessments from "./student/Assessments";
import StudentBookmarks from "./student/Bookmarks";
import StudentNotifications from "./student/Notifications";
import StudentChat from "./student/Chat";
import Settings from "./student/Settings";
import Applications from "./student/Applications";
import ProposalEditor from "./freelancer/ProposalEditor";

export default function StudentDashboard() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <DashboardLayout
            title="Student dashboard"
            links={[
              { to: "/student", label: "Dashboard" },
              { to: "/student/profile", label: "Profile" },
              { to: "/student/resumes", label: "Resumes" },
              { to: "/student/ats-checker", label: "ATS Checker" },
              { to: "/student/career-assistant", label: "Career Assistant" },
              { to: "/student/career-assistant?tab=interview", label: "Interview Prep" },
              { to: "/student/recommended", label: "Recommended" },
              { to: "/student/skill-gap", label: "Skill Gap" },
              { to: "/student/internships", label: "Internships" },
              { to: "/student/projects", label: "Freelance projects" },
              { to: "/student/applications", label: "Applications" },
              { to: "/student/assessments", label: "Assessments" },
              { to: "/student/bookmarks", label: "Saved" },
              { to: "/student/notifications", label: "Notifications" },
              { to: "/student/chat", label: "Chat" },
              { to: "/student/settings", label: "Settings" },
            ]}
          />
        }
      >
        <Route index element={<DashboardHome />} />
        <Route path="profile" element={<StudentProfile />} />
        <Route path="resumes" element={<Resumes />} />
        <Route path="resumes/edit/:id" element={<ResumeEditor />} />
        <Route path="ats-checker" element={<AtsChecker />} />
        <Route
          path="career-assistant"
          element={
            <ProGate feature="AI Career Assistant">
              <CareerAssistant />
            </ProGate>
          }
        />
        <Route path="recommended" element={<StudentRecommended />} />
        <Route
          path="skill-gap"
          element={
            <ProGate feature="Skill Gap Analyzer">
              <StudentSkillGap />
            </ProGate>
          }
        />
        <Route path="internships" element={<StudentInternships />} />
        <Route path="projects" element={<StudentProjects />} />
        <Route path="proposals/new/:projectId" element={<ProposalEditor />} />
        <Route path="proposals/edit/:bidId" element={<ProposalEditor />} />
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

