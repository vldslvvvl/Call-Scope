import React, { useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';
import { setAuthErrorHandler } from '../services/apiClient';

interface ApiErrorHandlerProps {
  children: React.ReactNode;
}

/**
 * Компонент для связи обработчика ошибок API с AuthContext
 */
const ApiErrorHandler: React.FC<ApiErrorHandlerProps> = ({ children }) => {
  const { showAuthAlert } = useAuth();
  const showAuthAlertRef = useRef(showAuthAlert);
  
  // Обновляем ref при изменении showAuthAlert
  useEffect(() => {
    showAuthAlertRef.current = showAuthAlert;
  }, [showAuthAlert]);
  
  useEffect(() => {
    // Создаем стабильный обработчик, который всегда использует актуальную версию showAuthAlert
    const stableHandler = (message?: string) => {
      // Используем ref для доступа к актуальной функции
      if (showAuthAlertRef.current) {
        showAuthAlertRef.current(message);
      }
    };
    
    // Установка обработчика ошибок авторизации
    setAuthErrorHandler(stableHandler);
    
    // Не очищаем обработчик при размонтировании, чтобы избежать race conditions
    // с асинхронными API запросами
  }, []);
  
  return <>{children}</>;
};

export default ApiErrorHandler; 