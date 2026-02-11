import React, { useState, useEffect } from "react";
import { useCompany } from "../CompanyContext";
import { updateCompany } from "../../../services/demo/userService";
import Toast from "../../../components/ui/Toast";
import { logger } from "../../../utils/logger";

/**
 * Виджет данных компании
 * Позволяет редактировать название компании и юридическое лицо
 */
const CompanyDataWidget: React.FC = () => {
  const { company, isLoading, refetchCompany } = useCompany();
  const [companyName, setCompanyName] = useState("");
  const [firmName, setFirmName] = useState("");
  const [originalCompanyName, setOriginalCompanyName] = useState("");
  const [originalFirmName, setOriginalFirmName] = useState("");
  const [isSavingName, setIsSavingName] = useState(false);
  const [isSavingFirm, setIsSavingFirm] = useState(false);
  const [hoveredField, setHoveredField] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // Загружаем данные компании в форму при изменении company
  useEffect(() => {
    if (company) {
      setCompanyName(company.name || "");
      setFirmName(company.firm_name || "");
      setOriginalCompanyName(company.name || "");
      setOriginalFirmName(company.firm_name || "");
    }
  }, [company]);

  const handleSaveName = async () => {
    if (!company || !companyName.trim()) return;

    try {
      setIsSavingName(true);
      await updateCompany(company.id, {
        name: companyName,
        firm_name: company.firm_name,
      });

      await refetchCompany();
      setOriginalCompanyName(companyName);
      setFocusedField(null);
      (document.activeElement as HTMLElement)?.blur();
      setToastMessage("Название компании обновлено");
      setShowToast(true);
    } catch (error) {
      logger.error("Ошибка при сохранении названия компании:", error);
      setToastMessage("Ошибка при сохранении");
      setShowToast(true);
    } finally {
      setIsSavingName(false);
    }
  };

  const handleSaveFirm = async () => {
    if (!company || !firmName.trim()) return;

    try {
      setIsSavingFirm(true);
      await updateCompany(company.id, {
        name: company.name,
        firm_name: firmName,
      });

      await refetchCompany();
      setOriginalFirmName(firmName);
      setFocusedField(null);
      (document.activeElement as HTMLElement)?.blur();
      setToastMessage("Юр. лицо обновлено");
      setShowToast(true);
    } catch (error) {
      logger.error("Ошибка при сохранении юр. лица:", error);
      setToastMessage("Ошибка при сохранении");
      setShowToast(true);
    } finally {
      setIsSavingFirm(false);
    }
  };

  const isNameChanged = companyName !== originalCompanyName;
  const isFirmChanged = firmName !== originalFirmName;

  if (isLoading) {
    return (
      <div className="bg-white rounded-[10px] p-[10px] w-full h-full">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3"></div>
          <div className="h-10 bg-gray-200 rounded"></div>
          <div className="h-10 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="bg-white rounded-[10px] p-[10px] w-full h-full">
        <p className="text-[#7685A1] text-[14px]">
          Информация о компании недоступна
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-[10px] p-[10px] w-full h-full flex flex-col">
        <h2 className="font-['Montserrat'] font-semibold text-[14px] leading-[100%] text-[#415170] mb-[10px]">
          Данные компании
        </h2>
        <div className="w-full h-[1px] bg-[#EBEDF1] mb-[16px]"></div>

        {/* Форма */}
        <div className="space-y-[16px] flex-grow">
          {/* Поле "Название компании" */}
          <div>
            <label className="block font-['Montserrat'] font-regular text-[14px] leading-[100%] text-[#415170] mb-[8px] ml-[6px]">
              Название компании
            </label>
            <div
              className="relative"
              onMouseEnter={() => setHoveredField("name")}
              onMouseLeave={() => setHoveredField(null)}
            >
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                onFocus={() => setFocusedField("name")}
                onBlur={() => {
                  setFocusedField(null);
                  // Если значение изменилось, но не сохранено - возвращаем обратно
                  if (companyName !== originalCompanyName) {
                    setCompanyName(originalCompanyName);
                  }
                }}
                placeholder="Имя компании"
                className={`w-full px-[10px] py-[10px] pr-[110px] rounded-[8px] font-['Montserrat'] font-medium text-[12px] text-[#415170] border border-transparent transition-colors ${
                  focusedField === "name" || hoveredField === "name" || isNameChanged
                    ? "bg-[#FAFAFA]"
                    : "bg-[#F6F6F6]"
                } focus:outline-none`}
              />
              {/* Иконка редактирования при hover */}
              {hoveredField === "name" && !isNameChanged && !isSavingName && focusedField !== "name" && (
                <div className="absolute right-[10px] top-1/2 transform -translate-y-1/2 text-[#7685A1] pointer-events-none">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M11.3333 2.00004C11.5084 1.82494 11.716 1.68605 11.9447 1.59129C12.1735 1.49653 12.4188 1.44775 12.6667 1.44775C12.9145 1.44775 13.1598 1.49653 13.3886 1.59129C13.6174 1.68605 13.8249 1.82494 14 2.00004C14.1751 2.17513 14.314 2.38268 14.4088 2.61147C14.5036 2.84026 14.5523 3.08558 14.5523 3.33337C14.5523 3.58117 14.5036 3.82649 14.4088 4.05528C14.314 4.28407 14.1751 4.49162 14 4.66671L5 13.6667L1.33333 14.6667L2.33333 11L11.3333 2.00004Z"
                      stroke="currentColor"
                      strokeWidth="1.33333"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              )}
              {/* Кнопка сохранения при изменении */}
              {isNameChanged && !isSavingName && (
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleSaveName}
                  className="absolute right-[10px] top-1/2 transform -translate-y-1/2 flex items-center gap-[4px] text-[#0177FB] hover:text-[#0159C7] transition-colors"
                >
                  <span className="font-['Montserrat'] font-medium text-[12px]">
                    Сохранить
                  </span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M12.6667 14H3.33333C2.97971 14 2.64057 13.8595 2.39052 13.6095C2.14048 13.3594 2 13.0203 2 12.6667V3.33333C2 2.97971 2.14048 2.64057 2.39052 2.39052C2.64057 2.14048 2.97971 2 3.33333 2H10L14 6V12.6667C14 13.0203 13.8595 13.3594 13.6095 13.6095C13.3594 13.8595 13.0203 14 12.6667 14Z"
                      stroke="currentColor"
                      strokeWidth="1.33333"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M11.3333 14V8.66667H4.66667V14"
                      stroke="currentColor"
                      strokeWidth="1.33333"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M4.66667 2V6H10"
                      stroke="currentColor"
                      strokeWidth="1.33333"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              )}
              {/* Индикатор загрузки */}
              {isSavingName && (
                <div className="absolute right-[10px] top-1/2 transform -translate-y-1/2">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-[#0177FB] border-t-transparent"></div>
                </div>
              )}
            </div>
          </div>

          {/* Поле "Юр. Лицо" */}
          <div>
            <label className="block font-['Montserrat'] font-regular text-[14px] leading-[100%] text-[#415170] mb-[8px] ml-[6px]">
              Юр. Лицо
            </label>
            <div
              className="relative"
              onMouseEnter={() => setHoveredField("firm")}
              onMouseLeave={() => setHoveredField(null)}
            >
              <input
                type="text"
                value={firmName}
                onChange={(e) => setFirmName(e.target.value)}
                onFocus={() => setFocusedField("firm")}
                onBlur={() => {
                  setFocusedField(null);
                  // Если значение изменилось, но не сохранено - возвращаем обратно
                  if (firmName !== originalFirmName) {
                    setFirmName(originalFirmName);
                  }
                }}
                placeholder="Название фирмы"
                className={`w-full px-[10px] py-[10px] pr-[110px] rounded-[8px] font-['Montserrat'] font-medium text-[12px] text-[#415170] border border-transparent transition-colors ${
                  focusedField === "firm" || hoveredField === "firm" || isFirmChanged
                    ? "bg-[#FAFAFA]"
                    : "bg-[#F6F6F6]"
                } focus:outline-none`}
              />
              {/* Иконка редактирования при hover */}
              {hoveredField === "firm" && !isFirmChanged && !isSavingFirm && focusedField !== "firm" && (
                <div className="absolute right-[10px] top-1/2 transform -translate-y-1/2 text-[#7685A1] pointer-events-none">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M11.3333 2.00004C11.5084 1.82494 11.716 1.68605 11.9447 1.59129C12.1735 1.49653 12.4188 1.44775 12.6667 1.44775C12.9145 1.44775 13.1598 1.49653 13.3886 1.59129C13.6174 1.68605 13.8249 1.82494 14 2.00004C14.1751 2.17513 14.314 2.38268 14.4088 2.61147C14.5036 2.84026 14.5523 3.08558 14.5523 3.33337C14.5523 3.58117 14.5036 3.82649 14.4088 4.05528C14.314 4.28407 14.1751 4.49162 14 4.66671L5 13.6667L1.33333 14.6667L2.33333 11L11.3333 2.00004Z"
                      stroke="currentColor"
                      strokeWidth="1.33333"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              )}
              {/* Кнопка сохранения при изменении */}
              {isFirmChanged && !isSavingFirm && (
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleSaveFirm}
                  className="absolute right-[10px] top-1/2 transform -translate-y-1/2 flex items-center gap-[4px] text-[#0177FB] hover:text-[#0159C7] transition-colors"
                >
                  <span className="font-['Montserrat'] font-medium text-[12px]">
                    Сохранить
                  </span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M12.6667 14H3.33333C2.97971 14 2.64057 13.8595 2.39052 13.6095C2.14048 13.3594 2 13.0203 2 12.6667V3.33333C2 2.97971 2.14048 2.64057 2.39052 2.39052C2.64057 2.14048 2.97971 2 3.33333 2H10L14 6V12.6667C14 13.0203 13.8595 13.3594 13.6095 13.6095C13.3594 13.8595 13.0203 14 12.6667 14Z"
                      stroke="currentColor"
                      strokeWidth="1.33333"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M11.3333 14V8.66667H4.66667V14"
                      stroke="currentColor"
                      strokeWidth="1.33333"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M4.66667 2V6H10"
                      stroke="currentColor"
                      strokeWidth="1.33333"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              )}
              {/* Индикатор загрузки */}
              {isSavingFirm && (
                <div className="absolute right-[10px] top-1/2 transform -translate-y-1/2">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-[#0177FB] border-t-transparent"></div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Toast уведомление */}
      <Toast
        message={toastMessage}
        visible={showToast}
        onClose={() => setShowToast(false)}
      />
    </>
  );
};

export default CompanyDataWidget;
