import React, { useState, useEffect } from "react";

interface TimeInputProps {
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
  isInfinityAllowed?: boolean;
}

const TimeInput: React.FC<TimeInputProps> = ({
  value,
  onChange,
  placeholder = "0",
  isInfinityAllowed = false,
}) => {
  const [inputValue, setInputValue] = useState<string>("");
  const [hasFocus, setHasFocus] = useState<boolean>(false);

  // Преобразуем значение в строку для отображения
  useEffect(() => {
    if (value === null && isInfinityAllowed && !hasFocus) {
      setInputValue("∞");
    } else if (value !== null) {
      setInputValue(value.toString());
    } else if (hasFocus) {
      setInputValue("");
    } else {
      setInputValue("");
    }
  }, [value, isInfinityAllowed, hasFocus]);

  // Обработчик изменения ввода
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;

    // Проверяем, является ли ввод числом или пустой строкой
    if (val === "" || /^\d+$/.test(val)) {
      setInputValue(val);

      if (val === "") {
        // Если строка пуста и разрешено значение бесконечности
        if (isInfinityAllowed) {
          onChange(null);
        } else {
          onChange(0);
        }
      } else {
        onChange(parseInt(val, 10));
      }
    }
  };

  // Обработчик фокуса
  const handleFocus = () => {
    setHasFocus(true);
    if (inputValue === "∞") {
      setInputValue("");
    }
  };

  // Обработчик потери фокуса
  const handleBlur = () => {
    setHasFocus(false);
    if (inputValue === "" && isInfinityAllowed) {
      setInputValue("∞");
      onChange(null);
    } else if (inputValue === "" && !isInfinityAllowed) {
      setInputValue("0");
      onChange(0);
    }
  };

  return (
    <div className="relative flex items-center">
      <input
        type="text"
        className="w-full h-[38px] bg-[#F6F6F6] rounded-[8px] px-[10px] outline-none text-[14px]"
        value={inputValue}
        onChange={handleChange}
        onBlur={handleBlur}
        onFocus={handleFocus}
        placeholder={placeholder}
      />
      <span className="absolute right-[10px] text-[14px] text-[#464646]">
        сек.
      </span>
    </div>
  );
};

export default TimeInput;
