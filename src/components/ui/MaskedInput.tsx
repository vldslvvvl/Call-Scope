import React, { useState, useRef } from "react";
import eyeOpenIcon from "../../assets/icons/eye-open.svg";
import eyeCloseIcon from "../../assets/icons/eye-close.svg";
import type { MaskedInputProps } from "../../types/inputs";

/**
 * MaskedInput — базовый компонент для ввода секретных данных
 *
 * Используется как основа для PasswordInput и SecretInput.
 * Использует стандартный type="password" с toggle visibility.
 */
const MaskedInput: React.FC<MaskedInputProps> = ({
  value,
  name,
  label,
  placeholder = "Введите значение",
  className = "",
  showToggle = true,
  required = false,
  disabled = false,
  isValid = true,
  errorText = "Поле обязательно для заполнения",
  onChange,
  allowCopy = true,
  customPasteHandler = false,
  autoComplete = "off",
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const toggleVisibility = () => {
    setIsVisible(!isVisible);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
  };

  const handleCopy = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (!allowCopy) {
      e.preventDefault();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (!customPasteHandler) return;

    e.preventDefault();
    const clipboardData = e.clipboardData.getData("text");
    const input = inputRef.current;

    if (input) {
      const start = input.selectionStart || 0;
      const end = input.selectionEnd || 0;
      const newValue = value.substring(0, start) + clipboardData + value.substring(end);
      onChange(newValue);

      setTimeout(() => {
        if (input) {
          const newPosition = start + clipboardData.length;
          input.setSelectionRange(newPosition, newPosition);
        }
      }, 0);
    }
  };

  return (
    <div className={`relative ${className}`}>
      {label && (
        <label
          className={`block text-[14px] font-normal ml-[6px] mb-[4px] font-['Montserrat'] ${
            !isValid ? "text-[#FF4C00]" : "text-[#415170]"
          }`}
        >
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={inputRef}
          type={isVisible ? "text" : "password"}
          name={name}
          value={value}
          onChange={handleChange}
          onCopy={handleCopy}
          onPaste={customPasteHandler ? handlePaste : undefined}
          className={`w-full h-[38px] px-[10px] bg-[#F6F6F6] border rounded-[8px] font-['Montserrat'] text-[14px] font-medium placeholder:font-medium placeholder:text-[14px] outline-none focus:bg-white focus:border-[#0177FB] transition-colors ${
            showToggle ? "pr-[40px]" : ""
          } ${
            !isValid
              ? "border-[#FF4C00] bg-[#FFF0ED] text-[#FF4C00]"
              : "border-[#F6F6F6] text-[#415170]"
          } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          aria-label={label || name}
          aria-invalid={!isValid}
        />
        {showToggle && (
          <button
            type="button"
            onClick={toggleVisibility}
            disabled={disabled}
            className="absolute right-[10px] top-1/2 transform -translate-y-1/2 flex items-center justify-center w-[20px] h-[20px] disabled:opacity-50"
            aria-label={isVisible ? "Скрыть" : "Показать"}
            title={isVisible ? "Скрыть" : "Показать"}
          >
            <img
              src={isVisible ? eyeOpenIcon : eyeCloseIcon}
              alt={isVisible ? "Скрыть" : "Показать"}
              className="w-[20px] h-[20px]"
              style={{
                filter: isVisible
                  ? "invert(32%) sepia(98%) saturate(1852%) hue-rotate(199deg) brightness(97%) contrast(101%)"
                  : "invert(29%) sepia(15%) saturate(780%) hue-rotate(179deg) brightness(91%) contrast(88%)",
              }}
            />
          </button>
        )}
      </div>
      {!isValid && value === "" && (
        <p className="text-[#FF4C00] text-[10px] mt-[4px] ml-[6px]">{errorText}</p>
      )}
    </div>
  );
};

export default MaskedInput;
