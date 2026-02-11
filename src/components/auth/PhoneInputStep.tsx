import React, { useState, useRef } from "react";

interface PhoneInputStepProps {
  onBack: () => void;
  onSubmit: (phone: string) => Promise<void>;
  error?: string | null;
  isLoading?: boolean;
}

// Функция форматирования номера телефона в формат +7 (999) 123-45-67
const formatPhoneNumber = (value: string): string => {
  // Удаляем все нецифровые символы
  const digits = value.replace(/\D/g, "");

  // Если номер начинается с 8, заменяем на 7
  let formattedDigits = digits;
  if (formattedDigits.startsWith("8") && formattedDigits.length > 0) {
    formattedDigits = "7" + formattedDigits.slice(1);
  }

  // Если номер не начинается с 7 или 8, добавляем 7
  if (formattedDigits.length > 0 && !formattedDigits.startsWith("7")) {
    formattedDigits = "7" + formattedDigits;
  }

  // Ограничиваем длину до 11 цифр (7 + 10 цифр)
  if (formattedDigits.length > 11) {
    formattedDigits = formattedDigits.slice(0, 11);
  }

  // Форматируем в +7 (999) 123-45-67
  if (formattedDigits.length === 0) {
    return "";
  } else if (formattedDigits.length <= 1) {
    return `+${formattedDigits}`;
  } else if (formattedDigits.length <= 4) {
    return `+${formattedDigits.slice(0, 1)} (${formattedDigits.slice(1)}`;
  } else if (formattedDigits.length <= 7) {
    return `+${formattedDigits.slice(0, 1)} (${formattedDigits.slice(1, 4)}) ${formattedDigits.slice(4)}`;
  } else if (formattedDigits.length <= 9) {
    return `+${formattedDigits.slice(0, 1)} (${formattedDigits.slice(1, 4)}) ${formattedDigits.slice(4, 7)}-${formattedDigits.slice(7)}`;
  } else {
    return `+${formattedDigits.slice(0, 1)} (${formattedDigits.slice(1, 4)}) ${formattedDigits.slice(4, 7)}-${formattedDigits.slice(7, 9)}-${formattedDigits.slice(9, 11)}`;
  }
};

const PhoneInputStep: React.FC<PhoneInputStepProps> = ({
  onBack,
  onSubmit,
  error,
  isLoading = false,
}) => {
  const [phone, setPhone] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    const cursorPosition = e.target.selectionStart || 0;

    // Если пользователь удаляет все, оставляем пустым
    if (inputValue === "") {
      setPhone("");
      setLocalError(null);
      return;
    }

    // Форматируем номер
    const formatted = formatPhoneNumber(inputValue);
    setPhone(formatted);
    setLocalError(null);

    // Восстанавливаем позицию курсора с учетом форматирования
    setTimeout(() => {
      if (inputRef.current) {
        // Подсчитываем количество цифр до курсора в исходном значении
        const digitsBeforeCursor = inputValue.slice(0, cursorPosition).replace(/\D/g, "").length;
        
        // Находим позицию в отформатированном значении
        let newPosition = 0;
        let digitCount = 0;
        for (let i = 0; i < formatted.length && digitCount < digitsBeforeCursor; i++) {
          if (/\d/.test(formatted[i])) {
            digitCount++;
          }
          newPosition = i + 1;
        }

        // Если курсор был в конце, ставим в конец
        if (cursorPosition >= inputValue.length) {
          newPosition = formatted.length;
        }

        inputRef.current.setSelectionRange(newPosition, newPosition);
      }
    }, 0);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text");
    const formatted = formatPhoneNumber(pastedData);
    setPhone(formatted);
    setLocalError(null);
    
    // Фокус в конец после вставки
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.setSelectionRange(formatted.length, formatted.length);
      }
    }, 0);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    // Если поле пустое, устанавливаем +7
    if (!phone) {
      setPhone("+7");
      setTimeout(() => {
        e.target.setSelectionRange(2, 2);
      }, 0);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError(null);

    // Валидация номера телефона
    const cleanPhone = phone.replace(/\D/g, "");

    if (!phone.trim() || cleanPhone.length === 0) {
      setLocalError("Номер телефона обязателен для заполнения");
      return;
    }

    // Проверяем, что номер начинается с 7
    if (!cleanPhone.startsWith("7")) {
      setLocalError("Номер должен начинаться с +7");
      return;
    }

    // Проверяем длину (7 + минимум 10 цифр = 11 цифр)
    if (cleanPhone.length < 11) {
      setLocalError("Номер телефона должен содержать 11 цифр");
      return;
    }

    if (cleanPhone.length > 11) {
      setLocalError("Номер телефона содержит слишком много цифр");
      return;
    }

    await onSubmit(phone);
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
          className="text-[#0177FB] text-[14px] font-medium hover:underline flex items-center"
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

      <form onSubmit={handleSubmit}>
        <div className="mb-[24px]">
          <label
            htmlFor="phone"
            className="block text-[16px] text-[#415170] font-regular mb-[4px] ml-[6px] font-['Montserrat']"
          >
            Номер телефона
          </label>
          <input
            ref={inputRef}
            id="phone"
            type="tel"
            value={phone}
            onChange={handleChange}
            onPaste={handlePaste}
            onFocus={handleFocus}
            className="w-full h-[38px] bg-[#F6F6F6] border border-[#F6F6F6] rounded-[8px] px-[10px] outline-none focus:border-[#0177FB] transition-colors text-[14px] text-[#415170] font-medium"
            placeholder="+7 (999) 123-45-67"
            autoComplete="tel"
            data-form-type="other"
            required
          />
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

export default PhoneInputStep;

