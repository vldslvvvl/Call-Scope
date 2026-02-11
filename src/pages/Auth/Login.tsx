import React, { useState, useEffect } from "react";
import { useAuth } from "../../utils/AuthContext";
import { useNavigate } from "react-router-dom";
import eyeOpenIcon from "../../assets/icons/eye-open.svg";
import eyeCloseIcon from "../../assets/icons/eye-close.svg";
import logoFull from "../../assets/Rechka_AI_logo.svg";
import { logger } from "../../utils/logger";

const Login: React.FC = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { handleLogin, isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  // Логирование состояния при рендеринге
  useEffect(() => {
    // Если пользователь уже авторизован, перенаправляем его
    if (isLoggedIn) {
      const redirectPath = localStorage.getItem("redirectPath") || "/reports";
      localStorage.removeItem("redirectPath");
      navigate(redirectPath, { replace: true });
    }
  }, [isLoggedIn, navigate]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      await handleLogin({ username, password });
      // Навигация выполняется внутри handleLogin
    } catch (err) {
      // Логирование неуспешного входа
      logger.error("Ошибка авторизации:", { username, error: err });
      setError(
        "Ошибка аутентификации. Пожалуйста, проверьте имя пользователя и пароль."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#f9f9f9]">
      <div className="w-[400px] bg-white p-[30px] rounded-[12px] shadow-lg">
        <div className="flex justify-center mb-[20px]">
          <img
            src={logoFull}
            alt="Речка.AI"
            className="max-w-full h-auto"
            style={{ maxHeight: "60px" }}
          />
        </div>
        <h1 className="text-[24px] text-[#415170] font-semibold mb-[20px] text-center font-['Montserrat']">
          Вход в Речка.AI
        </h1>

        {error && (
          <div className="bg-red-100 text-red-700 p-[10px] rounded-[8px] mb-[15px] text-[14px]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-[15px]">
            <label
              htmlFor="username"
              className="block text-[14px] text-[#415170] font-medium mb-[5px] font-['Montserrat']"
            >
              ID пользователя
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full h-[40px] border border-[#EBEDF1] rounded-[8px] px-[15px] outline-none focus:border-[#0177FB]"
              placeholder="Введите ID пользователя"
              required
            />
          </div>

          <div className="mb-[20px] relative">
            <label
              htmlFor="password"
              className="block text-[14px] text-[#415170] font-medium mb-[5px] font-['Montserrat']"
            >
              Пароль
            </label>
            <div className="relative">
              <input
                id="password"
                type={isPasswordVisible ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-[40px] border border-[#EBEDF1] rounded-[8px] px-[15px] outline-none focus:border-[#0177FB] pr-[40px]"
                placeholder="Введите пароль"
                required
              />
              <button
                type="button"
                onClick={() => setIsPasswordVisible(!isPasswordVisible)}
                className="absolute right-[10px] top-1/2 transform -translate-y-1/2 flex items-center justify-center w-[20px] h-[20px]"
              >
                <img
                  src={isPasswordVisible ? eyeOpenIcon : eyeCloseIcon}
                  alt={isPasswordVisible ? "Скрыть пароль" : "Показать пароль"}
                  className="w-[20px] h-[20px]"
                  style={{
                    filter:
                      "invert(29%) sepia(15%) saturate(780%) hue-rotate(179deg) brightness(91%) contrast(88%)",
                  }}
                />
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-[40px] bg-[#0177FB] text-white font-medium rounded-[8px] flex items-center justify-center"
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
        </form>
      </div>
    </div>
  );
};

export default Login;
