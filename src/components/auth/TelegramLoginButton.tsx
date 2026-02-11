import React, { useEffect, useRef } from "react";

interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
}

interface TelegramLoginButtonProps {
  botName: string; // Имя вашего бота (без @)
  onAuth: (user: TelegramUser) => void;
  buttonSize?: "large" | "medium" | "small";
  cornerRadius?: number;
  requestAccess?: boolean;
  lang?: string;
}

declare global {
  interface Window {
    TelegramLoginWidget?: {
      dataOnauth?: (user: TelegramUser) => void;
    };
  }
}

const TelegramLoginButton: React.FC<TelegramLoginButtonProps> = ({
  botName,
  onAuth,
  buttonSize = "large",
  cornerRadius = 8,
  requestAccess = true,
  lang = "ru",
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onAuth);

  // Обновляем ref при изменении callback
  useEffect(() => {
    callbackRef.current = onAuth;
  }, [onAuth]);

  useEffect(() => {
    // Проверяем, загружен ли уже скрипт
    const existingScript = document.getElementById("telegram-login-script");

    if (!existingScript) {
      // Создаем глобальную функцию для callback
      const callbackFunctionName = `onTelegramAuth_${Date.now()}`;
      (window as any)[callbackFunctionName] = (user: TelegramUser) => {
        callbackRef.current(user);
      };

      // Создаем скрипт Telegram Widget
      const script = document.createElement("script");
      script.id = "telegram-login-script";
      script.src = "https://telegram.org/js/telegram-widget.js?22";
      script.setAttribute("data-telegram-login", botName);
      script.setAttribute("data-size", buttonSize);
      script.setAttribute("data-radius", cornerRadius.toString());
      script.setAttribute("data-request-access", requestAccess ? "write" : "read");
      script.setAttribute("data-userpic", "true");
      script.setAttribute("data-lang", lang);
      script.setAttribute("data-onauth", callbackFunctionName);
      script.async = true;

      if (containerRef.current) {
        containerRef.current.appendChild(script);
      }

      return () => {
        // Очищаем при размонтировании
        if (containerRef.current && script.parentNode === containerRef.current) {
          containerRef.current.removeChild(script);
        }
        delete (window as any)[callbackFunctionName];
      };
    }
  }, [botName, buttonSize, cornerRadius, requestAccess, lang]);

  return (
    <div
      ref={containerRef}
      className="flex justify-center items-center my-4"
      style={{ minHeight: "40px" }}
    />
  );
};

export default TelegramLoginButton;

