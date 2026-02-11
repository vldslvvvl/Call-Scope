import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";

interface AdminProtectedRouteProps {
  children: React.ReactNode;
}

/**
 * Защищенный маршрут для администраторов
 * Проверяет, что пользователь имеет права админа (только is_admin=true)
 */
const AdminProtectedRoute: React.FC<AdminProtectedRouteProps> = ({ children }) => {
  const { isLoggedIn, userData, isLoadingUserData } = useAuth();
  const location = useLocation();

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

  // Проверяем права доступа - ТОЛЬКО пользователи с is_admin = true
  const isAdmin = userData.is_admin === true;

  if (!isAdmin) {
    // Если нет прав администратора, перенаправляем на стартовую страницу
    return <Navigate to="/reports" replace />;
  }

  return <>{children}</>;
};

export default AdminProtectedRoute;

