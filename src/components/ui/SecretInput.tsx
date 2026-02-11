import React from "react";
import MaskedInput from "./MaskedInput";
import type { SecretInputProps } from "../../types/inputs";

/**
 * SecretInput — компонент для ввода API-ключей и секретов
 *
 * Особенности:
 * - Копирование разрешено
 * - Кастомный paste с сохранением позиции курсора
 * - onChange принимает value напрямую
 * - Без валидации (нет isValid/errorText)
 */
const SecretInput: React.FC<SecretInputProps> = ({
  value,
  name,
  label,
  placeholder = "Введите значение",
  className,
  showToggle = true,
  required = false,
  disabled = false,
  onChange,
}) => {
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
      isValid={true}
      onChange={onChange}
      allowCopy={true}
      customPasteHandler={true}
    />
  );
};

export default SecretInput;
