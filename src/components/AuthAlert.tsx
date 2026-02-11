import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface AuthAlertProps {
  message?: string;
  onClose?: () => void;
}

const AuthAlert: React.FC<AuthAlertProps> = ({ 
  message = 'Ваша сессия истекла. Пожалуйста, авторизуйтесь заново', 
  onClose 
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const navigate = useNavigate();
  
  // Автоматически скрываем через 20 секунд (увеличено с 10 секунд)
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      if (onClose) onClose();
    }, 20000);
    
    return () => clearTimeout(timer);
  }, [onClose]);
  
  const handleClose = () => {
    setIsVisible(false);
    if (onClose) onClose();
  };
  
  const handleLogin = () => {
    // Сохраняем текущий путь для возврата
    localStorage.setItem('redirectPath', window.location.pathname);
    
    // Скрываем модальное окно
    setIsVisible(false);
    if (onClose) onClose();
    
    // Перенаправляем на страницу авторизации
    navigate('/auth', { replace: true });
  };
  
  if (!isVisible) return null;
  
  return (
    <>
      {/* Затемняющий фон для всего экрана */}
      <div className="fixed inset-0 bg-black bg-opacity-50 z-40" />
      
      {/* Модальное окно в центре экрана */}
      <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 bg-white shadow-2xl rounded-lg p-6 max-w-md w-full">
        <div className="flex items-start">
          <div className="flex-shrink-0 text-red-500">
            <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div className="ml-4 flex-1">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Внимание!</h3>
            <p className="text-sm text-gray-700 mb-4">{message}</p>
            <div className="mt-4 flex">
              <button
                type="button"
                onClick={handleLogin}
                className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 w-full"
              >
                Войти
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="ml-3 inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
        <button
          onClick={handleClose}
          className="absolute top-2 right-2 text-gray-400 hover:text-gray-500 focus:outline-none"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </>
  );
};

export default AuthAlert; 