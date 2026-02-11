import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
} from "react";
import {
  isAuthenticated,
  logout,
  login as authLogin,
} from "../services/demo/authService";
import { fetchUserData, type UserData } from "../services/demo/userService";
import { useNavigate, useLocation } from "react-router-dom";
import AuthAlert from "../components/AuthAlert";
import { clearCachedCompanies } from "../components/company/CompanySection";
import ApiErrorHandler from "./ApiErrorHandler";
import { logger } from './logger';

interface LoginCredentials {
  username: string;
  password: string;
}

interface AuthContextType {
  isLoggedIn: boolean;
  userData: UserData | null;
  isLoadingUserData: boolean;
  handleLogout: () => void;
  handleLogin: (credentials: LoginCredentials) => Promise<void>;
  loadUserData: (forceReload?: boolean) => Promise<void>;
  refreshUserData: () => Promise<void>;
  showAuthAlert: (message?: string) => void;
  hideAuthAlert: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Интервал проверки токена в миллисекундах (1 минута)
const TOKEN_CHECK_INTERVAL = 60 * 1000;

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(isAuthenticated());
  const [userData, setUserData] = useState<UserData | null>(null);
  const [isDataLoaded, setIsDataLoaded] = useState<boolean>(false);
  const [isLoadingUserData, setIsLoadingUserData] = useState<boolean>(false);
  const [showAlert, setShowAlert] = useState<boolean>(false);
  const [alertMessage, setAlertMessage] = useState<string>("");
  const navigate = useNavigate();
  const location = useLocation();
  
  // В демо-режиме эти переменные не используются, но оставляем для совместимости
  // const [consecutiveErrors, setConsecutiveErrors] = useState<number>(0);
  // const [isBlocked, setIsBlocked] = useState<boolean>(false);
  // const MAX_CONSECUTIVE_ERRORS = 3;

  // Функция для отображения уведомления о необходимости авторизации
  const showAuthAlert = (message?: string) => {
    setAlertMessage(
      message || "Ваша сессия истекла. Пожалуйста, авторизуйтесь заново"
    );
    setShowAlert(true);

    // Также устанавливаем состояние авторизации в false
    setIsLoggedIn(false);
    setUserData(null);
    setIsDataLoaded(false);
    setIsLoadingUserData(false);
  };

  // Функция для скрытия уведомления
  const hideAuthAlert = () => {
    setShowAlert(false);
  };

  // Функция проверки состояния авторизации
  const checkAuthStatus = useCallback(() => {
    const authenticated = isAuthenticated();

    // Если пользователь был авторизован, но токен уже недействителен
    if (isLoggedIn && !authenticated) {
      // Очищаем данные авторизации
      logout();
      setIsLoggedIn(false);
      setUserData(null);
      setIsDataLoaded(false);
      setIsLoadingUserData(false);

      // Очищаем кэш компаний при истечении сессии
      clearCachedCompanies();

      // Если пользователь не на странице авторизации, показываем уведомление
      if (!location.pathname.includes("/auth")) {
        // Сохраняем текущий путь для возврата
        localStorage.setItem("redirectPath", location.pathname);

        // Показываем уведомление
        showAuthAlert("Ваша сессия истекла. Пожалуйста, авторизуйтесь заново");

        // Перенаправляем на страницу авторизации
        navigate("/auth", { replace: true });
      }
    } else if (isLoggedIn && authenticated) {
      // Если токен действителен, можем выполнить дополнительную проверку его валидности
      // путем отправки тестового запроса к API (функция пинга)
      pingAuthStatus();
    }
  }, [isLoggedIn, location.pathname, navigate]);

  // Функция пинга для проверки валидности токена (в демо-режиме упрощена)
  const pingAuthStatus = useCallback(async () => {
    // В демо-режиме просто проверяем наличие токена
    if (!isAuthenticated()) {
      logout();
      setIsLoggedIn(false);
      setUserData(null);
      setIsDataLoaded(false);
      setIsLoadingUserData(false);
      
      if (!location.pathname.includes("/auth")) {
        localStorage.setItem("redirectPath", location.pathname);
        showAuthAlert("Ваша сессия истекла. Пожалуйста, авторизуйтесь заново");
        navigate("/auth", { replace: true });
      }
    }
  }, [location.pathname, navigate]);

  // Функция для загрузки данных пользователя (в демо-режиме упрощена)
  const loadUserData = useCallback(
    async (forceReload = false) => {
      if (isLoggedIn && (!isDataLoaded || forceReload)) {
        try {
          setIsLoadingUserData(true);
          if (!forceReload) {
            setIsDataLoaded(true);
          }
          const data = await fetchUserData();
          setUserData(data);

          if (forceReload) {
            setIsDataLoaded(true);
          }
        } catch (error) {
          logger.error("Не удалось загрузить данные пользователя:", error);
          // В демо-режиме просто показываем ошибку, но не блокируем
          setIsDataLoaded(true);
        } finally {
          setIsLoadingUserData(false);
        }
      }
    },
    [isLoggedIn, isDataLoaded]
  );

  // Функция для принудительного обновления данных пользователя
  const refreshUserData = useCallback(async () => {
    await loadUserData(true);
  }, [loadUserData]);

  // Проверяем состояние авторизации при каждом изменении пути
  useEffect(() => {
    const authenticated = isAuthenticated();

    // Если состояние авторизации изменилось, обновляем его
    if (isLoggedIn !== authenticated) {
      setIsLoggedIn(authenticated);
    }

    // Если это не страница авторизации, и пользователь не авторизован
    if (!location.pathname.includes("/auth") && !authenticated) {
      // Сохраняем текущий путь для возврата
      localStorage.setItem("redirectPath", location.pathname);

      // Если текущее состояние isLoggedIn было true, значит сессия истекла
      if (isLoggedIn) {
        showAuthAlert("Ваша сессия истекла. Пожалуйста, авторизуйтесь заново");
      }

      navigate("/auth", { replace: true });
    }
  }, [location, navigate, isLoggedIn]);

  // Настраиваем периодическую проверку токена
  useEffect(() => {
    // Установка интервала проверки
    const intervalId = setInterval(() => {
      checkAuthStatus();
    }, TOKEN_CHECK_INTERVAL);

    // Очистка интервала при размонтировании компонента
    return () => {
      clearInterval(intervalId);
    };
  }, [checkAuthStatus]);

  // Первоначальная загрузка данных пользователя
  useEffect(() => {
    // Загружаем данные пользователя при инициализации, если пользователь авторизован и данные еще не загружены
    if (isLoggedIn && !isDataLoaded) {
      loadUserData();
    }
  }, [isLoggedIn, isDataLoaded, loadUserData]);

  const handleLogin = async (credentials: LoginCredentials) => {
    try {
      await authLogin(credentials);
      setIsLoggedIn(true);
      
      // В демо-режиме защита от ошибок не нужна
      setIsDataLoaded(false);

      // Загружаем данные пользователя после успешной авторизации
      await loadUserData();

      // Проверяем, есть ли сохраненный путь для перенаправления
      const redirectPath = localStorage.getItem("redirectPath");

      if (redirectPath) {
        localStorage.removeItem("redirectPath");
        navigate(redirectPath);
      } else {
        navigate("/reports");
      }
    } catch (error) {
      logger.error("Ошибка при авторизации:", error);
      throw error;
    }
  };

  const handleLogout = () => {
    logout();
    setIsLoggedIn(false);
    setUserData(null);
    setIsDataLoaded(false); // Сбрасываем флаг загрузки данных
    setIsLoadingUserData(false); // Сбрасываем индикатор загрузки

    // Очищаем кэш компаний при логауте
    clearCachedCompanies();

    // Очищаем сохраненные данные компании
    localStorage.removeItem("selectedCompanyId");
    localStorage.removeItem("selectedCompanyData");
    
    // Очищаем флаги навигации
    sessionStorage.removeItem("navigatingToReport");

    // Очищаем сохраненный путь
    localStorage.removeItem("redirectPath");
    navigate("/auth");
  };

  return (
    <AuthContext.Provider
      value={{
        isLoggedIn,
        userData,
        isLoadingUserData,
        handleLogout,
        handleLogin,
        loadUserData,
        refreshUserData,
        showAuthAlert,
        hideAuthAlert,
      }}
    >
      <ApiErrorHandler>
        {children}
      </ApiErrorHandler>
      {showAlert && (
        <AuthAlert message={alertMessage} onClose={hideAuthAlert} />
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
