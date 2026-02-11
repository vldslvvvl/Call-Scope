import React, { useState, useRef, CSSProperties } from "react";
import closeIcon from "../../assets/icons/close.svg";
import arrowIcon from "../../assets/icons/arrow.svg";
import eyeCloseIcon from "../../assets/icons/eye-close.svg";
import eyeOpenIcon from "../../assets/icons/eye-open.svg";
import { logger } from "../../utils/logger";

// Импорт логотипов интеграций
import bitrixLogo from "../../assets/integrations/logos/bitrix.svg";
import amoLogo from "../../assets/integrations/logos/amocrm.svg";
import beelineLogo from "../../assets/integrations/logos/beeline.svg";
import sipuniLogo from "../../assets/integrations/logos/sipuni.svg";
import mangoLogo from "../../assets/integrations/logos/mango.svg";
import zoomLogo from "../../assets/integrations/logos/zoom.svg";
import onlinepbxLogo from "../../assets/integrations/logos/onlinepbx.svg";
import plusIcon from "../../assets/icons/plus.svg";
import apiLogo from "../../assets/integrations/logos/api.svg";
import { postToApi } from "../../services/apiClient";
import { prepareRequestData } from "./prepareRequestData";
import { IntegrationServiceName } from "./types";

// Интерфейс для данных интеграции
interface IntegrationItem {
  id: string;
  name: string;
  logoSrc: string;
  category: string;
}

// Захардкоженные данные интеграций
const integrationItems: IntegrationItem[] = [
  {
    id: "bitrix24",
    name: "Bitrix24",
    logoSrc: bitrixLogo,
    category: "CRM система",
  },
  {
    id: "amocrm",
    name: "amoCRM",
    logoSrc: amoLogo,
    category: "CRM система",
  },
  {
    id: "beeline",
    name: "Beeline",
    logoSrc: beelineLogo,
    category: "Телефония",
  },
  {
    id: "sipuni",
    name: "SIPUNI",
    logoSrc: sipuniLogo,
    category: "Телефония",
  },
  {
    id: "mango",
    name: "Mango",
    logoSrc: mangoLogo,
    category: "Телефония",
  },
  {
    id: "zoom",
    name: "Zoom",
    logoSrc: zoomLogo,
    category: "Телефония",
  },
  {
    id: "onlinepbx",
    name: "OnlinePBX",
    logoSrc: onlinepbxLogo,
    category: "Телефония",
  },
];

// Добавляем API интеграцию
const apiIntegration: IntegrationItem = {
  id: "custom",
  name: "Своё API",
  logoSrc: apiLogo,
  category: "API",
};

// Получение уникальных категорий
const getUniqueCategories = (items: IntegrationItem[]): string[] => {
  const categories = items.map((item) => item.category);
  const uniqueCategories = Array.from(new Set(categories));

  // Убедимся, что категория API всегда присутствует и находится в конце списка
  const apiIndex = uniqueCategories.indexOf("API");
  if (apiIndex !== -1) {
    uniqueCategories.splice(apiIndex, 1);
  }
  uniqueCategories.push("API");

  return uniqueCategories;
};

// Базовый URL API
//const API_BASE_URL = "https://api.rechka.ai/v2";

// Интерфейс для существующей интеграции (для подсчёта номера)
interface ExistingIntegration {
  service_name: string;
}

interface IntegrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCompanyId: string;
  onSuccess?: () => void;
  existingIntegrations?: ExistingIntegration[];
}

// Интерфейс для поля ввода с возможностью скрытия/показа текста
interface PasswordInputProps {
  label: string;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  className?: string;
  hasEyeIcon?: boolean;
  onlyNumbers?: boolean;
  required?: boolean;
  isValid?: boolean;
  errorText?: string;
}

// Интерфейс для текстового поля
interface TextInputProps {
  label: string;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  className?: string;
  onlyNumbers?: boolean;
  required?: boolean;
  isValid?: boolean;
  errorText?: string;
}

// Объявляем расширенный тип для стилей с WebkitTextSecurity
interface ExtendedCSSProperties extends CSSProperties {
  WebkitTextSecurity?: string;
}

// Компонент TextInput - обычное текстовое поле без скрытия контента
const TextInput: React.FC<TextInputProps> = ({
  label,
  name,
  value,
  onChange,
  placeholder = "Введите значение",
  className = "",
  onlyNumbers = false,
  required = false,
  isValid = true,
  errorText = "Поле обязательно для заполнения",
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    if (onlyNumbers) {
      // Проверка, что введены только цифры
      if (/^\d*$/.test(value)) {
        onChange(e);
      }
    } else {
      onChange(e);
    }
  };

  // Обработчик вставки текста
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (onlyNumbers) {
      const clipboardData = e.clipboardData.getData("text");
      if (!/^\d*$/.test(clipboardData)) {
        e.preventDefault();

        // Вставляем только цифры
        const filteredText = clipboardData.replace(/\D/g, "");
        if (filteredText) {
          const input = inputRef.current;
          if (input) {
            const start = input.selectionStart || 0;
            const end = input.selectionEnd || 0;

            const newValue =
              value.substring(0, start) + filteredText + value.substring(end);
            onChange({
              target: { name, value: newValue },
            } as React.ChangeEvent<HTMLInputElement>);

            // Устанавливаем новое положение курсора
            setTimeout(() => {
              if (input) {
                const newPosition = start + filteredText.length;
                input.setSelectionRange(newPosition, newPosition);
              }
            }, 0);
          }
        }
      }
    }
  };

  return (
    <div className={`relative ${className}`}>
      <label className="block text-[#415170] text-[14px] font-normal mb-[6px] ml-[6px]">
        {label}
      </label>
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          name={name}
          value={value}
          onChange={handleChange}
          onPaste={handlePaste}
          className={`w-full h-[38px] px-[12px] bg-[#F6F6F6] border-none rounded-[6px] text-[12px] text-[#464646] placeholder-[#C3C3C3] outline-none ${
            !isValid ? "border-[1px] border-[#FF4C00] bg-[#FFF0ED]" : ""
          }`}
          placeholder={placeholder}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck="false"
          data-form-type="other"
          required={required}
        />
      </div>
      {!isValid && value === "" && (
        <p className="text-[#FF4C00] text-[10px] mt-[4px] ml-[6px]">
          {errorText}
        </p>
      )}
    </div>
  );
};

// Компонент PasswordInput - с визуальным маскированием через CSS
const PasswordInput: React.FC<PasswordInputProps> = ({
  label,
  name,
  value,
  onChange,
  placeholder = "Введите ID",
  className = "",
  hasEyeIcon = true,
  onlyNumbers = false,
  required = false,
  isValid = true,
  errorText = "Поле обязательно для заполнения",
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Обработчик нажатия на кнопку "показать/скрыть"
  const toggleVisibility = () => {
    setIsVisible(!isVisible);
  };

  // Обработчик ввода
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value: newValue } = e.target;

    if (onlyNumbers) {
      // Проверка, что введены только цифры
      if (/^\d*$/.test(newValue)) {
        onChange(e);
      }
    } else {
      onChange(e);
    }
  };

  // Обработчик вставки
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (onlyNumbers) {
      const clipboardData = e.clipboardData.getData("text");
      if (!/^\d*$/.test(clipboardData)) {
        e.preventDefault();

        // Вставляем только цифры
        const filteredText = clipboardData.replace(/\D/g, "");
        if (filteredText) {
          const input = inputRef.current;
          if (input) {
            const start = input.selectionStart || 0;
            const end = input.selectionEnd || 0;

            const newValue =
              value.substring(0, start) + filteredText + value.substring(end);
            onChange({
              target: { name, value: newValue },
            } as React.ChangeEvent<HTMLInputElement>);

            // Устанавливаем новое положение курсора
            setTimeout(() => {
              if (input) {
                const newPosition = start + filteredText.length;
                input.setSelectionRange(newPosition, newPosition);
              }
            }, 0);
          }
        }
      }
    }
  };

  // Обработчик события копирования
  const handleCopy = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (!isVisible && hasEyeIcon) {
      e.preventDefault();

      const input = inputRef.current;
      if (input) {
        const start = input.selectionStart || 0;
        const end = input.selectionEnd || 0;

        // Если есть выделение - копируем только выделенную часть
        if (start !== end) {
          const selectedText = value.substring(start, end);
          navigator.clipboard
            .writeText(selectedText)
            .catch((err) =>
              logger.error("Не удалось скопировать текст: ", err)
            );
        } else {
          // Если нет выделения - копируем весь текст
          navigator.clipboard
            .writeText(value)
            .catch((err) =>
              logger.error("Не удалось скопировать текст: ", err)
            );
        }
      }
    }
  };

  // Обработчик двойного клика - выделяем весь текст
  const handleDoubleClick = () => {
    if (inputRef.current) {
      inputRef.current.select();
    }
  };

  return (
    <div className={`relative ${className}`}>
      <label className="block text-[#415170] text-[14px] font-normal mb-[6px] ml-[6px]">
        {label}
      </label>
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          name={name}
          value={value}
          onChange={handleChange}
          onPaste={handlePaste}
          onCopy={handleCopy}
          onDoubleClick={handleDoubleClick}
          className={`w-full h-[38px] px-[12px] bg-[#F6F6F6] border-none rounded-[6px] text-[12px] text-[#464646] placeholder-[#C3C3C3] outline-none ${
            hasEyeIcon ? "pr-[40px]" : ""
          } ${!isVisible && hasEyeIcon ? "text-security-disc" : ""} ${
            !isValid ? "border-[1px] border-[#FF4C00] bg-[#FFF0ED]" : ""
          }`}
          placeholder={placeholder}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck="false"
          data-form-type="other"
          style={
            !isVisible && hasEyeIcon
              ? ({ caretColor: "#464646" } as ExtendedCSSProperties)
              : undefined
          }
          required={required}
        />
        {hasEyeIcon && (
          <button
            type="button"
            aria-label={isVisible ? "Скрыть" : "Показать"}
            title={isVisible ? "Скрыть" : "Показать"}
            onClick={toggleVisibility}
            className="absolute right-[10px] top-1/2 transform -translate-y-1/2 flex items-center justify-center w-[20px] h-[20px]"
          >
            <img
              src={isVisible ? eyeOpenIcon : eyeCloseIcon}
              alt={isVisible ? "Скрыть" : "Показать"}
              className="w-[20px] h-[20px]"
              style={{
                filter:
                  "invert(29%) sepia(15%) saturate(780%) hue-rotate(179deg) brightness(91%) contrast(88%)",
              }}
            />
          </button>
        )}
      </div>
      {!isValid && value === "" && (
        <p className="text-[#FF4C00] text-[10px] mt-[4px] ml-[6px]">
          {errorText}
        </p>
      )}
    </div>
  );
};

// Интерфейс для readonly поля с кнопкой копирования
interface ReadonlyFieldWithCopyProps {
  label: string;
  value: string;
  className?: string;
}

// Компонент ReadonlyFieldWithCopy - readonly поле с кнопкой копирования
const ReadonlyFieldWithCopy: React.FC<ReadonlyFieldWithCopyProps> = ({
  label,
  value,
  className = "",
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      logger.error("Не удалось скопировать:", err);
    }
  };

  return (
    <div className={`relative ${className}`}>
      <label className="block text-[#415170] text-[14px] font-normal mb-[6px] ml-[6px]">
        {label}
      </label>
      <div className="relative">
        <input
          type="text"
          value={value}
          readOnly
          className="w-full h-[38px] px-[12px] pr-[40px] bg-[#F6F6F6] border-none rounded-[6px] text-[12px] text-[#464646] outline-none cursor-default"
        />
        <button
          type="button"
          onClick={handleCopy}
          className="absolute right-[10px] top-1/2 transform -translate-y-1/2 flex items-center justify-center w-[24px] h-[24px] hover:bg-[#E0E0E0] rounded transition-colors"
          title={copied ? "Скопировано!" : "Копировать"}
        >
          {copied ? (
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M13.5 4.5L6 12L2.5 8.5"
                stroke="#22C55E"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect
                x="5"
                y="5"
                width="9"
                height="9"
                rx="1"
                stroke="#415170"
                strokeWidth="1.5"
              />
              <path
                d="M11 5V3C11 2.44772 10.5523 2 10 2H3C2.44772 2 2 2.44772 2 3V10C2 10.5523 2.44772 11 3 11H5"
                stroke="#415170"
                strokeWidth="1.5"
              />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
};

// Модальное окно для отображения структуры данных
const DataStructureModal: React.FC<{
  content: string;
  onClose: () => void;
}> = ({ content, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-[8px] w-[800px] max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex justify-between items-center p-[20px] border-b border-[#EFF6FF]">
          <h3 className="font-['Montserrat'] font-semibold text-[18px] text-[#415170]">
            Структура данных для отправки
          </h3>
          <button
            className="text-[#415170] hover:text-[#0177FB]"
            onClick={onClose}
          >
            <img src={closeIcon} alt="Закрыть" className="w-[20px] h-[20px]" />
          </button>
        </div>
        <div className="p-[20px] overflow-auto flex-1">
          <pre className="font-mono text-[14px] whitespace-pre-wrap bg-[#F6F6F6] p-[15px] rounded-[8px] line-break-anywhere">
            {content}
          </pre>
        </div>
        <div className="p-[20px] border-t border-[#EFF6FF] flex justify-end">
          <button
            className="h-[40px] px-[20px] bg-[#0177FB] text-white font-medium text-[14px] rounded-[8px]"
            onClick={onClose}
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Генерирует уникальный account_id для интеграции.
 * Формат: {service}_{companyId}_{number}
 * Например: beeline_2211_1, beeline_2211_2
 */
const generateAccountId = (
  serviceName: string,
  companyId: string,
  existingIntegrations: ExistingIntegration[]
): string => {
  const sameTypeCount = existingIntegrations.filter(
    (i) => i.service_name === serviceName
  ).length;
  return `${serviceName}_${companyId}_${sameTypeCount + 1}`;
};

const IntegrationModal: React.FC<IntegrationModalProps> = ({
  isOpen,
  onClose,
  selectedCompanyId,
  onSuccess,
  existingIntegrations = [],
}) => {
  const [step, setStep] = useState<number>(1);
  const [selectedIntegration, setSelectedIntegration] =
    useState<IntegrationItem | null>(null);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showDataStructure, setShowDataStructure] = useState<boolean>(false);
  const [dataStructureContent, setDataStructureContent] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [attemptedSubmit, setAttemptedSubmit] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSelectIntegration = (integration: IntegrationItem) => {
    setSelectedIntegration(integration);

    // Используем переданный selectedCompanyId
    const currentCompanyId = selectedCompanyId || "";

    // Устанавливаем начальные поля формы в зависимости от типа интеграции
    let initialFields: Record<string, string> = {};

    switch (integration.id) {
      case "amocrm":
        initialFields = {
          accountId: "",
          secretKey: "",
          integrationId: "",
          authCode: "",
          subdomain: "",
          companyId: currentCompanyId,
        };
        break;
      case "bitrix24":
        initialFields = {
          domain: "",
          appToken: "",
          webhook: "",
          companyId: currentCompanyId,
        };
        break;
      case "beeline":
        initialFields = {
          accountId: generateAccountId("beeline", currentCompanyId, existingIntegrations),
          apiKey: "",
          companyId: currentCompanyId,
        };
        break;
      case "sipuni":
        initialFields = {
          accountId: "",
          apiKey: "",
          companyId: currentCompanyId,
        };
        break;
      case "mango":
        initialFields = {
          accountId: generateAccountId("mango", currentCompanyId, existingIntegrations),
          apiKey: "",
          apiSalt: "",
          companyId: currentCompanyId,
        };
        break;
      case "zoom":
        initialFields = {
          accountId: generateAccountId("zoom", currentCompanyId, existingIntegrations),
          clientId: "",
          clientSecret: "",
          zoomAccountId: "",
          companyId: currentCompanyId,
        };
        break;
      case "onlinepbx":
        initialFields = {
          domain: "",
          apiKey: "",
          companyId: currentCompanyId,
        };
        break;
      case "custom":
        initialFields = {
          apiKey: crypto.randomUUID(),
          accountId: generateAccountId("custom", currentCompanyId, existingIntegrations),
          companyId: currentCompanyId,
        };
        break;
      default:
        initialFields = {};
    }

    setFormData(initialFields);
    setStep(2);
  };

  const handleGoBack = () => {
    setStep(1);
    setSelectedIntegration(null);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    // Специальная обработка для поля subdomain AmoCRM
    if (name === "subdomain") {
      // Удаляем 'https://' и '.amocrm.ru' если пользователь их ввел
      let formattedValue = value;
      formattedValue = formattedValue.replace(/^https?:\/\//i, "");
      formattedValue = formattedValue.replace(/\.amocrm\.ru\/?$/i, "");

      setFormData({
        ...formData,
        [name]: formattedValue,
      });
    } else {
      setFormData({
        ...formData,
        [name]: value,
      });
    }
  };

  // Функция-обертка для подготовки данных
  const getRequestData = () => {
    if (!selectedIntegration) return null;
    const companyId = selectedCompanyId ? parseInt(selectedCompanyId) : undefined;
    return prepareRequestData(
      selectedIntegration.id as IntegrationServiceName,
      formData,
      companyId
    );
  };

  // Функция для отображения предпросмотра JSON
  const handleShowPreview = () => {
    const requestData = getRequestData();
    if (requestData) {
      setDataStructureContent(JSON.stringify(requestData, null, 2));
      setShowDataStructure(true);
    }
  };

  // Функция отправки данных на сервер
  const handleSubmit = async () => {
    setAttemptedSubmit(true);

    // Проверяем, заполнены ли все обязательные поля
    if (!isFormValid()) {
      setError("Пожалуйста, заполните все обязательные поля");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const requestData = getRequestData();
      if (!requestData) {
        throw new Error("Не удалось подготовить данные для отправки");
      }
      await postToApi('/integrations', requestData);

      // Закрываем модальное окно
      onClose();
      // Уведомляем родительский компонент об успешном создании
      onSuccess?.();
    } catch (err) {
      logger.error("Ошибка при создании интеграции:", err);
      setError(err instanceof Error ? err.message : "Неизвестная ошибка");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    // Сбрасываем до первого шага при закрытии
    onClose();
    // Устанавливаем таймаут, чтобы сброс состояния произошел после закрытия анимации
    setTimeout(() => {
      setStep(1);
      setSelectedIntegration(null);
      setFormData({});
      setError(null);
      setAttemptedSubmit(false);
    }, 300);
  };

  // Проверяем, заполнены ли все обязательные поля
  const getRequiredFields = () => {
    if (!selectedIntegration) return [];

    let baseFields: string[] = [];
    switch (selectedIntegration.id) {
      case "amocrm":
        baseFields = [
          "subdomain",
          "accountId",
          "secretKey",
          "integrationId",
          "authCode",
        ];
        break;
      case "bitrix24":
        baseFields = ["domain", "webhook"];
        break;
      case "beeline":
        baseFields = ["apiKey"];
        break;
      case "sipuni":
        baseFields = ["accountId", "apiKey"];
        break;
      case "mango":
        baseFields = ["apiKey", "apiSalt"];
        break;
      case "zoom":
        baseFields = ["clientId", "clientSecret", "zoomAccountId"];
        break;
      case "onlinepbx":
        baseFields = ["domain", "apiKey"];
        break;
      case "custom":
        baseFields = [];
        break;
      default:
        baseFields = [];
    }

    return baseFields;
  };

  const isFormValid = () => {
    const requiredFields = getRequiredFields();
    return requiredFields.every(
      (field) => formData[field] && formData[field].trim() !== ""
    );
  };

  // Получаем уникальные категории
  const categories = getUniqueCategories(integrationItems);

  // Рендерим поля формы в зависимости от типа интеграции
  const renderFormFields = () => {
    if (!selectedIntegration) return null;

    switch (selectedIntegration.id) {
      case "amocrm":
        return (
          <>
            <div className="mb-[20px]">
              <TextInput
                label="Субдомен AmoCRM"
                name="subdomain"
                value={formData.subdomain || ""}
                onChange={handleInputChange}
                placeholder="company"
                required={true}
                isValid={!attemptedSubmit || formData.subdomain !== ""}
              />
            </div>
            <TextInput
              label="Аккаунт ID"
              name="accountId"
              value={formData.accountId || ""}
              onChange={handleInputChange}
              placeholder="Введите ID"
              className="mb-[20px]"
              required={true}
              isValid={!attemptedSubmit || formData.accountId !== ""}
            />
            <PasswordInput
              label="Секретный ключ"
              name="secretKey"
              value={formData.secretKey || ""}
              onChange={handleInputChange}
              placeholder="Введите ключ"
              className="mb-[20px]"
              hasEyeIcon={true}
              required={true}
              isValid={!attemptedSubmit || formData.secretKey !== ""}
            />
            <PasswordInput
              label="ID интеграции"
              name="integrationId"
              value={formData.integrationId || ""}
              onChange={handleInputChange}
              placeholder="Введите ID"
              className="mb-[20px]"
              hasEyeIcon={true}
              required={true}
              isValid={!attemptedSubmit || formData.integrationId !== ""}
            />
            <PasswordInput
              label="Код авторизации"
              name="authCode"
              value={formData.authCode || ""}
              onChange={handleInputChange}
              placeholder="Введите код"
              hasEyeIcon={true}
              required={true}
              isValid={!attemptedSubmit || formData.authCode !== ""}
            />
          </>
        );
      case "bitrix24":
        return (
          <>
            <PasswordInput
              label="Домен"
              name="domain"
              value={formData.domain || ""}
              onChange={handleInputChange}
              placeholder="Введите домен"
              className="mb-[20px]"
              hasEyeIcon={true}
              required={true}
              isValid={!attemptedSubmit || formData.domain !== ""}
            />
            <PasswordInput
              label="Токен приложения (необязательно)"
              name="appToken"
              value={formData.appToken || ""}
              onChange={handleInputChange}
              placeholder="Введите токен"
              className="mb-[20px]"
              hasEyeIcon={true}
              required={false}
              isValid={true}
            />
            <PasswordInput
              label="Входящий вебхук"
              name="webhook"
              value={formData.webhook || ""}
              onChange={handleInputChange}
              placeholder="Введите вебхук"
              hasEyeIcon={true}
              required={true}
              isValid={!attemptedSubmit || formData.webhook !== ""}
            />
          </>
        );
      case "beeline":
        return (
          <PasswordInput
            label="Токен"
            name="apiKey"
            value={formData.apiKey || ""}
            onChange={handleInputChange}
            placeholder="Введите токен"
            hasEyeIcon={true}
            required={true}
            isValid={!attemptedSubmit || formData.apiKey !== ""}
          />
        );
      case "sipuni":
        return (
          <>
            <TextInput
              label="ID аккаунта Sipuni"
              name="accountId"
              value={formData.accountId || ""}
              onChange={handleInputChange}
              placeholder="Например: 12345"
              className="mb-[20px]"
              required={true}
              isValid={!attemptedSubmit || formData.accountId !== ""}
            />
            <PasswordInput
              label="Токен приложения"
              name="apiKey"
              value={formData.apiKey || ""}
              onChange={handleInputChange}
              placeholder="Введите токен"
              hasEyeIcon={true}
              required={true}
              isValid={!attemptedSubmit || formData.apiKey !== ""}
            />
          </>
        );
      case "mango":
        return (
          <>
            <PasswordInput
              label="API key"
              name="apiKey"
              value={formData.apiKey || ""}
              onChange={handleInputChange}
              placeholder="Введите ключ"
              className="mb-[20px]"
              hasEyeIcon={true}
              required={true}
              isValid={!attemptedSubmit || formData.apiKey !== ""}
            />
            <PasswordInput
              label="API salt"
              name="apiSalt"
              value={formData.apiSalt || ""}
              onChange={handleInputChange}
              placeholder="Введите API Salt"
              hasEyeIcon={true}
              required={true}
              isValid={!attemptedSubmit || formData.apiSalt !== ""}
            />
          </>
        );
      case "zoom":
        return (
          <>
            <PasswordInput
              label="Client ID"
              name="clientId"
              value={formData.clientId || ""}
              onChange={handleInputChange}
              placeholder="Введите ключ"
              hasEyeIcon={true}
              className="mb-[20px]"
              required={true}
              isValid={!attemptedSubmit || formData.clientId !== ""}
            />
            <PasswordInput
              label="Client Secret"
              name="clientSecret"
              value={formData.clientSecret || ""}
              onChange={handleInputChange}
              placeholder="Введите ключ"
              hasEyeIcon={true}
              required={true}
              className="mb-[20px]"
              isValid={!attemptedSubmit || formData.clientSecret !== ""}
            />
            <TextInput
              label="Zoom Account ID"
              name="zoomAccountId"
              value={formData.zoomAccountId || ""}
              onChange={handleInputChange}
              placeholder="Введите ID"
              className="mb-[20px]"
              required={true}
              isValid={!attemptedSubmit || formData.zoomAccountId !== ""}
            />
          </>
        );
      case "onlinepbx":
        return (
          <>
            <TextInput
              label="Домен"
              name="domain"
              value={formData.domain || ""}
              onChange={handleInputChange}
              placeholder="example.onpbx.ru"
              className="mb-[20px]"
              required={true}
              isValid={!attemptedSubmit || formData.domain !== ""}
            />
            <PasswordInput
              label="API ключ"
              name="apiKey"
              value={formData.apiKey || ""}
              onChange={handleInputChange}
              placeholder="Введите ключ"
              hasEyeIcon={true}
              required={true}
              isValid={!attemptedSubmit || formData.apiKey !== ""}
            />
          </>
        );
      case "custom":
        return (
          <>
            <ReadonlyFieldWithCopy
              label="API ключ"
              value={formData.apiKey || ""}
              className="mb-[20px]"
            />
            <ReadonlyFieldWithCopy
              label="Аккаунт ID"
              value={formData.accountId || ""}
            />
          </>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 animate-fadeIn"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-[10px] w-[480px] max-h-[90vh] overflow-auto shadow-lg animate-slideIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Верхняя секция */}
        <div className="h-[40px] bg-[#F3F7FF] flex items-center justify-between px-[10px] sticky top-0 z-10 rounded-t-[10px]">
          <div className="flex items-center">
            {step === 2 && (
              <button
                onClick={handleGoBack}
                className="w-[20px] h-[20px] flex items-center justify-center mr-[4px]"
              >
                <img
                  src={arrowIcon}
                  alt="Назад"
                  className="w-[20px] h-[20px]"
                  style={{
                    filter:
                      "invert(29%) sepia(15%) saturate(780%) hue-rotate(179deg) brightness(91%) contrast(88%)",
                  }}
                />
              </button>
            )}
            <span className="font-['Montserrat'] font-semibold text-[14px] text-[#415170]">
              {step === 1 ? "Интеграция" : selectedIntegration?.name}
            </span>
          </div>
          <button
            onClick={handleClose}
            className="w-[20px] h-[20px] flex items-center justify-center"
          >
            <img
              src={closeIcon}
              alt="Закрыть"
              className="w-[20px] h-[20px]"
              style={{
                filter:
                  "invert(49%) sepia(10%) saturate(1011%) hue-rotate(178deg) brightness(96%) contrast(90%)",
              }}
            />
          </button>
        </div>

        {/* Содержимое в зависимости от шага */}
        {step === 1 ? (
          // Шаг 1: Выбор интеграции
          <div className="px-[26px] py-[10px]">
            {/* Категории и интеграции */}
            {categories.map((category) => (
              <div key={category} className="mb-[16px]">
                <h3 className="font-['Montserrat'] font-medium text-[13px] text-[#415170] mb-[10px]">
                  {category}
                </h3>
                {category === "API" ? (
                  <div className="grid grid-cols-3 gap-[10px]">
                    <div
                      className="h-[90px] bg-[#F6F6F6] rounded-[10px] flex flex-col items-center justify-center cursor-pointer hover:bg-[#EFF7FF] transition-colors hover:border-2 hover:border-[#0177FB]"
                      onClick={() => handleSelectIntegration(apiIntegration)}
                    >
                      <img
                        src={plusIcon}
                        alt="Добавить API"
                        className="h-[20px] w-[20px]"
                        style={{
                          filter:
                            "invert(39%) sepia(94%) saturate(4369%) hue-rotate(200deg) brightness(97%) contrast(101%)",
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-[10px]">
                    {/* Интеграции в текущей категории */}
                    {integrationItems
                      .filter((item) => item.category === category)
                      .map((integration) => (
                        <div
                          key={integration.id}
                          className="h-[90px] bg-[#F6F6F6] rounded-[10px] flex flex-col items-center justify-center cursor-pointer hover:bg-[#EFF7FF] transition-colors hover:border-2 hover:border-[#0177FB]"
                          onClick={() => handleSelectIntegration(integration)}
                        >
                          <img
                            src={integration.logoSrc}
                            alt={integration.name}
                            className="h-[20px] max-w-[120px] object-contain"
                          />
                        </div>
                      ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          // Шаг 2: Настройка выбранной интеграции
          <div className="pt-[10px] pb-[20px] px-[26px]">
            {/* Контейнер с фотографией интеграции */}
            <div className="h-[36px] bg-[#F6F6F6] rounded-[8px] flex items-center justify-center mb-[16px]">
              <img
                src={selectedIntegration?.logoSrc}
                alt={selectedIntegration?.name}
                className={`max-w-[120px] object-contain ${
                  selectedIntegration?.id === "custom" ? "h-[20px]" : "h-[10px]"
                }`}
              />
            </div>

            {/* Секция с текстом */}
            <div className="bg-[#F3F7FF] rounded-[8px] py-[16px] px-[10px] mb-[20px]">
              <p className="font-['Montserrat'] font-500 text-[12px] text-[#51607D] line-height-[100%]">
                {selectedIntegration?.id === "custom"
                  ? "Введите необходимые параметры для подключения к API"
                  : "Введите необходимые параметры из вашей CRM системы"}
              </p>
            </div>

            {/* Форма с инпутами */}
            <form
              className="mb-[20px]"
              autoComplete="off"
              onSubmit={(e) => e.preventDefault()}
            >
              {renderFormFields()}
            </form>

            {/* Показать сообщение об ошибке, если есть */}
            {error && (
              <div className="bg-[#FFF0ED] border border-[#FF4C00] rounded-[8px] p-[10px] mb-[15px]">
                <p className="text-[#FF4C00] text-[12px]">{error}</p>
              </div>
            )}

            {/* Кнопки действий */}
            <div className="flex space-x-[10px] mb-[15px]">
              <button
                onClick={handleShowPreview}
                disabled={!isFormValid()}
                className={`flex-1 py-[12px] bg-[#EFF6FF] text-[#0177FB] font-medium text-[12px] rounded-[8px] hover:bg-[#D4E5FF] transition-colors ${
                  !isFormValid() ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                Показать JSON
              </button>

              <button
                onClick={handleSubmit}
                disabled={!isFormValid() || isLoading}
                className={`flex-1 py-[12px] bg-[#0177FB] text-white font-semibold text-[12px] rounded-[8px] hover:bg-[#0165D4] transition-colors ${
                  !isFormValid() || isLoading
                    ? "opacity-50 cursor-not-allowed"
                    : ""
                }`}
              >
                {isLoading ? "Интеграция..." : "Интегрировать"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Модальное окно для показа структуры данных */}
      {showDataStructure && (
        <DataStructureModal
          content={dataStructureContent}
          onClose={() => setShowDataStructure(false)}
        />
      )}
    </div>
  );
};

export default IntegrationModal;
