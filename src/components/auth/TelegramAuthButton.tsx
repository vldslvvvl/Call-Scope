import React, { useEffect, useState, useRef } from "react";
import { logger } from "../../utils/logger";

interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
}

interface TelegramAuthButtonProps {
  botName: string;
  onAuth: (user: TelegramUser) => void;
  onError?: (error: string) => void;
  isLoading?: boolean;
}

const TelegramAuthButton: React.FC<TelegramAuthButtonProps> = ({
  botName,
  onAuth,
  onError,
  isLoading = false,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [telegramData, setTelegramData] = useState<TelegramUser | null>(null);
  const widgetContainerRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  // Создаем глобальный callback и обработчик postMessage
  useEffect(() => {
    const callbackName = 'onTelegramAuth';
    
    // Создаем глобальную функцию для callback от Telegram
    (window as any)[callbackName] = (user: TelegramUser) => {
      setIsAuthenticating(false);
      setShowModal(false);
      onAuth(user);
    };

    // Обработчик postMessage для iframe виджета
    const handleMessage = (event: MessageEvent) => {
      // Проверяем что сообщение от Telegram
      if (event.origin === 'https://oauth.telegram.org') {
        // Парсим JSON если пришла строка
        let data: any;
        try {
          data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        } catch (e) {
          logger.error("Ошибка парсинга JSON:", e);
          return;
        }
        
        let userData: TelegramUser | null = null;

        // Формат 1: { event: 'auth_user', auth_data: {...} }
        if (data && data.event === 'auth_user') {
          userData = data.auth_data || data.user;
        }
        // Формат 2: { user: {...}, html: ... }
        else if (data && data.user) {
          userData = data.user;
        }
        // Формат 3: данные напрямую { id, first_name, hash, ... }
        else if (data && data.id && data.hash) {
          userData = data;
        }

        if (userData) {
          setIsAuthenticating(false);
          setTelegramData(userData);
          // НЕ закрываем модалку - показываем кнопку "Войти"
        }
      }
    };

    window.addEventListener('message', handleMessage);

    // Очищаем при размонтировании
    return () => {
      delete (window as any)[callbackName];
      window.removeEventListener('message', handleMessage);
    };
  }, [onAuth]);

  // Загружаем виджет когда модалка открывается
  useEffect(() => {
    if (showModal && widgetContainerRef.current) {
      // Очищаем контейнер
      widgetContainerRef.current.innerHTML = '';

      // Создаем скрипт виджета
      const script = document.createElement('script');
      script.src = 'https://telegram.org/js/telegram-widget.js?22';
      script.setAttribute('data-telegram-login', botName);
      script.setAttribute('data-size', 'large');
      script.setAttribute('data-onauth', 'onTelegramAuth');
      script.setAttribute('data-request-access', 'write');
      script.setAttribute('data-userpic', 'true');
      script.setAttribute('data-lang', 'ru');
      script.async = true;

      script.onerror = () => {
        logger.error("Ошибка загрузки Telegram виджета");
        setIsAuthenticating(false);
        setShowModal(false);
        if (onError) {
          onError("Не удалось загрузить виджет Telegram");
        }
      };

      script.onload = () => {
        setIsAuthenticating(false);
      };

      widgetContainerRef.current.appendChild(script);
    }
  }, [showModal, botName, onError]);

  const handleTelegramAuth = () => {
    if (isAuthenticating || isLoading) return;
    setIsAuthenticating(true);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setIsAuthenticating(false);
    setTelegramData(null);
  };

  const handleConfirmLogin = () => {
    if (telegramData) {
      setShowModal(false);
      onAuth(telegramData);
      setTelegramData(null);
    }
  };

  return (
    <>
      <button
        onClick={handleTelegramAuth}
        disabled={isAuthenticating || isLoading}
        className="w-full h-[38px] text-[14px] bg-[#0088cc] text-white font-semibold rounded-[8px] flex items-center justify-center gap-[8px] hover:bg-[#007ab8] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isAuthenticating || isLoading ? (
          <svg
            className="animate-spin h-5 w-5 text-white"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        ) : (
          <>
            {/* Иконка Telegram */}
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM16.64 8.8C16.49 10.38 15.84 14.22 15.51 15.99C15.37 16.74 15.09 16.99 14.83 17.02C14.25 17.07 13.81 16.64 13.25 16.27C12.37 15.69 11.87 15.33 11.02 14.77C10.03 14.12 10.67 13.76 11.24 13.18C11.39 13.03 13.95 10.7 14 10.49C14.0069 10.4582 14.006 10.4252 13.9973 10.3938C13.9886 10.3624 13.9724 10.3337 13.95 10.31C13.89 10.26 13.81 10.28 13.74 10.29C13.65 10.31 12.25 11.24 9.52 13.08C9.12 13.35 8.76 13.49 8.44 13.48C8.08 13.47 7.4 13.28 6.89 13.11C6.26 12.91 5.77 12.8 5.81 12.45C5.83 12.27 6.08 12.09 6.55 11.9C9.47 10.63 11.41 9.79 12.38 9.39C15.16 8.23 15.73 8.03 16.11 8.03C16.19 8.03 16.38 8.05 16.5 8.15C16.6 8.23 16.63 8.34 16.64 8.42C16.63 8.48 16.65 8.66 16.64 8.8Z"
                fill="currentColor"
              />
            </svg>
            <span>Войти через Telegram</span>
          </>
        )}
      </button>

      {/* Модальное окно с виджетом */}
      {showModal && (
        <div
          ref={modalRef}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[10000]"
          onClick={(e) => {
            if (e.target === modalRef.current) {
              handleCloseModal();
            }
          }}
        >
          <div className="bg-white rounded-[12px] p-[30px] shadow-xl relative max-w-[400px] w-[90%]">
            {/* Кнопка закрытия */}
            <button
              onClick={handleCloseModal}
              className="absolute top-[10px] right-[10px] w-[32px] h-[32px] flex items-center justify-center text-[28px] text-[#6B7280] hover:bg-[#F3F4F6] rounded-[4px] transition-colors border-none bg-transparent cursor-pointer"
            >
              ×
            </button>

            {/* Заголовок */}
            <h3 className="text-[20px] font-semibold text-[#415170] text-center mb-[20px] mt-0">
              Авторизация через Telegram
            </h3>

            {/* Описание */}
            {!telegramData ? (
              <p className="text-[14px] text-[#6B7280] text-center mb-[20px]">
                Нажмите на кнопку ниже для авторизации
              </p>
            ) : (
              <div className="text-center mb-[20px]">
                <p className="text-[14px] text-[#6B7280] mb-[10px]">
                  Авторизация успешна!
                </p>
                <p className="text-[16px] font-semibold text-[#415170]">
                  {telegramData.first_name} {telegramData.last_name}
                </p>
                {telegramData.username && (
                  <p className="text-[14px] text-[#6B7280]">
                    @{telegramData.username}
                  </p>
                )}
              </div>
            )}

            {/* Контейнер для виджета (скрываем если данные получены) */}
            {!telegramData && (
              <div 
                ref={widgetContainerRef} 
                className="flex justify-center items-center min-h-[40px]"
              />
            )}

            {/* Индикатор загрузки */}
            {isAuthenticating && !telegramData && (
              <div className="flex justify-center mt-[10px]">
                <svg
                  className="animate-spin h-6 w-6 text-[#0088cc]"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
              </div>
            )}

            {/* Кнопка "Войти" когда данные получены */}
            {telegramData && (
              <button
                onClick={handleConfirmLogin}
                disabled={isLoading}
                className="w-full h-[38px] text-[14px] bg-[#0177FB] text-white font-semibold rounded-[8px] flex items-center justify-center hover:bg-[#0165D9] transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-[10px]"
              >
                {isLoading ? (
                  <svg
                    className="animate-spin h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                ) : (
                  "Войти"
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default TelegramAuthButton;

