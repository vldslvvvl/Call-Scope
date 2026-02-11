import React, { useRef } from "react";
import deleteIcon from "../../assets/icons/delete.svg";

interface BlacklistedPhoneItemProps {
  phone: string;
  id: number;
  onRemove: (id: number) => void;
}

interface BlacklistSectionProps {
  blacklistPhoneNumber: string;
  setBlacklistPhoneNumber: (value: string) => void;
  blacklistedPhones: Array<{ id: number; phone: string }>;
  handleAddToBlacklist: () => void;
  handleRemoveFromBlacklist: (id: number) => void;
}

// Функция форматирования номера телефона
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

const BlacklistedPhoneItem: React.FC<BlacklistedPhoneItemProps> = ({
  phone,
  id,
  onRemove,
}) => {
  return (
    <div className="flex items-center bg-[#F6F6F6] rounded-[8px] px-[10px] py-[8px] mr-[10px] mb-[10px]">
      <span className="font-['Montserrat'] font-medium text-[14px] text-[#464646] leading-[100%]">
        {phone}
      </span>
      <button
        className="ml-[10px] w-[20px] h-[20px] flex items-center justify-center"
        onClick={() => onRemove(id)}
      >
        <img src={deleteIcon} alt="Удалить" className="w-[16px] h-[16px]" />
      </button>
    </div>
  );
};

const BlacklistSection: React.FC<BlacklistSectionProps> = ({
  blacklistPhoneNumber,
  setBlacklistPhoneNumber,
  blacklistedPhones,
  handleAddToBlacklist,
  handleRemoveFromBlacklist,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    const formatted = formatPhoneNumber(inputValue);
    setBlacklistPhoneNumber(formatted);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text");
    const formatted = formatPhoneNumber(pastedData);
    setBlacklistPhoneNumber(formatted);
    
    // Устанавливаем курсор в конец после вставки
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.setSelectionRange(formatted.length, formatted.length);
      }
    }, 0);
  };

  return (
    <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
      <div className="flex justify-between items-center">
        <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
          Черный список
        </h3>
      </div>

      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>

      <div className="flex items-start">
        <div className="relative mr-[20px] min-w-[280px] max-w-[350px]">
          <input
            ref={inputRef}
            type="text"
            className="w-full h-[38px] bg-[#F6F6F6] rounded-[8px] pl-[15px] pr-[100px] outline-none text-[14px]"
            placeholder="+7 (999) 123-45-67"
            value={blacklistPhoneNumber}
            onChange={handleChange}
            onPaste={handlePaste}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleAddToBlacklist();
              }
            }}
          />
          <button
            className="absolute right-[0px] top-1/2 transform -translate-y-1/2 h-[38px] px-[10px] bg-[#0177FB] text-white text-[12px] font-medium rounded-[6px]"
            onClick={handleAddToBlacklist}
          >
            Добавить
          </button>
        </div>

        {/* Список элементов черного списка справа от инпута */}
        <div className="flex flex-wrap flex-1">
          {blacklistedPhones.map((item) => (
            <BlacklistedPhoneItem
              key={item.id}
              id={item.id}
              phone={item.phone}
              onRemove={handleRemoveFromBlacklist}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default BlacklistSection;
