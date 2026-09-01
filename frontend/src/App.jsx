import { Navigate, Route, Routes } from "react-router-dom";
import HomePage from "./pages/Home";
import LoginPage from "./pages/Login";
import SignupPage from "./pages/Signup";
import PublicPortfolio from "./pages/PublicPortfolio";
import PublicCompanyProfile from "./pages/PublicCompanyProfile";
import StudentDashboard from "./pages/dashboards/Student";
import FreelancerDashboard from "./pages/dashboards/Freelancer";
import CompanyDashboard from "./pages/dashboards/Company";
import AdminDashboard from "./pages/dashboards/Admin";
import { useAuth } from "./state/auth";
import LoadingScreen from "./ui/LoadingScreen";
import CommandPalette from "./components/CommandPalette";

function Protected({ roles, children }) {
  const { booting, isAuthed, user } = useAuth();
  if (booting) return <LoadingScreen />;
  if (!isAuthed) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <>
      <CommandPalette />
      <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/portfolio/:userId" element={<PublicPortfolio />} />
      <Route path="/companies/:userId" element={<PublicCompanyProfile />} />

      <Route
        path="/student/*"
        element={
          <Protected roles={["student"]}>
            <StudentDashboard />
          </Protected>
        }
      />
      <Route
        path="/freelancer/*"
        element={
          <Protected roles={["freelancer"]}>
            <FreelancerDashboard />
          </Protected>
        }
      />
      <Route
        path="/company/*"
        element={
          <Protected roles={["company"]}>
            <CompanyDashboard />
          </Protected>
        }
      />
      <Route
        path="/admin/*"
        element={
          <Protected roles={["admin"]}>
            <AdminDashboard />
          </Protected>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
