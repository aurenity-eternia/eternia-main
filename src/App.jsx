import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import { roleRoutes } from "./routeConfig";

// Public & Auth Pages
import Landing from "./pages/LandingPage";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import InquiryPage from "./pages/InquiryPage";
import ChangePassword from "./pages/ChangePassword";
import ProfilePage from "./pages/ProfilePage";

// Role-Specific Dashboards
import UserDashboard from "./pages/UserDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import SpocDashboard from "./pages/SpocDashboard";
import MentorDashboard from "./pages/MentorDashboard";
import MentorClinicPage from "./pages/MentorClinicPage";
import PeerDashboard from "./pages/PeerDashboard";
import BlackboxDashboard from "./pages/BlackboxDashboard";
import HowItWorks from "./lanadingPage/component/HowItWorkPage";

function HomeRoute() {
  const { user, loading } = useAuth();
  if (loading) return <main className="center">Loading...</main>;

  // If logged in, redirect to their role's dashboard; otherwise show the Landing page
  if (user) {
    return <Navigate to={roleRoutes[user.role] || "/unauthorized"} replace />;
  }

  return <Landing />;
}

function RolePage({ role, element }) {
  return <ProtectedRoute roles={[role]}>{element}</ProtectedRoute>;
}

export default function App() {
  return (
    <Routes>
      {/* Public Landing & Auth Routes */}
      <Route path="/" element={<HomeRoute />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/inquiry" element={<InquiryPage />} />
      <Route
        path="/unauthorized"
        element={
          <main className="center">
            <h1>Access denied</h1>
            <p>You do not have permission to view this page.</p>
          </main>
        }
      />

      {/* Shared Authenticated Route (Any logged-in role) */}
      <Route
        path="/change-password"
        element={
          <ProtectedRoute>
            <ChangePassword />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      {/* Role-Specific Dashboards */}
      <Route path="/user/dashboard" element={<RolePage role="USER" element={<UserDashboard />} />} />
      <Route path="/admin/dashboard" element={<RolePage role="ADMIN" element={<AdminDashboard />} />} />
      <Route path="/spoc/dashboard" element={<RolePage role="SPOC" element={<SpocDashboard />} />} />
      <Route path="/mentor/dashboard" element={<RolePage role="MENTOR" element={<MentorDashboard />} />} />
      <Route path="/mentor/clinic" element={<RolePage role="MENTOR" element={<MentorClinicPage />} />} />
      <Route
        path="/peer/dashboard"
        element={
          <ProtectedRoute roles={["PEER_TO_PEER", "PEER"]}>
            <PeerDashboard />
          </ProtectedRoute>
        }
      />
      <Route path="/blackbox/dashboard" element={<RolePage role="BLACKBOX_MENTOR" element={<BlackboxDashboard />} />} />
      <Route path="/register" element={<Signup />} />
      <Route path="/how-it-works" element={<HowItWorks />} />

      {/* RBAC Feature Routes */}
      <Route
        path="/expert-connect"
        element={
          <ProtectedRoute roles={["USER", "MENTOR", "ADMIN"]}>
            <h1>Expert Connect</h1>
          </ProtectedRoute>
        }
      />
      <Route
        path="/peer-connect"
        element={
          <ProtectedRoute roles={["USER", "PEER_TO_PEER", "PEER", "ADMIN"]}>
            <h1>Peer Connect</h1>
          </ProtectedRoute>
        }
      />
      <Route
        path="/blackbox"
        element={
          <ProtectedRoute roles={["USER", "BLACKBOX_MENTOR", "ADMIN"]}>
            <h1>BlackBox</h1>
          </ProtectedRoute>
        }
      />
      <Route
        path="/sounds"
        element={
          <ProtectedRoute roles={["USER", "SPOC", "ADMIN"]}>
            <h1>Sounds</h1>
          </ProtectedRoute>
        }
      />
      {/* <Route
        path="/self-help"
        element={
          <ProtectedRoute roles={["USER", "SPOC", "ADMIN"]}>
            <h1>Self-Help</h1>
          </ProtectedRoute>
        }
      /> */}

      {/* Catch-all MUST remain at the bottom */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}