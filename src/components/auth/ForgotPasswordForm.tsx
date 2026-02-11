import React, { useState } from "react";

interface ForgotPasswordFormProps {
  onSubmit: (email: string) => Promise<void>;
  onBack: () => void;
  error?: string | null;
  success?: boolean;
  isLoading?: boolean;
}

const ForgotPasswordForm: React.FC<ForgotPasswordFormProps> = ({
  onSubmit,
  onBack,
  error,
  success = false,
  isLoading = false,
}) => {
  const [email, setEmail] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await onSubmit(email);
  };

  return (
    <div className="p-[40px]">
      <button
        onClick={onBack}
        className="text-[#0177FB] hover:underline mb-[30px] text-[14px] flex items-center transition-colors"
      >
        ← Назад к входу
      </button>

      <h2 className="text-[28px] text-[#415170] font-semibold mb-[8px] font-['Montserrat']">
        Восстановление пароля
      </h2>
      <p className="text-[14px] text-[#7B8199] mb-[40px]">
        Введите email, и мы отправим вам инструкции
      </p>

      {error && (
        <div className="bg-red-50 text-red-600 p-[12px] rounded-[8px] mb-[20px] text-[14px] border border-red-100">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 text-green-600 p-[12px] rounded-[8px] mb-[20px] text-[14px] border border-green-100">
          Инструкции отправлены на ваш email
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="mb-[24px]">
          <label
            htmlFor="forgot-email"
            className="block text-[14px] text-[#415170] font-medium mb-[8px] font-['Montserrat']"
          >
            Email
          </label>
          <input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-[48px] border border-[#EBEDF1] rounded-[8px] px-[16px] outline-none focus:border-[#0177FB] transition-colors"
            placeholder="example@company.com"
            required
          />
        </div>

        <button
          type="submit"
          disabled={isLoading || success}
          className="w-full h-[48px] bg-[#0177FB] text-white font-medium rounded-[8px] flex items-center justify-center hover:bg-[#0165D9] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
          ) : success ? (
            "Отправлено"
          ) : (
            "Восстановить пароль"
          )}
        </button>
      </form>
    </div>
  );
};

export default ForgotPasswordForm;

