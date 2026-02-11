import { CSSProperties } from "react";

/**
 * Расширенные CSS свойства с WebkitTextSecurity
 */
export interface ExtendedCSSProperties extends CSSProperties {
  WebkitTextSecurity?: "none" | "circle" | "disc" | "square";
}

/**
 * Базовые props для MaskedInput
 */
export interface MaskedInputBaseProps {
  /** Значение инпута */
  value: string;
  /** Имя поля (для формы) */
  name: string;
  /** Placeholder текст */
  placeholder?: string;
  /** Дополнительные CSS классы для контейнера */
  className?: string;
  /** Показывать кнопку toggle visibility */
  showToggle?: boolean;
  /** Поле обязательное */
  required?: boolean;
  /** Disabled состояние */
  disabled?: boolean;
}

/**
 * Props для label (опционально)
 */
export interface MaskedInputLabelProps {
  /** Label текст */
  label?: string;
}

/**
 * Props для валидации (опционально)
 */
export interface MaskedInputValidationProps {
  /** Состояние валидности */
  isValid?: boolean;
  /** Текст ошибки */
  errorText?: string;
}

/**
 * Полный интерфейс для базового MaskedInput
 */
export interface MaskedInputProps
  extends MaskedInputBaseProps,
    MaskedInputLabelProps,
    MaskedInputValidationProps {
  /** Callback при изменении значения */
  onChange: (value: string) => void;
  /** Разрешить копирование текста */
  allowCopy?: boolean;
  /** Использовать кастомный обработчик вставки с позицией курсора */
  customPasteHandler?: boolean;
  /** Значение autoComplete для браузера */
  autoComplete?: string;
}

/**
 * Интерфейс для PasswordInput (запрещает копирование, с валидацией)
 */
export interface PasswordInputProps
  extends MaskedInputBaseProps,
    MaskedInputLabelProps,
    MaskedInputValidationProps {
  /** Callback при изменении (event-based для форм) */
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

/**
 * Интерфейс для SecretInput (разрешает копирование, без валидации)
 */
export interface SecretInputProps
  extends MaskedInputBaseProps,
    MaskedInputLabelProps {
  /** Callback при изменении значения */
  onChange: (value: string) => void;
}
