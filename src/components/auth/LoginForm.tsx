import React, { useState } from "react";
import { PasswordInput } from "../ui";

interface LoginFormProps {
  onSubmit: (username: string, password: string) => Promise<void>;
  onForgotPassword: () => void;
  error?: string | null;
  isLoading?: boolean;
}

const LoginForm: React.FC<LoginFormProps> = ({
  onSubmit,
  onForgotPassword,
  error,
  isLoading = false,
}) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await onSubmit(username, password);
  };

  return (
    <div className="p-[40px]">
      {error && (
        <div className="bg-red-50 text-red-600 p-[12px] rounded-[8px] mb-[20px] text-[14px] border border-red-100">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="mb-[20px]">
          <label
            htmlFor="username"
            className="block text-[16px] text-[#415170] font-regular mb-[4px] ml-[6px] font-['Montserrat']"
          >
            ID пользователя
          </label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full h-[38px] bg-[#F6F6F6] border border-[#F6F6F6] rounded-[8px] px-[10px] outline-none focus:border-[#0177FB] transition-colors text-[14px] text-[#415170] font-medium"
            placeholder="Введите ID пользователя"
            required
          />
        </div>

        <PasswordInput
          label="Пароль"
          name="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Введите пароль"
          required
          className="mb-[10px]"
        />
        <div className="mb-[20px] flex justify-end">
          <button
            type="button"
            onClick={onForgotPassword}
            className="text-[14px] text-[#0177FB] hover:underline"
          >
            Забыли пароль?
          </button>
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="w-full h-[38px] text-[14px] bg-[#0177FB] text-white font-semibold rounded-[8px] flex items-center justify-center hover:bg-[#0165D9] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
            "Далее"
          )}
        </button>
      </form>
    </div>
  );
};

export default LoginForm;

