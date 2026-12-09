import React, { useEffect, useState } from "react";
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { Layout } from "./components/Layout";
import { LoginView } from "./components/LoginView";
import { PageTransitionLoader } from "./components/PageTransitionLoader";
import { SplashScreen } from "./components/SplashScreen";
import { Button, Card } from "./components/ui";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import { BookingsPage } from "./pages/BookingsPage";
import { CallHistoryPage } from "./pages/CallHistoryPage";
import { CropDeclarationsPage } from "./pages/CropDeclarationsPage";
import { DealersPage } from "./pages/DealersPage";
import { EligibilityPage } from "./pages/EligibilityPage";
import { FarmerCallPage } from "./pages/FarmerCallPage";
import { FarmerLanguagePage } from "./pages/FarmerLanguagePage";
import { FarmersPage } from "./pages/FarmersPage";
import { FertilizersPage } from "./pages/FertilizersPage";
import { InventoryPage } from "./pages/InventoryPage";
import { LandsPage } from "./pages/LandsPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { OverviewPage } from "./pages/OverviewPage";
import { RoleSelectPage } from "./pages/RoleSelectPage";
import { SimulatorPage } from "./pages/SimulatorPage";
import { UsersRolesPage } from "./pages/UsersRolesPage";
import type { RoleName } from "./types";

const RootLanding: React.FC<{
  showSplash: boolean;
  onSplashDone: () => void;
}> = ({ showSplash, onSplashDone }) => {
  const { clearJustLoggedOut } = useAuth();
  const [revealRole, setRevealRole] = useState(false);

  useEffect(() => {
    clearJustLoggedOut();
  }, [clearJustLoggedOut]);

  const handleDone = () => {
    setRevealRole(true);
    onSplashDone();
  };

  return (
    <>
      <RoleSelectPage animateReveal={revealRole} />
      {showSplash && <SplashScreen onDone={handleDone} />}
    </>
  );
};

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading, justLoggedOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="theme-admin min-h-dvh w-screen bg-bg text-ink p-6 flex items-center justify-center">
        <Card padding="lg" className="w-full max-w-md space-y-3">
          <div className="h-5 w-40 rounded bg-surface-2" />
          <div className="h-10 w-full rounded bg-surface-2" />
          <div className="h-10 w-2/3 rounded bg-surface-2" />
        </Card>
      </div>
    );
  }

  if (!user) {
    if (justLoggedOut) {
      return <Navigate to="/" replace />;
    }
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
};

const RequireRole: React.FC<{ allowed: RoleName[]; children: React.ReactNode }> = ({
  allowed,
  children,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user || !allowed.includes(user.role)) {
    return (
      <Card padding="lg" className="max-w-lg space-y-4">
        <div className="flex items-center gap-3 text-danger">
          <ShieldAlert className="w-6 h-6 shrink-0" aria-hidden="true" />
          <h2 className="font-display text-[20px] font-bold text-ink">
            No access for your role
          </h2>
        </div>
        <p className="text-[14px] text-ink-2">
          Your signed-in role ({user?.role || "Unknown"}) does not have permission to view this page.
        </p>
        <Button variant="primary" size="md" onClick={() => navigate("/admin/overview")}>
          Back to Overview
        </Button>
      </Card>
    );
  }

  return <>{children}</>;
};

const STAFF_ROLES: RoleName[] = ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"];
const ADMIN_ONLY_ROLES: RoleName[] = ["SUPER_ADMIN", "DEPARTMENT_ADMIN"];

export function App() {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <AuthProvider>
      <HashRouter>
        <PageTransitionLoader />
        <Routes>
          <Route
            path="/"
            element={
              <RootLanding
                showSplash={showSplash}
                onSplashDone={() => setShowSplash(false)}
              />
            }
          />
          <Route path="/farmer" element={<FarmerLanguagePage />} />
          <Route path="/farmer/call" element={<FarmerCallPage />} />
          <Route path="/admin/login" element={<LoginView />} />

          <Route
            path="/admin"
            element={
              <RequireAuth>
                <Layout />
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="/admin/overview" replace />} />
            <Route path="overview" element={<OverviewPage />} />
            <Route path="bookings" element={<BookingsPage />} />
            <Route path="dealers" element={<DealersPage />} />
            <Route path="inventory" element={<InventoryPage />} />
            <Route path="fertilizers" element={<FertilizersPage />} />
            <Route path="console" element={<SimulatorPage />} />
            <Route
              path="farmers"
              element={
                <RequireRole allowed={STAFF_ROLES}>
                  <FarmersPage />
                </RequireRole>
              }
            />
            <Route
              path="lands"
              element={
                <RequireRole allowed={STAFF_ROLES}>
                  <LandsPage />
                </RequireRole>
              }
            />
            <Route
              path="crops"
              element={
                <RequireRole allowed={STAFF_ROLES}>
                  <CropDeclarationsPage />
                </RequireRole>
              }
            />
            <Route
              path="eligibility"
              element={
                <RequireRole allowed={STAFF_ROLES}>
                  <EligibilityPage />
                </RequireRole>
              }
            />
            <Route
              path="notifications"
              element={
                <RequireRole allowed={STAFF_ROLES}>
                  <NotificationsPage />
                </RequireRole>
              }
            />
            <Route
              path="calls"
              element={
                <RequireRole allowed={STAFF_ROLES}>
                  <CallHistoryPage />
                </RequireRole>
              }
            />
            <Route
              path="users"
              element={
                <RequireRole allowed={ADMIN_ONLY_ROLES}>
                  <UsersRolesPage />
                </RequireRole>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
}

export default App;
