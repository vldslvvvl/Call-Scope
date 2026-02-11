import React from "react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { logger } from "./logger";

interface CompanyAdminProtectedRouteProps {
  children: React.ReactNode;
}

/**
 * Защищенный маршрут для администраторов компании
 * Проверяет, что пользователь имеет права админа компании ИЛИ суперадмина
 * Обычные админы компаний могут видеть только свою компанию
 * Суперадмины могут видеть любые компании
 */
const CompanyAdminProtectedRoute: React.FC<CompanyAdminProtectedRouteProps> = ({ children }) => {
  const { isLoggedIn, userData, isLoadingUserData } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  // Если не авторизован, сохраняем текущий путь и перенаправляем на страницу авторизации
  if (!isLoggedIn) {
    localStorage.setItem("redirectPath", location.pathname);
    return <Navigate to="/auth" replace />;
  }

  // Ждем загрузки данных пользователя
  if (isLoadingUserData || !userData) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          <p className="mt-4 text-gray-600">Загрузка...</p>
        </div>
      </div>
    );
  }

  // Проверяем права доступа - суперадмин ИЛИ админ компании
  const isSuperAdmin = userData.is_admin === true;
  const isCompanyAdmin = userData.company_role === "admin";

  if (!isSuperAdmin && !isCompanyAdmin) {
    // Если нет прав администратора компании, перенаправляем на стартовую страницу
    return <Navigate to="/reports" replace />;
  }

  // Если пользователь НЕ суперадмин, проверяем что он смотрит только свою компанию
  if (!isSuperAdmin && isCompanyAdmin) {
    const companyIdFromUrl = searchParams.get("company_id");
    const userCompanyId = userData.company_id;

    // Если в URL указан company_id и он не совпадает с компанией пользователя - запрещаем доступ
    if (companyIdFromUrl && parseInt(companyIdFromUrl, 10) !== userCompanyId) {
      logger.warn(
        `[CompanyAdminProtectedRoute] Админ компании ${userCompanyId} пытается получить доступ к компании ${companyIdFromUrl}. Доступ запрещен.`
      );
      return <Navigate to="/reports" replace />;
    }
  }

  return <>{children}</>;
};

export default CompanyAdminProtectedRoute;
