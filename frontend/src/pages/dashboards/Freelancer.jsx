import { Route, Routes } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import FreelancerDashboardHome from "./freelancer/Dashboard";
import FreelancerProposals from "./freelancer/Proposals";
import ProposalEditor from "./freelancer/ProposalEditor";
import FreelancerContracts from "./freelancer/Contracts";
import FreelancerPortfolio from "./freelancer/Portfolio";
import FreelancerEarnings from "./freelancer/Earnings";
import FreelancerAssistant from "./freelancer/FreelancerAssistant";
import ProGate from "../../ui/ProGate";
import StudentProfile from "./student/Profile";
import Resumes from "./student/Resumes";
import ResumeEditor from "./student/ResumeEditor";
import AtsChecker from "./student/AtsChecker";
import StudentSkillGap from "./student/SkillGap";
import StudentProjects from "./student/Projects";
import StudentNotifications from "./student/Notifications";
import StudentChat from "./student/Chat";
import Settings from "./student/Settings";
import StudentAssessments from "./student/Assessments";

export default function FreelancerDashboard() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <DashboardLayout
            title="Freelancer Hub"
            links={[
              { to: "/freelancer", label: "Dashboard" },
              { to: "/freelancer/projects", label: "Find Projects" },
              { to: "/freelancer/proposals", label: "My Proposals" },
              { to: "/freelancer/contracts", label: "My Contracts" },
              { to: "/freelancer/portfolio", label: "Portfolio" },
              { to: "/freelancer/earnings", label: "Earnings" },
              { to: "/freelancer/skill-gap", label: "Skills" },
              { to: "/freelancer/assessments", label: "Quizzes" },
              { to: "/freelancer/profile", label: "Profile" },
              { to: "/freelancer/resumes", label: "Resumes" },
              { to: "/freelancer/ats-checker", label: "ATS Checker" },
              { to: "/freelancer/career-assistant", label: "AI Freelancer Assistant" },
              { to: "/freelancer/chat", label: "Messages" },
              { to: "/freelancer/notifications", label: "Notifications" },
              { to: "/freelancer/settings", label: "Settings" },
            ]}
          />
        }
      >
        <Route index element={<FreelancerDashboardHome />} />
        <Route path="projects" element={<StudentProjects />} />
        <Route path="proposals" element={<FreelancerProposals />} />
        <Route path="proposals/new/:projectId" element={<ProposalEditor />} />
        <Route path="proposals/edit/:bidId" element={<ProposalEditor />} />
        <Route path="contracts" element={<FreelancerContracts />} />
        <Route path="portfolio" element={<FreelancerPortfolio />} />
        <Route path="earnings" element={<FreelancerEarnings />} />
        <Route
          path="skill-gap"
          element={
            <ProGate feature="Skill Gap Analyzer">
              <StudentSkillGap />
            </ProGate>
          }
        />
        <Route path="profile" element={<StudentProfile />} />
        <Route path="resumes" element={<Resumes />} />
        <Route path="resumes/edit/:id" element={<ResumeEditor />} />
        <Route path="ats-checker" element={<AtsChecker />} />
        <Route
          path="career-assistant"
          element={
            <ProGate feature="AI Freelancer Assistant">
              <FreelancerAssistant />
            </ProGate>
          }
        />
        <Route path="assessments" element={<StudentAssessments />} />
        <Route path="chat" element={<StudentChat />} />
        <Route path="notifications" element={<StudentNotifications />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}
