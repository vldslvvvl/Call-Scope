import React, { useState, useEffect } from "react";
import { useAuth } from "../../utils/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  AuthLayout,
  AuthTabSelector,
  LoginForm,
  RegistrationForm,
  PhoneInputStep,
  OTPInputStep,
  ForgotPasswordForm,
  TelegramAuthButton,
} from "../../components/auth";
import { loginWithTelegram, TelegramAuthData } from "../../services/demo/authService";
import { env } from "../../config/env";
import { logger } from "../../utils/logger";

type AuthMode = "login" | "register" | "forgot-password";

const Auth: React.FC = () => {
  const [mode, setMode] = useState<AuthMode>("login");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false);
  const [registrationStep, setRegistrationStep] = useState<1 | 2 | 3>(1);
  const [registrationData, setRegistrationData] = useState<{
    email: string;
    username: string;
    password: string;
    confirmPassword: string;
  } | null>(null);
  const [phoneNumber, setPhoneNumber] = useState<string>("");
  const { handleLogin, isLoggedIn } = useAuth();
  const navigate = useNavigate();

  // Логирование состояния при рендеринге
  useEffect(() => {
    // Если пользователь уже авторизован, перенаправляем его
    if (isLoggedIn) {
      const redirectPath = localStorage.getItem("redirectPath") || "/reports";
      localStorage.removeItem("redirectPath");
      navigate(redirectPath, { replace: true });
    }
  }, [isLoggedIn, navigate]);

  const handleLoginSubmit = async (username: string, password: string) => {
    setError(null);
    setIsLoading(true);

    try {
      await handleLogin({ username, password });
      // Навигация выполняется внутри handleLogin
    } catch (err) {
      logger.error("Ошибка авторизации:", { username, error: err });
      setError(
        "Ошибка аутентификации. Пожалуйста, проверьте имя пользователя и пароль."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegistrationSubmit = async (data: {
    email: string;
    username: string;
    password: string;
    confirmPassword: string;
  }) => {
    setError(null);
    setIsLoading(true);

    try {
      // Валидация на клиенте
      if (data.password !== data.confirmPassword) {
        setError("Пароли не совпадают");
        setIsLoading(false);
        return;
      }

      if (data.password.length < 8) {
        setError("Пароль должен содержать минимум 8 символов");
        setIsLoading(false);
        return;
      }

      // Сохраняем данные первого шага и переходим на второй шаг
      setRegistrationData(data);
      setRegistrationStep(2);
    } catch (err) {
      logger.error("Ошибка регистрации:", err);
      setError(
        "Ошибка регистрации. Пожалуйста, проверьте введенные данные."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhoneSubmit = async (phone: string) => {
    setError(null);
    setIsLoading(true);

    try {
      if (!registrationData) {
        setError("Ошибка: данные регистрации не найдены");
        setIsLoading(false);
        return;
      }

      // Валидация номера телефона
      const cleanPhone = phone.replace(/\D/g, "");
      if (cleanPhone.length < 10) {
        setError("Номер телефона должен содержать минимум 10 цифр");
        setIsLoading(false);
        return;
      }

      // TODO: Реализовать API для отправки OTP кода
      // await sendOTP({ ...registrationData, phone });

      // Пока заглушка
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Сохраняем номер телефона и переходим на третий шаг
      setPhoneNumber(phone);
      setRegistrationStep(3);
    } catch (err) {
      logger.error("Ошибка отправки OTP:", err);
      setError(
        "Ошибка отправки кода подтверждения. Пожалуйста, попробуйте снова."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleOTPSubmit = async (otp: string) => {
    setError(null);
    setIsLoading(true);

    try {
      if (!registrationData || !phoneNumber) {
        setError("Ошибка: данные регистрации не найдены");
        setIsLoading(false);
        return;
      }

      if (otp.length !== 6 || !/^\d{6}$/.test(otp)) {
        setError("Код должен содержать 6 цифр");
        setIsLoading(false);
        return;
      }

      // TODO: Реализовать API для регистрации с номером телефона и OTP
      // await registerUser({ ...registrationData, phone: phoneNumber, otp });

      // Пока заглушка
      await new Promise((resolve) => setTimeout(resolve, 1500));

      setMode("login");
      setRegistrationStep(1);
      setRegistrationData(null);
      setPhoneNumber("");
      setError("Регистрация пока не реализована. Используйте вход.");
    } catch (err) {
      logger.error("Ошибка регистрации:", err);
      setError(
        "Ошибка регистрации. Пожалуйста, попробуйте снова."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setError(null);

    try {
      if (!registrationData || !phoneNumber) {
        setError("Ошибка: данные регистрации не найдены");
        return;
      }

      // TODO: Реализовать API для повторной отправки OTP
      // await resendOTP({ ...registrationData, phone: phoneNumber });

      // Пока заглушка
      await new Promise((resolve) => setTimeout(resolve, 1000));
    } catch (err) {
      logger.error("Ошибка повторной отправки OTP:", err);
      setError(
        "Не удалось отправить код повторно. Пожалуйста, попробуйте снова."
      );
      throw err;
    }
  };

  const handleForgotPasswordSubmit = async (_email: string) => {
    setError(null);
    setIsLoading(true);
    setForgotPasswordSuccess(false);

    try {
      // TODO: Реализовать API для восстановления пароля
      // await requestPasswordReset(_email);

      // Пока заглушка
      await new Promise((resolve) => setTimeout(resolve, 1500));

      setForgotPasswordSuccess(true);
    } catch (err) {
      logger.error("Ошибка восстановления пароля:", err);
      setError(
        "Не удалось отправить инструкции. Проверьте правильность email."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleTabChange = (tab: "login" | "register") => {
    setMode(tab);
    setError(null);
    setForgotPasswordSuccess(false);
    setRegistrationStep(1);
    setRegistrationData(null);
    setPhoneNumber("");
  };

  const handleBackToLogin = () => {
    setMode("login");
    setError(null);
    setForgotPasswordSuccess(false);
  };

  const handleTelegramAuth = async (user: TelegramAuthData) => {
    setError(null);
    setIsLoading(true);

    try {
      await loginWithTelegram(user);

      // Загружаем данные пользователя и перенаправляем
      const redirectPath = localStorage.getItem("redirectPath") || "/reports";
      localStorage.removeItem("redirectPath");
      navigate(redirectPath, { replace: true });
    } catch (err) {
      logger.error("Ошибка авторизации через Telegram:", err);
      setError(
        "Ошибка авторизации через Telegram. Пожалуйста, попробуйте снова."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      {mode !== "forgot-password" && (
        <AuthTabSelector
          activeTab={mode as "login" | "register"}
          onTabChange={handleTabChange}
        />
      )}

      <div key={mode} className="animate-fadeIn">
        {mode === "login" && (
          <>
            <LoginForm
              onSubmit={handleLoginSubmit}
              onForgotPassword={() => setMode("forgot-password")}
              error={error}
              isLoading={isLoading}
            />
            
            {/* Разделитель */}
            <div className="px-[40px] py-[20px]">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#E5E7EB]"></div>
                </div>
                <div className="relative flex justify-center text-[14px]">
                  <span className="px-[12px] bg-white text-[#6B7280]">или</span>
                </div>
              </div>
            </div>

            {/* Кнопка Telegram */}
            <div className="px-[40px] pb-[40px]">
              <TelegramAuthButton
                botName={env.telegramBotName || "rechka_auth_bot"}
                onAuth={handleTelegramAuth}
                onError={(error) => setError(error)}
                isLoading={isLoading}
              />
            </div>
          </>
        )}

        {mode === "register" && (
          <>
            {registrationStep === 1 ? (
              <>
                <RegistrationForm
                  onSubmit={handleRegistrationSubmit}
                  error={error}
                  isLoading={isLoading}
                />
                
                {/* Разделитель */}
                <div className="px-[40px] py-[20px]">
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-[#E5E7EB]"></div>
                    </div>
                    <div className="relative flex justify-center text-[14px]">
                      <span className="px-[12px] bg-white text-[#6B7280]">или</span>
                    </div>
                  </div>
                </div>

                {/* Кнопка Telegram */}
                <div className="px-[40px] pb-[40px]">
                  <TelegramAuthButton
                    botName={env.telegramBotName || "rechka_auth_bot"}
                    onAuth={handleTelegramAuth}
                    onError={(error) => setError(error)}
                    isLoading={isLoading}
                  />
                </div>
              </>
            ) : registrationStep === 2 ? (
              <PhoneInputStep
                onBack={() => {
                  setRegistrationStep(1);
                  setError(null);
                }}
                onSubmit={handlePhoneSubmit}
                error={error}
                isLoading={isLoading}
              />
            ) : (
              <OTPInputStep
                phone={phoneNumber}
                onBack={() => {
                  setRegistrationStep(2);
                  setError(null);
                }}
                onSubmit={handleOTPSubmit}
                onResend={handleResendOTP}
                error={error}
                isLoading={isLoading}
              />
            )}
          </>
        )}

        {mode === "forgot-password" && (
          <ForgotPasswordForm
            onSubmit={handleForgotPasswordSubmit}
            onBack={handleBackToLogin}
            error={error}
            success={forgotPasswordSuccess}
            isLoading={isLoading}
          />
        )}
      </div>
    </AuthLayout>
  );
};

export default Auth;

