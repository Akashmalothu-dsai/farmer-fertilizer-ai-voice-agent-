import React, { useEffect, useState } from "react";
import { Layout, type PageKey } from "./components/Layout";
import { LoginView } from "./components/LoginView";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import { BookingsPage } from "./pages/BookingsPage";
import { CallHistoryPage } from "./pages/CallHistoryPage";
import { CropDeclarationsPage } from "./pages/CropDeclarationsPage";
import { DealersPage } from "./pages/DealersPage";
import { EligibilityPage } from "./pages/EligibilityPage";
import { FarmersPage } from "./pages/FarmersPage";
import { FertilizersPage } from "./pages/FertilizersPage";
import { InventoryPage } from "./pages/InventoryPage";
import { LandsPage } from "./pages/LandsPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { OverviewPage } from "./pages/OverviewPage";
import { SimulatorPage } from "./pages/SimulatorPage";
import { UsersRolesPage } from "./pages/UsersRolesPage";
import { api } from "./services/api";

const PAGE_ROLES: Partial<Record<PageKey, string[]>> = {
  farmers: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  lands: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  crops: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  eligibility: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  notifications: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  calls: ["SUPER_ADMIN", "DEPARTMENT_ADMIN", "OPERATOR"],
  users: ["SUPER_ADMIN", "DEPARTMENT_ADMIN"],
};

const AppShell: React.FC = () => {
  const { user, loading } = useAuth();
  const [page, setPage] = useState<PageKey>("simulator");
  const [modes, setModes] = useState<{
    telephony: string;
    voice: string;
    sms: string;
    otp: string;
  }>();

  useEffect(() => {
    if (user) {
      const allowed = PAGE_ROLES[page];
      if (allowed && !allowed.includes(user.role)) {
        setPage("overview");
      }
    }
  }, [user, page]);

  useEffect(() => {
    api
      .get<{ modes: { telephony: string; voice: string; sms: string; otp: string } }>(
        "/health"
      )
      .then((res) => setModes(res.modes))
      .catch(() => {});
  }, []);

  const renderPage = () => {
    if (page === "simulator") return <SimulatorPage />;
    if (loading) return <div className="text-sm text-slate-500">Checking session...</div>;
    if (!user) return <LoginView onGoSimulator={() => setPage("simulator")} />;

    switch (page) {
      case "overview":
        return <OverviewPage />;
      case "farmers":
        return <FarmersPage />;
      case "lands":
        return <LandsPage />;
      case "crops":
        return <CropDeclarationsPage />;
      case "eligibility":
        return <EligibilityPage />;
      case "fertilizers":
        return <FertilizersPage />;
      case "dealers":
        return <DealersPage />;
      case "inventory":
        return <InventoryPage />;
      case "bookings":
        return <BookingsPage />;
      case "notifications":
        return <NotificationsPage />;
      case "calls":
        return <CallHistoryPage />;
      case "users":
        return <UsersRolesPage />;
      default:
        return <SimulatorPage />;
    }
  };

  return (
    <Layout activePage={page} onNavigate={setPage} modes={modes}>
      {renderPage()}
    </Layout>
  );
};

export function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}

export default App;
