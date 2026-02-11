import React, { useState, useRef, useEffect } from "react";
import { logger } from "../../utils/logger";

interface OTPInputStepProps {
  phone: string;
  onBack: () => void;
  onSubmit: (otp: string) => Promise<void>;
  onResend?: () => Promise<void>;
  error?: string | null;
  isLoading?: boolean;
}

const OTPInputStep: React.FC<OTPInputStepProps> = ({
  phone,
  onBack,
  onSubmit,
  onResend,
  error,
  isLoading = false,
}) => {
  const [otp, setOtp] = useState<string[]>(Array(6).fill(""));
  const [localError, setLocalError] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [timer, setTimer] = useState(60);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Фокус на первый инпут при монтировании
  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  // Управление таймером
  useEffect(() => {
    if (timer <= 0) return;

    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timer]);

  const handleChange = (index: number, value: string) => {
    setLocalError(null);

    // Разрешаем только цифры
    if (value && !/^\d$/.test(value)) {
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Автоматический переход на следующий инпут
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Автоматическая отправка при заполнении всех полей
    if (newOtp.every((digit) => digit !== "") && newOtp.join("").length === 6) {
      handleSubmit(newOtp.join(""));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    // Удаление и переход на предыдущий инпут
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    
    if (pastedData.length > 0) {
      const newOtp = [...otp];
      for (let i = 0; i < pastedData.length && i < 6; i++) {
        newOtp[i] = pastedData[i];
      }
      setOtp(newOtp);
      
      // Фокус на последний заполненный инпут или следующий пустой
      const nextIndex = Math.min(pastedData.length, 5);
      inputRefs.current[nextIndex]?.focus();
    }
  };

  const handleSubmit = async (otpValue?: string) => {
    const code = otpValue || otp.join("");
    setLocalError(null);

    if (code.length !== 6) {
      setLocalError("Введите все 6 цифр кода");
      return;
    }

    if (!/^\d{6}$/.test(code)) {
      setLocalError("Код должен содержать только цифры");
      return;
    }

    await onSubmit(code);
  };

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await handleSubmit();
  };

  const handleResend = async () => {
    if (isResending || !onResend || timer > 0) return;
    
    setIsResending(true);
    try {
      await onResend();
      setOtp(Array(6).fill(""));
      setLocalError(null);
      inputRefs.current[0]?.focus();
      
      // Сбрасываем таймер на 60 секунд после успешной отправки
      setTimer(60);
    } catch (err) {
      logger.error("Ошибка при повторной отправке кода:", err);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="p-[40px]">
      {(error || localError) && (
        <div className="bg-red-50 text-red-600 p-[12px] rounded-[8px] mb-[20px] text-[14px] border border-red-100">
          {error || localError}
        </div>
      )}

      <div className="mb-[20px]">
        <button
          type="button"
          onClick={onBack}
          className="text-[#0177FB] text-[14px] font-regular hover:underline flex items-center"
        >
          <svg
            className="w-[16px] h-[16px] mr-[4px]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Назад
        </button>
      </div>

      <div className="mb-[24px]">
        <h2 className="text-[18px] font-semibold text-[#415170] mb-[8px] font-['Montserrat']">
          Введите код подтверждения
        </h2>
        <p className="text-[14px] text-[#6B7280]">
          Мы отправили код на номер {phone}
        </p>
      </div>

      <form onSubmit={handleFormSubmit}>
        <div className="mb-[24px]">
          <div className="flex gap-[12px] justify-center">
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(el) => (inputRefs.current[index] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={index === 0 ? handlePaste : undefined}
                className="w-[48px] h-[56px] bg-[#F6F6F6] border border-[#F6F6F6] rounded-[8px] text-center text-[24px] font-semibold text-[#415170] outline-none focus:border-[#0177FB] transition-colors"
                autoComplete="off"
                data-form-type="other"
                disabled={isLoading}
              />
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading || otp.join("").length !== 6}
          className="w-full h-[38px] text-[14px] bg-[#0177FB] text-white font-semibold rounded-[8px] flex items-center justify-center hover:bg-[#0165D9] transition-colors disabled:opacity-50 disabled:cursor-not-allowed mb-[16px]"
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
            "Подтвердить"
          )}
        </button>

        {onResend && (
          <div className="text-center">
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending || isLoading || timer > 0}
              className="text-[#0177FB] text-[14px] font-medium hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isResending
                ? "Отправка..."
                : timer > 0
                ? `Отправить код повторно (${timer} сек)`
                : "Отправить код повторно"}
            </button>
          </div>
        )}
      </form>
    </div>
  );
};

export default OTPInputStep;

