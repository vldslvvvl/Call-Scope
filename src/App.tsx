import { Routes, Route, Navigate } from "react-router-dom";
import SalesReport from "./pages/Reports/Reports";
import IntegrationSettings from "./pages/IntegrationSettings";
import Auth from "./pages/Auth/Auth";
import ProtectedRoute from "./utils/ProtectedRoute";
import CompanyAdminProtectedRoute from "./utils/CompanyAdminProtectedRoute";
import { useAuth } from "./utils/AuthContext";
import { AdminCompanyProvider } from "./utils/AdminCompanyContext";
import ReportPage from "./pages/Reports/ReportPage";
import Profile from "./pages/profile/Profile";
import PartnerProfile from "./pages/profile/PartnerProfile";
import { DashboardsPage, DashboardViewPage } from "./pages/Dashboards";
import Integrations from "./pages/Integrations/Integrations";
import { CompanyProfile } from "./pages/CompanyProfile";
import SummarizationPage from "./pages/Summarization";
import { HelpDrawerProvider } from "./components/help/HelpDrawerContext";
import HelpDrawer from "./components/help/HelpDrawer";

// Dev-only: prototype page (files gitignored, only available locally)
// В демо-режиме отключено

function App() {
  const { isLoggedIn } = useAuth();

  return (
    <HelpDrawerProvider>
      <AdminCompanyProvider>
      <Routes>
      {/* Публичные маршруты */}
      <Route
        path="/auth"
        element={(() => {
          // Если пользователь авторизован и есть redirectPath, отправляем на сохраненный путь
          if (isLoggedIn && localStorage.getItem("redirectPath")) {
            const redirectPath =
              localStorage.getItem("redirectPath") || "/reports";
            localStorage.removeItem("redirectPath");
            return <Navigate to={redirectPath} replace />;
          }
          // Если пользователь авторизован и нет redirectPath, отправляем на reports
          else if (isLoggedIn) {
            return <Navigate to="/reports" replace />;
          }
          // Иначе отображаем страницу авторизации
          else {
            return <Auth />;
          }
        })()}
      />
      
      {/* Редирект старого /login на новый /auth */}
      <Route path="/login" element={<Navigate to="/auth" replace />} />

      {/* Защищенные маршруты */}
      <Route path="/" element={<Navigate to="/reports" replace />} />
      <Route
        path="/reports"
        element={
          <ProtectedRoute>
            <SalesReport />
          </ProtectedRoute>
        }
      />
      <Route
        path="/chart"
        element={<Navigate to="/dashboards" replace />}
      />
      <Route
        path="/dashboards"
        element={
          <ProtectedRoute>
            <DashboardsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboards/:dashboardId"
        element={
          <ProtectedRoute>
            <DashboardViewPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/summarization"
        element={
          <ProtectedRoute>
            <SummarizationPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/integrations"
        element={
          <ProtectedRoute>
            <Integrations />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/partner-profile"
        element={
          <ProtectedRoute>
            <PartnerProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/integrations/:integrationId"
        element={
          <ProtectedRoute>
            <IntegrationSettings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reports/:reportId"
        element={
          <ProtectedRoute>
            <ReportPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/company/*"
        element={
          <CompanyAdminProtectedRoute>
            <CompanyProfile />
          </CompanyAdminProtectedRoute>
        }
      />
      {/* Prototype page отключен в демо-режиме */}

      {/* Обработка несуществующих маршрутов */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <HelpDrawer />
      </AdminCompanyProvider>
    </HelpDrawerProvider>
  );
}

export default App;
