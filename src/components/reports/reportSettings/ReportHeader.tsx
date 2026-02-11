import React, { useState } from "react";
import backIcon from "../../../assets/icons/arrow.svg";
import arrowDownIcon from "../../../assets/icons/menu/arrow.svg";
import templateIcon from "../../../assets/icons/reports/template.svg";
import ToggleSwitch from "../../ui/ToggleSwitch";
import { postToApi } from "../../../services/apiClient";

interface ReportHeaderProps {
  // Данные отчета
  reportName?: string;
  reportId?: number; // ID отчета для сохранения шаблона
  reportContext?: string; // Контекст отчета для сохранения в шаблон
  reportFinalModel?: string; // Модель для анализа из отчета
  isActive?: boolean;

  // Состояние загрузки
  isUpdating: boolean;

  // Состояние dropdown
  isDropdownOpen: boolean;

  // Данные для сохранения шаблона
  modeData?: {
    id: number;
    name: string | null;
  } | null;
  modeParams?: any;
  sheetId?: string | null;
  questions?: any[];

  // Обработчики
  onBack: () => void;
  onToggleActive: () => void;
  onSaveReport: () => void;
  onSaveOptions: () => void;
  onNameChange: (newName: string) => void; // Callback для передачи измененного названия
  onShowToast: (message: string) => void; // Callback для показа уведомлений
}

const ReportHeader: React.FC<ReportHeaderProps> = ({
  reportName,
  reportId,
  reportContext,
  reportFinalModel,
  isActive = false,
  isUpdating,
  isDropdownOpen,

  onBack,
  onToggleActive,
  onSaveReport,
  onSaveOptions,
  onNameChange,
  onShowToast,
}) => {
  // Внутреннее состояние для редактирования названия
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState("");
  const [isNameChanged, setIsNameChanged] = useState(false);
  const [savedName, setSavedName] = useState("");

  // Состояния для функционала сохранения шаблона
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);

  // Инициализируем savedName при изменении reportName
  React.useEffect(() => {
    if (reportName) {
      setSavedName(reportName);
    }
  }, [reportName]);

  // Обработчик начала редактирования названия
  const handleStartEditName = () => {
    setEditedName(savedName);
    setIsNameChanged(false);
    setIsEditingName(true);
  };

  // Обработчик изменения названия
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newName = e.target.value;
    setEditedName(newName);
    setIsNameChanged(newName !== savedName);
  };

  // Обработчик нажатия клавиш
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSaveName();
    } else if (e.key === "Escape") {
      handleCancelEdit();
    }
  };

  // Обработчик сохранения названия
  const handleSaveName = () => {
    if (editedName.trim() && isNameChanged) {
      const newName = editedName.trim();
      setSavedName(newName);
      setIsNameChanged(false);
      setIsEditingName(false);
      onNameChange(newName); // Передаем новое название в родительский компонент
    }
  };

  // Обработчик отмены редактирования
  const handleCancelEdit = () => {
    setEditedName(savedName);
    setIsNameChanged(false);
    setIsEditingName(false);
  };

  // Обработчик завершения редактирования (при потере фокуса)
  const handleFinishEdit = () => {
    if (editedName.trim()) {
      const newName = editedName.trim();
      setSavedName(newName);
      setIsNameChanged(false);
      setIsEditingName(false);
      onNameChange(newName); // Передаем новое название в родительский компонент
    } else {
      setIsEditingName(false);
    }
  };

  // Обработчик открытия модального окна сохранения шаблона
  const handleOpenTemplateModal = () => {
    onSaveOptions(); // Закрываем dropdown
    setIsTemplateModalOpen(true);
    setTemplateName("");
  };

  // Обработчик закрытия модального окна сохранения шаблона
  const handleCloseTemplateModal = () => {
    setIsTemplateModalOpen(false);
    setTemplateName("");
  };

  // Обработчик изменения названия шаблона
  const handleTemplateNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTemplateName(e.target.value);
  };

  // Обработчик нажатия клавиш в инпуте названия шаблона
  const handleTemplateNameKeyPress = (
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Enter" && templateName.trim() && !isSavingTemplate) {
      handleSaveTemplate();
    } else if (e.key === "Escape") {
      handleCloseTemplateModal();
    }
  };

  // Обработчик сохранения шаблона
  const handleSaveTemplate = async () => {
    if (!templateName.trim()) {
      onShowToast("Введите название шаблона");
      return;
    }

    if (!reportId) {
      onShowToast("Нет ID отчета для сохранения шаблона");
      return;
    }

    setIsSavingTemplate(true);

    try {
      const requestBody: any = {
        name: templateName.trim(),
        report_id: reportId,
      };
      if (reportContext) requestBody.context = reportContext;
      if (reportFinalModel) requestBody.final_model = reportFinalModel;

      await postToApi('/mode_templates', requestBody);
      onShowToast(`Шаблон "${templateName.trim()}" успешно сохранен`);
      handleCloseTemplateModal();
    } catch (err) {
      let errorMessage = "Произошла ошибка при сохранении шаблона";
      if (err instanceof Error) {
        errorMessage = err.message;
      }

      onShowToast(errorMessage);
    } finally {
      setIsSavingTemplate(false);
    }
  };
  return (
    <div className="flex gap-[11px]">
      {/* Левая часть - название и переключатель активности */}
      <div className="bg-white rounded-[10px] px-[10px] flex items-center justify-between mb-[11px] h-[46px] w-full">
        <div className="flex items-center gap-[10px]">
          <button
            onClick={onBack}
            className="flex items-center justify-center w-[24px] h-[24px] hover:bg-[#F6F6F6] rounded-[4px] transition-colors"
          >
            <img src={backIcon} alt="Назад" className="w-[16px] h-[16px]" />
          </button>
          <div className="w-[1px] h-[24px] bg-[#E0E0E0]"></div>
          <div className="flex items-center gap-[12px]">
            {isEditingName ? (
              <div
                className="relative z-50 flex items-center gap-[6px]"
                data-name-edit
              >
                <input
                  type="text"
                  value={editedName}
                  onChange={handleNameChange}
                  onKeyDown={handleKeyPress}
                  onBlur={handleFinishEdit}
                  onMouseDown={(e) => e.stopPropagation()}
                  className="relative z-20 w-[300px] font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#415170] border-b-[1px] border-[#EFF6FF] focus:outline-none focus:border-[#EFF6FF] pointer-events-auto"
                  autoFocus
                />
              </div>
            ) : null}
            {!isEditingName && (
              <div
                className="relative z-1 flex items-center gap-[8px]"
                data-name-edit
              >
                <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#415170]">
                  {savedName || reportName || "Загрузка..."}
                </span>
                {reportName && (
                  <button
                    onClick={handleStartEditName}
                    onMouseDown={(e) => e.stopPropagation()}
                    className="relative z-5 text-[10px] text-[#0177FB] hover:text-[#0159C7] font-medium pointer-events-auto"
                  >
                    изменить
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Переключатель активности отчета */}
        <div className="flex items-center gap-[8px]">
          <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#415170]">
            Активен
          </span>
          <ToggleSwitch isOn={isActive} onToggle={onToggleActive} />
        </div>
      </div>

      {/* Правая часть - кнопка сохранения */}
      <div className="bg-white rounded-[10px] px-[10px] flex items-center justify-center mb-[11px] h-[46px]">
        {/* Разделенная кнопка "Сохранить отчет" */}
        <div className="relative save-dropdown-container">
          <div className="flex bg-[#EFF6FF] rounded-[6px] overflow-hidden max-h-[40px]">
            {/* Основная кнопка сохранения */}
            <button
              onClick={onSaveReport}
              disabled={isUpdating}
              className={`flex items-center px-[16px] py-[6px] hover:bg-[#D9E7FF] transition-colors whitespace-nowrap ${
                isUpdating ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              {isUpdating ? (
                <>
                  <svg
                    className="animate-spin h-4 w-4 mr-2"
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
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#415170]">
                    Сохранение...
                  </span>
                </>
              ) : (
                <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#415170]">
                  Сохранить отчет
                </span>
              )}
            </button>

            {/* Разделительная линия */}
            <div className="w-[1px] bg-[#D9E7FF] self-stretch"></div>

            {/* Кнопка dropdown */}
            <button
              onClick={onSaveOptions}
              disabled={isUpdating}
              className={`flex items-center justify-center w-[40px] h-[40px] hover:bg-[#D9E7FF] transition-colors ${
                isUpdating ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              <img
                src={arrowDownIcon}
                alt="Опции сохранения"
                className="w-[20px] h-[20px] transform"
              />
            </button>
          </div>

          {/* Выпадающее меню */}
          {isDropdownOpen && (
            <div className="absolute top-full right-0 mt-[4px] bg-white border border-[#EBEDF1] rounded-[8px] shadow-lg z-[100] min-w-[170px]">
              <button
                onClick={handleOpenTemplateModal}
                className="w-[170px] h-[36px] rounded-[6px] px-[12px] text-left text-[12px] font-['Montserrat'] text-[#415170] hover:bg-[#F6F6F6] transition-colors flex items-center gap-[8px] bg-[#FFFFFF]"
              >
                <img
                  src={templateIcon}
                  alt="Шаблон"
                  className="w-[16px] h-[16px]"
                />
                Сохранить шаблон
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Модальное окно сохранения шаблона */}
      {isTemplateModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-[10px] max-w-[400px] w-full max-h-[80vh] overflow-hidden">
            <div className="px-[20px] py-[10px] border-b border-[#EBEDF1]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-['Montserrat'] font-medium text-[16px] leading-[100%] text-[#415170]">
                    Сохранить как шаблон
                  </p>
                </div>
                <button
                  onClick={handleCloseTemplateModal}
                  className="w-[24px] h-[24px] flex items-center justify-center hover:bg-[#F6F6F6] rounded-[4px] transition-colors"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 14 14"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M13 1L1 13M1 1L13 13"
                      stroke="#67758F"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            </div>
            <div className="p-[20px]">
              <div className="space-y-[16px]">
                <div>
                  <label className="block text-[12px] font-['Montserrat'] font-medium text-[#67758F] mb-[2px]">
                    Название шаблона
                  </label>
                  <input
                    type="text"
                    value={templateName}
                    onChange={handleTemplateNameChange}
                    onKeyDown={handleTemplateNameKeyPress}
                    placeholder="Введите название шаблона"
                    className="w-full h-[40px] px-[12px] border border-[#E0E0E0] rounded-[6px] font-['Montserrat'] text-[14px] text-[#415170] placeholder-[#BCBCBC] focus:outline-none focus:border-[#0177FB] transition-colors"
                    autoFocus
                  />
                </div>
              </div>
            </div>
            <div className="px-[20px] py-[10px] border-t border-[#EBEDF1] flex justify-end gap-[12px]">
              <button
                onClick={handleCloseTemplateModal}
                disabled={isSavingTemplate}
                className="px-[16px] py-[8px] bg-[#EFF6FF] text-[#415170] font-['Montserrat'] font-medium text-[12px] leading-[100%] rounded-[6px] hover:bg-[#D9E7FF] transition-colors disabled:opacity-50"
              >
                Отмена
              </button>
              <button
                onClick={handleSaveTemplate}
                disabled={!templateName.trim() || isSavingTemplate}
                className="px-[16px] py-[8px] bg-[#0177FB] text-white font-['Montserrat'] font-medium text-[12px] leading-[100%] rounded-[6px] hover:bg-[#0159C7] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-[8px]"
              >
                {isSavingTemplate && (
                  <svg
                    className="animate-spin h-4 w-4"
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
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                )}
                {isSavingTemplate ? "Сохранение..." : "Сохранить"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportHeader;
