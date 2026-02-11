import React from "react";
import MaskedInput from "./MaskedInput";
import type { PasswordInputProps } from "../../types/inputs";

/**
 * PasswordInput — компонент для ввода паролей
 *
 * Особенности:
 * - Копирование запрещено
 * - Поддержка валидации (isValid, errorText)
 * - onChange принимает event для совместимости с формами
 */
const PasswordInput: React.FC<PasswordInputProps> = ({
  value,
  name,
  label,
  placeholder = "Введите пароль",
  className,
  showToggle = true,
  required = false,
  disabled = false,
  isValid = true,
  errorText = "Поле обязательно для заполнения",
  onChange,
}) => {
  const handleChange = (newValue: string) => {
    // Создаём синтетический event для совместимости с формами
    const syntheticEvent = {
      target: {
        name,
        value: newValue,
      },
    } as React.ChangeEvent<HTMLInputElement>;
    onChange(syntheticEvent);
  };

  return (
    <MaskedInput
      value={value}
      name={name}
      label={label}
      placeholder={placeholder}
      className={className}
      showToggle={showToggle}
      required={required}
      disabled={disabled}
      isValid={isValid}
      errorText={errorText}
      onChange={handleChange}
      allowCopy={false}
      customPasteHandler={false}
      autoComplete="current-password"
    />
  );
};

export default PasswordInput;
