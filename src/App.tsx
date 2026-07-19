import { Routes, Route, Navigate, useLocation } from "react-router-dom";

import { AppProvider } from "./context/AppContext";
import { useApp } from './context/AppContext';

import { AppLayout } from "./components/layout/AppLayout";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";

import { AuthPage } from "./pages/AuthPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { SetPasswordPage } from "./pages/SetPasswordPage";
import { ProfilePage } from "./pages/ProfilePage";

import { Dashboard } from "./pages/Dashboard";
import { ShipmentsPage } from "./pages/ShipmentsPage";
import { ShipmentDetailPage } from "./pages/ShipmentDetailPage";
import { AgentsPage } from "./pages/AgentsPage";
import { TrackingPage } from "./pages/TrackingPage";
import { InvoicesPage } from "./pages/InvoicesPage";
import { ReportsPage } from "./pages/ReportsPage";
import { UsersPage } from "./pages/UsersPage";
import { NotificationsPage } from "./pages/NotificationsPage";

function ProtectedApp() {
  const { session, currentUser, authLoading } = useApp();
  const location = useLocation();

  const publicPages = [
    "/login",
    "/forgot-password",
    "/set-password",
    "/reset-password",
  ];

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500">
            Loading SwiftShip...
          </p>
        </div>
      </div>
    );
  }

  if (
    publicPages.includes(location.pathname) &&
    (location.pathname === "/set-password" ||
      location.pathname === "/reset-password")
  ) {
    return (
      <Routes>
        <Route path="/set-password" element={<SetPasswordPage />} />
        <Route path="/reset-password" element={<SetPasswordPage />} />
      </Routes>
    );
  }

  if (!session || !currentUser) {
    return <Navigate to="/login" replace />;
  }

  return (
    <AppLayout>
      <Routes>

        <Route path="/" element={<Dashboard />} />

        <Route path="/shipments" element={<ShipmentsPage />} />

        <Route
          path="/shipments/:id"
          element={<ShipmentDetailPage />}
        />

        <Route path="/agents" element={<AgentsPage />} />

        <Route path="/tracking" element={<TrackingPage />} />

        <Route path="/profile" element={<ProfilePage />} />

        <Route
          path="/invoices"
          element={
            <ProtectedRoute roles={["admin", "accountant"]}>
              <InvoicesPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports"
          element={
            <ProtectedRoute roles={["admin", "manager"]}>
              <ReportsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/users"
          element={
            <ProtectedRoute roles={["admin"]}>
              <UsersPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/notifications"
          element={<NotificationsPage />}
        />

        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </AppLayout>
  );
}

function PublicRoutes() {
  return (
    <Routes>

      <Route path="/login" element={<AuthPage />} />

      <Route
        path="/forgot-password"
        element={<ForgotPasswordPage />}
      />

      <Route
        path="/set-password"
        element={<SetPasswordPage />}
      />

      <Route
        path="/reset-password"
        element={<SetPasswordPage />}
      />

      <Route path="/*" element={<ProtectedApp />} />

    </Routes>
  );
}

export default function App() {
  return (
    <AppProvider>
      <PublicRoutes />
    </AppProvider>
  );
}