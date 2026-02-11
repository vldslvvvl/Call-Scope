import React from "react";
import { SecretInput } from "../ui";

interface IntegrationForm {
  [key: string]: string | undefined;
}

interface KeysAccessSectionProps {
  integrationForm: IntegrationForm;
  handleInputChange: (field: string, value: string) => void;
  isFormValid: () => boolean;
  saveIntegrationData: () => void;
  isLoading: boolean;
  currentIntegrationType: string;
  accessFields?: Record<string, any>; // Динамические поля из access
  accountId?: string; // account_id для AmoCRM
  onAccountIdChange?: (value: string) => void; // обработчик изменения account_id
}

export const KeysAccessSection: React.FC<KeysAccessSectionProps> = ({
  integrationForm,
  handleInputChange,
  isFormValid,
  saveIntegrationData,
  isLoading,
  currentIntegrationType,
  accessFields = {},
  accountId = "",
  onAccountIdChange,
}) => {
  // Все поля теперь являются секретными (используем SecretInput для всех)

  // Функция для форматирования имени поля в читаемый label
  const formatFieldLabel = (fieldName: string): string => {
    // Преобразуем snake_case в слова с заглавными буквами
    return fieldName
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  // Получаем список полей из accessFields
  const fieldEntries = Object.entries(accessFields);

  return (
    <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
      <div className="flex justify-between items-center">
        <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
          Ключи и доступы
        </h3>
      </div>

      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>

      <div className="flex flex-col gap-[10px]">
        {currentIntegrationType === "amocrm" || currentIntegrationType === "bitrix24" && onAccountIdChange ? (
          <div className="flex gap-[10px] items-end flex-wrap">
            {/* Специальный инпут для account_id AmoCRM */}
            <div className="flex-1 min-w-[200px]">
              <SecretInput
                label="Account ID"
                value={accountId}
                onChange={onAccountIdChange || (() => {})}
                name="account_id"
              />
            </div>
            
            {/* Динамические поля из access */}
            {fieldEntries.map(([fieldName]) => {
              const label = formatFieldLabel(fieldName);

              return (
                <div key={fieldName} className="flex-1 min-w-[200px]">
                  <SecretInput
                    label={label}
                    value={integrationForm[fieldName] || ""}
                    onChange={(value) => handleInputChange(fieldName, value)}
                    name={fieldName}
                  />
                </div>
              );
            })}
            
            <button
              className={`h-[38px] px-[12px] rounded-[8px] font-['Montserrat'] font-semibold text-[12px] leading-[100%] ${
                isFormValid()
                  ? "bg-[#0177FB] text-[#FFFFFF]"
                  : "bg-[#EBEDF1] text-[#CACACA]"
              }`}
              disabled={!isFormValid()}
              onClick={saveIntegrationData}
            >
              {isLoading ? "Сохранение..." : "Сохранить"}
            </button>
          </div>
        ) : fieldEntries.length > 0 ? (
          <div className="flex gap-[10px] items-end flex-wrap">
            {fieldEntries.map(([fieldName]) => {
              const label = formatFieldLabel(fieldName);

              return (
                <div key={fieldName} className="flex-1 min-w-[200px]">
                  <SecretInput
                    label={label}
                    value={integrationForm[fieldName] || ""}
                    onChange={(value) => handleInputChange(fieldName, value)}
                    name={fieldName}
                  />
                </div>
              );
            })}
            <button
              className={`h-[38px] px-[12px] rounded-[8px] font-['Montserrat'] font-semibold text-[12px] leading-[100%] ${
                isFormValid()
                  ? "bg-[#0177FB] text-[#FFFFFF]"
                  : "bg-[#EBEDF1] text-[#CACACA]"
              }`}
              disabled={!isFormValid()}
              onClick={saveIntegrationData}
            >
              {isLoading ? "Сохранение..." : "Сохранить"}
            </button>
          </div>
        ) : (
          <div className="text-center py-[20px]">
            <p className="font-['Montserrat'] text-[14px] text-[#51607D]">
              Нет доступных полей для настройки
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
