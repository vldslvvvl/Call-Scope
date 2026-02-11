import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import CallTable from "../../../components/CallTable";
import EditReportName from "../../../components/EditReportName";
import CallAnalysisPanel from "../../../components/CallAnalysisPanel";
import {
  CallTypeSection,
  FirstCallFilterSection,
  CallDurationSection,
  ExportFieldsSection,
  ExportAnalysisSection,
  DealConfigSection,
  CustomFieldsSection,
  ConsiderPreviousCallSection,
} from "../../../components/IntegrationSections";
import type { ExportAnalysisSectionRef } from "../../../components/IntegrationSections/ExportAnalysisSection";
import DelayBeforeAnalysisSection from "../../../components/IntegrationSections/DelayBeforeAnalysisSection";
import ResponsibleUsersSection from "../../../components/IntegrationSections/ResponsibleUsersSection";
import BlacklistSection from "../../../components/IntegrationSections/BlacklistSection";
import BitrixEntityFilter from "../../../components/integration/BitrixEntityFilter";
import PipelinesAndStatuses from "../../../components/IntegrationSections/PipelinesAndStatuses";
import ToggleSwitch from "../../../components/ui/ToggleSwitch";
import arrowDownIcon from "../../../assets/icons/menu/arrow.svg";
import templateIcon from "../../../assets/icons/reports/template.svg";
import editIcon from "../../../assets/icons/edit.svg";
import { limits } from "../../../config/limits";
import { fetchModeQuestions } from "../../../components/CallTable/services/tableDataService";
import type {
  ReportApiResponse,
  CallAnalysisResult,
  IntegrationData,
  ParsedReportCrmData,
  CrmField,
  FilterCheckboxes,
  ResponsibleUser,
  BitrixEntity,
  SelectedPipelinesData,
  CrmQuestionData,
  CustomFieldRule,
} from "../types";
import { dealTabs, callTypeTabs } from "../types";

// Извлекает ID Google Sheets из URL или возвращает строку как есть
const extractGoogleSheetId = (input: string): string | null => {
  if (!input) return null;
  const match = input.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : input;
};

// Компонент шапки режима редактирования с хлебными крошками
export const EditModeHeader: React.FC<{
  reportName: string;
  isActive: boolean;
  onBackClick: () => void;
  onBackToView: () => void;
  onToggleActive: () => void;
  onSave: () => void;
  isSaving: boolean;
  isSaveDropdownOpen: boolean;
  onToggleSaveDropdown: () => void;
  onOpenTemplateModal: () => void;
  onOpenEditNameModal: () => void;
  hasUnsavedChanges?: boolean;
}> = ({
  reportName,
  isActive,
  onBackClick,
  onBackToView,
  onToggleActive,
  onSave,
  isSaving,
  isSaveDropdownOpen,
  onToggleSaveDropdown,
  onOpenTemplateModal,
  onOpenEditNameModal,
  hasUnsavedChanges = false,
}) => {
  return (
    <div className="flex gap-[4px] ml-[10px] mr-[10px]">
      {/* Левая часть - хлебные крошки и переключатель активности */}
      <div
        className="bg-white rounded-[10px] flex items-center justify-between h-[46px] w-full overflow-hidden"
        style={{
          boxShadow: "0px 0px 7px 0px rgba(65, 81, 112, 0.22)"
        }}
      >
        <div className="flex items-center h-full">
          {/* Кнопка назад (такая же как в режиме просмотра) */}
          <div
            onClick={onBackClick}
            className="w-[46px] h-[46px] min-w-[46px] flex items-center justify-center hover:bg-[#D9E7FF] transition-colors cursor-pointer group"
          >
            <svg
              className="w-[18px] h-[18px] text-[#415170] group-hover:text-[#2B5CE6] transition-colors"
              viewBox="0 0 24 24"
              fill="none"
            >
              <path
                d="M15 18L9 12L15 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {/* Разделитель */}
          <div className="w-[1px] h-[24px] bg-[#F6F6F6]"></div>

          {/* Хлебные крошки */}
          <div className="px-[10px] flex items-center h-full">
            <button
              onClick={onBackToView}
              className="font-['Montserrat'] font-semibold text-[12px] leading-[100%] text-[#7685A1] hover:text-[#0177FB] transition-colors"
            >
              {reportName || "Загрузка..."}
            </button>
            <span className="mx-[4px] text-[#7685A1] text-[12px]">/</span>
            <span className="font-['Montserrat'] font-semibold text-[12px] leading-[100%] text-[#415170]">
              Редактирование
            </span>
          </div>
        </div>

        {/* Кнопка "Изменить название" и переключатель активности отчета */}
        <div className="flex items-center gap-[8px] px-[10px]">
          <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#415170]">
            Активен
          </span>
          <ToggleSwitch isOn={isActive} onToggle={onToggleActive} />
          <button
            onClick={onOpenEditNameModal}
            className="flex items-center gap-[6px] px-[10px] py-[6px] bg-[#F6F6F6] rounded-[6px] hover:bg-[#EBEDF1] transition-colors"
          >
            <img
              src={editIcon}
              alt="Изменить название"
              className="w-[16px] h-[16px]"
            />
            <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#415170]">
              Изменить название
            </span>
          </button>
        </div>
      </div>

      {/* Правая часть - кнопка сохранения */}
      <div
        className="bg-white rounded-[10px] px-[4px] flex items-center justify-center h-[46px]"
        style={{
          boxShadow: "0px 0px 7px 0px rgba(65, 81, 112, 0.22)"
        }}
      >
        {/* Разделенная кнопка "Сохранить отчет" */}
        <div className="relative save-dropdown-container">
          <div className={`flex rounded-[6px] overflow-hidden max-h-[40px] ${
            hasUnsavedChanges ? "bg-[#0177FB]" : "bg-[#EFF6FF]"
          }`}>
            {/* Основная кнопка сохранения */}
            <button
              onClick={onSave}
              disabled={isSaving}
              className={`flex items-center px-[16px] py-[6px] transition-colors whitespace-nowrap ${
                isSaving ? "opacity-50 cursor-not-allowed"
                : hasUnsavedChanges ? "hover:bg-[#0159C7]" : "hover:bg-[#D9E7FF]"
              }`}
            >
              {isSaving ? (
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
                  <span className={`font-['Montserrat'] font-medium text-[12px] leading-[100%] ${
                    hasUnsavedChanges ? "text-white" : "text-[#415170]"
                  }`}>
                    Сохранение...
                  </span>
                </>
              ) : (
                <span className={`font-['Montserrat'] font-medium text-[12px] leading-[100%] ${
                  hasUnsavedChanges ? "text-white" : "text-[#415170]"
                }`}>
                  Сохранить отчет
                </span>
              )}
            </button>

            {/* Разделительная линия */}
            <div className={`w-[1px] self-stretch ${
              hasUnsavedChanges ? "bg-[#0159C7]" : "bg-[#D9E7FF]"
            }`}></div>

            {/* Кнопка dropdown */}
            <button
              onClick={onToggleSaveDropdown}
              disabled={isSaving}
              className={`flex items-center justify-center w-[40px] h-[40px] transition-colors ${
                isSaving ? "opacity-50 cursor-not-allowed"
                : hasUnsavedChanges ? "hover:bg-[#0159C7]" : "hover:bg-[#D9E7FF]"
              }`}
            >
              <img
                src={arrowDownIcon}
                alt="Опции сохранения"
                className={`w-[20px] h-[20px] transform ${
                  hasUnsavedChanges ? "filter brightness-0 invert" : ""
                }`}
              />
            </button>
          </div>

          {/* Выпадающее меню */}
          {isSaveDropdownOpen && (
            <div className="absolute top-full right-0 mt-[4px] bg-white border border-[#EBEDF1] rounded-[8px] shadow-lg z-[100] min-w-[170px]">
              <button
                onClick={onOpenTemplateModal}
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
    </div>
  );
};

// Компонент AccordionSection
const AccordionSection: React.FC<{
  title: string;
  children: React.ReactNode;
  defaultExpanded?: boolean;
}> = ({ title, children, defaultExpanded = false }) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  return (
    <div className="bg-[#F6F6F6] rounded-[8px]">
      {/* Заголовок аккордеона */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-[14px] h-[40px] hover:bg-[#EBEDF1] transition-colors"
      >
        <span className="font-['Montserrat'] font-semibold text-[16px] leading-[100%] text-[#67758F]">
          {title}
        </span>
        <img
          src={arrowDownIcon}
          alt=""
          className={`w-[20px] h-[20px] transition-transform duration-200 ${
            isExpanded ? "rotate-180" : ""
          }`}
          style={{
            filter: "invert(29%) sepia(15%) saturate(780%) hue-rotate(179deg) brightness(91%) contrast(88%)",
          }}
        />
      </button>

      {/* Содержимое аккордеона - всегда рендерится, но скрывается через CSS для предотвращения размонтирования */}
      <div
        className="grid transition-all duration-200 ease-in-out"
        style={{
          gridTemplateRows: isExpanded ? "1fr" : "0fr",
        }}
      >
        <div className="">
          <div className="px-[10px] pb-[10px] space-y-[20px] pt-[4px]">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

// Компонент режима редактирования
const EditMode: React.FC<{
  reportId?: string;
  companyId?: string;
  onModeToggle: () => void;
  onBackClick: () => void;
  selectedReport: ReportApiResponse | null;
  currentPrompt: string;
  setCurrentPrompt: (prompt: string) => void;
  sheetId: string | null;
  setSheetId: (id: string | null) => void;
  dashboardAnalysisResults: CallAnalysisResult[];
  isDashboardLoading: boolean;
  dashboardCurrentPage: number;
  dashboardLimit: number;
  dashboardTotalPages: number;
  dashboardTotalCount: number;
  dashboardShowArchived: boolean;
  onDashboardPageChange: (page: number) => void;
  onDashboardPreviousPage: () => void;
  onDashboardNextPage: () => void;
  onDashboardLimitChange: (limit: number) => void;
  onDashboardShowArchivedChange: (checked: boolean) => void;
  onDashboardArchiveTask: (taskId: number, isArchived: boolean) => Promise<boolean>;
  onSave: () => void;
  isUpdating: boolean;
  integrationData: IntegrationData | null;
  parsedReportCrmData: ParsedReportCrmData | null;
  onCrmFieldsUpdate: (fields: CrmField[]) => void;
  checkboxes: FilterCheckboxes;
  setCheckboxes: (checkboxes: FilterCheckboxes | ((prev: FilterCheckboxes) => FilterCheckboxes)) => void;
  activeDealTab: string;
  setActiveDealTab: (tab: string) => void;
  selectedNumber: number;
  setSelectedNumber: (num: number) => void;
  activeCallTypeTab: string;
  setActiveCallTypeTab: (tab: string) => void;
  isFirstCallOnly: boolean;
  setIsFirstCallOnly: (value: boolean) => void;
  minDuration: number | null;
  setMinDuration: (duration: number | null) => void;
  maxDuration: number | null;
  setMaxDuration: (duration: number | null) => void;
  responsibleData: ResponsibleUser[];
  responsibleFilterMode: "include" | "exclude";
  isLoadingResponsible: boolean;
  responsibleError: string | null;
  handleResponsibleItemChange: (id: number) => void;
  handleResponsibleFilterModeChange: (mode: "include" | "exclude") => void;
  fetchResponsibleUsers: () => void;
  bitrixEntitiesData: BitrixEntity[];
  handleBitrixEntityChange: (id: number) => void;
  blacklistPhoneNumber: string;
  setBlacklistPhoneNumber: (phone: string) => void;
  blacklistedPhones: { id: number; phone: string }[];
  handleAddToBlacklist: () => void;
  handleRemoveFromBlacklist: (id: number) => void;
  setSelectedPipelinesData: (data: SelectedPipelinesData) => void;
  crmQuestions: CrmQuestionData[];
  setCrmQuestions: (questions: CrmQuestionData[]) => void;
  delayBeforeAnalysis: number | null;
  setDelayBeforeAnalysis: (value: number | null) => void;
  customFieldsRules: CustomFieldRule[];
  setCustomFieldsRules: (rules: CustomFieldRule[]) => void;
  considerPreviousCall: boolean;
  setConsiderPreviousCall: (value: boolean) => void;
  onToggleActive: () => void;
  isSaveDropdownOpen: boolean;
  onToggleSaveDropdown: () => void;
  isTemplateModalOpen: boolean;
  templateName: string;
  setTemplateName: (name: string) => void;
  isSavingTemplate: boolean;
  onOpenTemplateModal: () => void;
  onCloseTemplateModal: () => void;
  onSaveTemplate: () => void;
  isEditNameModalOpen: boolean;
  onOpenEditNameModal: () => void;
  onCloseEditNameModal: () => void;
  onSaveReportName: (newName: string, newDescription: string) => Promise<void>;
  fillWithEmptyRows: (results: CallAnalysisResult[]) => CallAnalysisResult[];
  selectedAudioFile: File | null;
  selectedAudioFileUrl: string | null;
  isAnalyzing: boolean;
  isPollingAnalysis: boolean;
  onAudioFileSelected: (file: File, fileUrl: string) => void;
  onAnalyzeCall: () => void;
  exportAnalysisSectionRef: React.RefObject<ExportAnalysisSectionRef>;
  hasUnsavedChanges?: boolean;
  noteTemplateValue?: string | null;
  onNoteTemplateChange?: (template: string) => void;
}> = ({
  reportId,
  companyId,
  onModeToggle,
  onBackClick,
  selectedReport,
  currentPrompt,
  setCurrentPrompt,
  sheetId,
  setSheetId,
  dashboardAnalysisResults,
  isDashboardLoading,
  dashboardCurrentPage,
  dashboardLimit,
  dashboardTotalPages,
  dashboardTotalCount,
  dashboardShowArchived,
  onDashboardPageChange,
  onDashboardPreviousPage,
  onDashboardNextPage,
  onDashboardLimitChange,
  onDashboardShowArchivedChange,
  onDashboardArchiveTask,
  onSave,
  isUpdating,
  integrationData,
  parsedReportCrmData,
  onCrmFieldsUpdate,
  checkboxes,
  setCheckboxes,
  activeDealTab,
  setActiveDealTab,
  selectedNumber,
  setSelectedNumber,
  activeCallTypeTab,
  setActiveCallTypeTab,
  isFirstCallOnly,
  setIsFirstCallOnly,
  minDuration,
  setMinDuration,
  maxDuration,
  setMaxDuration,
  responsibleData,
  responsibleFilterMode,
  isLoadingResponsible,
  responsibleError,
  handleResponsibleItemChange,
  handleResponsibleFilterModeChange,
  fetchResponsibleUsers,
  bitrixEntitiesData,
  handleBitrixEntityChange,
  blacklistPhoneNumber,
  setBlacklistPhoneNumber,
  blacklistedPhones,
  handleAddToBlacklist,
  handleRemoveFromBlacklist,
  setSelectedPipelinesData,
  crmQuestions,
  setCrmQuestions,
  delayBeforeAnalysis,
  setDelayBeforeAnalysis,
  customFieldsRules,
  setCustomFieldsRules,
  considerPreviousCall,
  setConsiderPreviousCall,
  onToggleActive,
  isSaveDropdownOpen,
  onToggleSaveDropdown,
  isTemplateModalOpen,
  templateName,
  setTemplateName,
  isSavingTemplate,
  onOpenTemplateModal,
  onCloseTemplateModal,
  onSaveTemplate,
  isEditNameModalOpen,
  onOpenEditNameModal,
  onCloseEditNameModal,
  onSaveReportName,
  fillWithEmptyRows,
  selectedAudioFile,
  selectedAudioFileUrl,
  isAnalyzing,
  isPollingAnalysis,
  onAudioFileSelected,
  onAnalyzeCall,
  exportAnalysisSectionRef,
  hasUnsavedChanges = false,
  noteTemplateValue,
  onNoteTemplateChange,
}) => {
  // Состояние для активного таба (восстанавливаем из localStorage или используем "questions" по умолчанию)
  const [activeTab, setActiveTab] = useState<string>(() => {
    try {
      const savedTab = localStorage.getItem("reportEditMode_activeTab");
      // Проверяем, что сохраненный таб валиден
      if (savedTab && ["questions", "filters", "general"].includes(savedTab)) {
        return savedTab;
      }
    } catch (error) {
      // Игнорируем ошибки localStorage
    }
    return "questions";
  });

  // Сохраняем активный таб в localStorage при его изменении
  useEffect(() => {
    try {
      localStorage.setItem("reportEditMode_activeTab", activeTab);
    } catch (error) {
      // Игнорируем ошибки localStorage
    }
  }, [activeTab]);

  // Refs для табов
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const questionsTabRef = useRef<HTMLButtonElement>(null);
  const filtersTabRef = useRef<HTMLButtonElement>(null);
  const generalTabRef = useRef<HTMLButtonElement>(null);

  // Состояние для позиции и ширины белого контейнера
  const [shadowCoverPosition, setShadowCoverPosition] = useState<{
    left: number;
    width: number;
  } | null>(null);

  // Состояние для количества вопросов
  const [questionsCount, setQuestionsCount] = useState<number>(0);

  // Состояние для выбранной модели анализа (по умолчанию "Речка PRO")
  // В будущем будет возможность изменять модель, поэтому используем useState
  const [selectedModel] = useState<string>("Речка PRO");

  // Мемоизируем результат fillWithEmptyRows, чтобы избежать лишних ре-рендеров и запросов
  const memoizedAnalysisResults = useMemo(() => {
    return fillWithEmptyRows(dashboardAnalysisResults);
  }, [dashboardAnalysisResults, fillWithEmptyRows]);

  // Функция для загрузки количества вопросов
  const fetchQuestionsCount = useCallback(async () => {
    if (!selectedReport?.id) {
      setQuestionsCount(0);
      return;
    }

    try {
      // ДЕМО-РЕЖИМ: Используем моковые данные вместо API запроса
      // Загружаем вопросы для режима редактирования (isMain = false, calc_type=ai и calc_type=formula)
      const questions = await fetchModeQuestions(selectedReport.id, false);
      
      // Подсчитываем количество вопросов (только AI и formula)
      const totalCount = questions.length;
      
      setQuestionsCount(totalCount);
    } catch (error) {
      // В случае ошибки просто не обновляем счетчик
    }
  }, [selectedReport?.id]);

  // Загружаем количество вопросов при изменении reportId или при активации таба "Вопросы"
  useEffect(() => {
    if (selectedReport?.id) {
      fetchQuestionsCount();
    }
  }, [selectedReport?.id, fetchQuestionsCount]);

  // Обновляем позицию белого контейнера при смене активного таба
  useEffect(() => {
    const updateShadowCoverPosition = () => {
      let activeTabRef: React.RefObject<HTMLButtonElement> | null = null;

      if (activeTab === "questions") {
        activeTabRef = questionsTabRef;
      } else if (activeTab === "filters") {
        activeTabRef = filtersTabRef;
      } else if (activeTab === "general") {
        activeTabRef = generalTabRef;
      }

      if (activeTabRef?.current && tabsContainerRef?.current) {
        const tabRect = activeTabRef.current.getBoundingClientRect();
        const containerRect = tabsContainerRef.current.getBoundingClientRect();

        setShadowCoverPosition({
          left: tabRect.left - containerRect.left,
          width: tabRect.width,
        });
      }
    };

    // Обновляем позицию сразу и после небольшой задержки (для случаев, когда DOM еще не обновился)
    updateShadowCoverPosition();
    const timeoutId = setTimeout(updateShadowCoverPosition, 0);

    return () => clearTimeout(timeoutId);
  }, [activeTab]);

  return (
    <div className="h-full flex flex-col pt-[10px] overflow-hidden">
      {/* Шапка с хлебными крошками */}
      <EditModeHeader
        reportName={selectedReport?.name || "Отчет"}
        isActive={selectedReport?.active || false}
        onBackClick={onBackClick}
        onBackToView={onModeToggle}
        onToggleActive={onToggleActive}
        onSave={onSave}
        isSaving={isUpdating}
        isSaveDropdownOpen={isSaveDropdownOpen}
        onToggleSaveDropdown={onToggleSaveDropdown}
        onOpenTemplateModal={onOpenTemplateModal}
        onOpenEditNameModal={onOpenEditNameModal}
        hasUnsavedChanges={hasUnsavedChanges}
      />

      {/* Основное содержимое */}
      <div className="flex-1 flex flex-col overflow-hidden pl-[10px] pr-[10px] pt-[10px]">
        {/* Обертка для табов и контента */}
        <div className="flex-1 flex flex-col relative min-h-0">
          {/* Табы */}
          <div ref={tabsContainerRef} className="flex gap-[1px] relative z-10">
            <button
              ref={questionsTabRef}
              onClick={() => setActiveTab("questions")}
              className={`w-[180px] h-[40px] font-['Montserrat'] font-medium text-[14px] leading-[100%] rounded-t-[8px] transition-colors flex items-center justify-between pl-[14px] pr-[14px] relative ${
                activeTab === "questions"
                  ? "bg-[#FFFFFF] text-[#67758F] z-20"
                  : "text-[#67758F] hover:bg-[#F6F6F6]"
              }`}
            >
              {activeTab === "questions" && (
                <div
                  className="absolute inset-0 rounded-t-[8px] pointer-events-none z-[-1] bg-white"
                  style={{
                    filter: "drop-shadow(0px -1px 2px rgba(65, 81, 112, 0.22))"
                  }}
                />

              )}
              <span>Вопросы</span>
              {questionsCount > 0 && (
                <span
                  className={`min-w-[14px] h-[14px] rounded-[5px] flex items-center justify-center font-['Montserrat'] font-medium text-[12px] leading-[100%] px-[3px] ${
                    questionsCount > limits.maxQuestionsCount
                      ? "bg-[#FF4C00] text-white"
                      : activeTab === "questions"
                      ? "bg-[#0177FB] text-white"
                      : "bg-[#7685A1] text-white"
                  }`}
                >
                  {questionsCount} / {limits.maxQuestionsCount}
                </span>
              )}
            </button>
            <button
              ref={filtersTabRef}
              onClick={() => setActiveTab("filters")}
              className={`w-[180px] h-[40px] font-['Montserrat'] font-medium text-[14px] leading-[100%] rounded-t-[8px] transition-colors flex items-center justify-start pl-[14px] gap-[6px] relative ${
                activeTab === "filters"
                  ? "bg-[#FFFFFF] text-[#67758F] z-20"
                  : "text-[#67758F] hover:bg-[#F6F6F6]"
              }`}
            >
              {activeTab === "filters" && (
                <div
                  className="absolute inset-0 rounded-t-[8px] pointer-events-none z-[-1] bg-white"
                  style={{
                    filter: "drop-shadow(0px -1px 2px rgba(65, 81, 112, 0.22))"
                  }}
                />
              )}
              Фильтры CRM
            </button>
            <button
              ref={generalTabRef}
              onClick={() => setActiveTab("general")}
              className={`w-[180px] h-[40px] font-['Montserrat'] font-medium text-[14px] leading-[100%] rounded-t-[8px] transition-colors flex items-center justify-start pl-[14px] gap-[6px] relative ${
                activeTab === "general"
                  ? "bg-[#FFFFFF] text-[#67758F] z-20"
                  : "text-[#67758F] hover:bg-[#F6F6F6]"
              }`}
            >
              {activeTab === "general" && (
                <div
                  className="absolute inset-0 rounded-t-[8px] pointer-events-none z-[-1] bg-white"
                  style={{
                    filter: "drop-shadow(0px -1px 2px rgba(65, 81, 112, 0.22))"
                  }}
                />
              )}
              Настройки
            </button>
          </div>

          {/* Белый контейнер для скрытия нижней тени активного таба */}
          {shadowCoverPosition && (
            <div
              className="h-[5px] bg-white absolute z-[25]"
              style={{
                left: `${shadowCoverPosition.left}px`,
                width: `${shadowCoverPosition.width}px`,
                top: "40px"
              }}
            />
          )}

          {/* Обертка с тенью для активного таба и контента */}
          <div
            className={`flex-1 bg-white rounded-[8px] relative overflow-hidden mt-[-1px] min-h-0 ${
              activeTab === "questions" ? "rounded-tl-none" : ""
            }`}
            style={{
              boxShadow: "0px 0px 7px 0px rgba(65, 81, 112, 0.22)"
            }}
          >
          {activeTab === "general" && (
            <div className="h-full overflow-auto p-[10px]">
              <div className="p-[10px] bg-[#F6F6F6] rounded-[8px] h-full space-y-[10px]">
                {/* Секция "Анализ" */}
                <div className="bg-[#FFFFFF] rounded-[8px] py-[10px]">
                  {/* Заголовок */}
                  <div className="border-b border-[#EBEDF1] pb-[10px] mb-[10px]">
                    <div className="flex items-center justify-between mx-[10px]">
                      <p className="font-['Montserrat'] font-medium text-[14px] leading-[100%] text-[#415170]">
                        Анализ
                      </p>
                    </div>
                  </div>

                  <div>
                    {/* Дропдаун для выбора модели анализа (read-only) */}
                    <div className="relative mx-[10px]">
                      <button
                        type="button"
                        disabled
                        className="w-full h-[38px] px-[12px] bg-[#EFF6FF] border border-[transparent] rounded-[6px] text-left outline-none flex items-center justify-between opacity-50 cursor-not-allowed"
                      >
                        <span className="font-['Montserrat'] text-[14px] text-[#415170]">
                          {selectedModel}
                        </span>
                        <img
                          src={arrowDownIcon}
                          alt=""
                          className="w-[20px] h-[20px] opacity-50"
                          style={{
                            filter: "invert(29%) sepia(15%) saturate(780%) hue-rotate(179deg) brightness(91%) contrast(88%)",
                          }}
                        />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Секция "Выгрузка в гугл таблицу" */}
                <div className="bg-[#FFFFFF] rounded-[8px] py-[10px]">
                  {/* Заголовок */}
                  <div className="border-b border-[#EBEDF1] pb-[10px] mb-[10px]">
                    <div className="flex items-center justify-between mx-[10px]">
                      <p className="font-['Montserrat'] font-medium text-[14px] leading-[100%] text-[#415170]">
                        Выгрузка в гугл таблицу
                      </p>
                    </div>
                  </div>

                  <div className="mx-[10px]">
                    {/* Инпут для sheet_id */}
                    <label className="block text-[12px] font-['Montserrat'] font-regular text-[#4A4A4A] mb-[4px] ml-[4px]">
                      Google таблица
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={sheetId || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          if (!value) {
                            setSheetId(null);
                          } else {
                            setSheetId(extractGoogleSheetId(value));
                          }
                        }}
                        placeholder="Вставьте ссылку на Google таблицу"
                        className="bg-[#F6F6F6] w-full h-[38px] px-[12px] pr-[40px] border border-[transparent] rounded-[6px] font-['Montserrat'] text-[14px] text-[#415170] placeholder-[#BCBCBC] focus:outline-none focus:border-[#0177FB] transition-colors"
                      />
                      {sheetId && (
                        <a
                          href={`https://docs.google.com/spreadsheets/d/${sheetId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="absolute right-[10px] top-1/2 -translate-y-1/2 text-[#0177FB] hover:text-[#0159C7] transition-colors"
                          title="Открыть таблицу"
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                            <polyline points="15 3 21 3 21 9" />
                            <line x1="10" y1="14" x2="21" y2="3" />
                          </svg>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "questions" && (
            <div className="h-full flex flex-col">
              {selectedReport ? (
                <>
                  {/* Панель анализа звонков */}
                  <CallAnalysisPanel
                    selectedAudioFile={selectedAudioFile}
                    selectedAudioFileUrl={selectedAudioFileUrl}
                    isAnalyzing={isAnalyzing}
                    isPollingAnalysis={isPollingAnalysis}
                    onAudioFileSelected={onAudioFileSelected}
                    onAnalyzeCall={onAnalyzeCall}
                    context={currentPrompt}
                    onUpdateContext={setCurrentPrompt}
                  />

                  {/* Таблица звонков */}
                  <div className="flex-1 min-h-0">
                    <CallTable
                      showAddColumnButtons={true}
                      hideHeader={true}
                      hideEmptyState={true}
                      analysisResults={memoizedAnalysisResults}
                      reportId={selectedReport.id}
                      limit={dashboardLimit}
                      onLimitChange={onDashboardLimitChange}
                      currentPage={dashboardCurrentPage}
                      totalPages={dashboardTotalPages}
                      totalCount={dashboardTotalCount}
                      onPageChange={onDashboardPageChange}
                      onPreviousPage={onDashboardPreviousPage}
                      onNextPage={onDashboardNextPage}
                      onArchiveTask={onDashboardArchiveTask}
                      isLoading={isDashboardLoading}
                      reportName={selectedReport.name || ""}
                      showArchived={dashboardShowArchived}
                      onShowArchivedChange={onDashboardShowArchivedChange}
                      allReports={[]}
                      selectedReportId={selectedReport.id}
                      onReportSelect={() => {}}
                      companyId={companyId}
                      isMain={false}
                      integrationServiceName={integrationData?.service_name}
                      // Убираем onRefreshData и onViewSaved чтобы предотвратить лишние запросы
                      // Обновление данных будет происходить только после успешного анализа
                      // через shouldRefreshDashboardRef
                    />
                  </div>
                </>
              ) : (
                <div className="p-[20px]">
                  <p className="text-[14px] text-[#67758F]">
                    Загрузка данных отчета...
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === "filters" && (
            <div className="h-full overflow-auto">
              <div className="bg-[#FFFFFF] rounded-[8px] p-[10px] h-full">
                <div className="space-y-[14px] min-h-full">
                  {/* Секция "Основные настройки CRM" */}
                  {integrationData &&
                    ["amocrm", "bitrix24"].includes(integrationData.service_name) && (
                      <AccordionSection
                        title="Основные настройки CRM"
                        defaultExpanded={true}
                      >
                        {/* Выгрузка полей */}
                        <ExportFieldsSection
                          systemFields={checkboxes}
                          onFieldToggle={(fieldName, value) => {
                            setCheckboxes((prev: typeof checkboxes) => ({
                              ...prev,
                              [fieldName]: value,
                            }));
                          }}
                          currentIntegrationType={integrationData.service_name}
                          crm_data={
                            parsedReportCrmData ||
                            (integrationData.data
                              ? JSON.parse(integrationData.data).crm_data
                              : null)
                          }
                          onCrmFieldsUpdate={onCrmFieldsUpdate}
                          integrationId={integrationData.id.toString()}
                          crmQuestions={crmQuestions}
                          onCrmQuestionsUpdate={setCrmQuestions}
                        />

                        {/* Выгружать анализ примечанием в CRM */}
                        <ExportAnalysisSection
                          ref={exportAnalysisSectionRef}
                          reportId={selectedReport?.id}
                          writeNote={checkboxes.writeNote}
                          setWriteNote={(value) =>
                            setCheckboxes((prev: typeof checkboxes) => ({
                              ...prev,
                              writeNote: value,
                            }))
                          }
                          noteTemplate={noteTemplateValue}
                          onNoteTemplateChange={onNoteTemplateChange}
                        />

                        {/* Настройка определения сделки (только для AmoCRM) */}
                        {integrationData.service_name === "amocrm" && (
                          <DealConfigSection
                            dealTabs={dealTabs}
                            activeDealTab={activeDealTab}
                            setActiveDealTab={setActiveDealTab}
                            selectedNumber={selectedNumber}
                            setSelectedNumber={setSelectedNumber}
                            writeNote={checkboxes.writeNote}
                            setWriteNote={(value) =>
                              setCheckboxes((prev: typeof checkboxes) => ({
                                ...prev,
                                writeNote: value,
                              }))
                            }
                          />
                        )}
                      </AccordionSection>
                    )}

                  {/* Секция "Фильтры" */}
                  <AccordionSection
                    title="Фильтры"
                    defaultExpanded={true}
                  >
                    {/* Фильтр первого звонка */}
                    <FirstCallFilterSection
                      isFirstCallOnly={isFirstCallOnly}
                      setIsFirstCallOnly={setIsFirstCallOnly}
                    />

                    {/* По типу звонка */}
                    <CallTypeSection
                      callTypeTabs={callTypeTabs}
                      activeCallTypeTab={activeCallTypeTab}
                      setActiveCallTypeTab={setActiveCallTypeTab}
                    />

                    {/* По длительности звонка */}
                    <CallDurationSection
                      minDuration={minDuration}
                      maxDuration={maxDuration}
                      setMinDuration={setMinDuration}
                      setMaxDuration={setMaxDuration}
                    />

                    {/* По ответственным */}
                    {integrationData &&
                      ["amocrm", "bitrix24"].includes(integrationData.service_name) && (
                        <ResponsibleUsersSection
                          responsibleUsers={responsibleData}
                          responsibleFilterMode={responsibleFilterMode}
                          handleResponsibleItemChange={handleResponsibleItemChange}
                          handleResponsibleFilterModeChange={
                            handleResponsibleFilterModeChange
                          }
                          fetchResponsibleUsers={fetchResponsibleUsers}
                          isFetchingResponsibleUsers={isLoadingResponsible}
                          responsibleUsersError={responsibleError}
                        />
                      )}

                    {/* По воронке и этапам воронки */}
                    {integrationData &&
                      ["amocrm", "bitrix24"].includes(integrationData.service_name) && (
                        <PipelinesAndStatuses
                          currentIntegrationType={
                            integrationData.service_name as "amocrm" | "bitrix24"
                          }
                          integrationId={integrationData.id.toString()}
                          reportId={reportId}
                          onDataUpdate={(data) => setSelectedPipelinesData(data)}
                        />
                      )}

                    {/* По полям CRM */}
                    {integrationData &&
                      ["amocrm", "bitrix24"].includes(integrationData.service_name) && (
                        <CustomFieldsSection
                          currentIntegrationType={integrationData.service_name}
                          integrationId={integrationData.id.toString()}
                          onRulesUpdate={(rules) => {
                            setCustomFieldsRules(rules);
                          }}
                          savedRules={customFieldsRules}
                        />
                      )}

                    {/* Фильтр по сущности Битрикс (только для Bitrix24) */}
                    {integrationData &&
                      integrationData.service_name === "bitrix24" && (
                        <BitrixEntityFilter
                          entities={bitrixEntitiesData}
                          onEntityChange={handleBitrixEntityChange}
                        />
                      )}
                  </AccordionSection>

                  {/* Секция "Дополнительные настройки CRM" */}
                  {integrationData &&
                    ["amocrm", "bitrix24"].includes(integrationData.service_name) && (
                      <AccordionSection
                        title="Дополнительные настройки CRM"
                        defaultExpanded={true}
                      >
                        {/* Задержка перед анализом */}
                        <DelayBeforeAnalysisSection
                          delayValue={delayBeforeAnalysis}
                          setDelayValue={setDelayBeforeAnalysis}
                        />

                        {/* Анализировать звонок на основе предыдущего */}
                        <ConsiderPreviousCallSection
                          considerPreviousCall={considerPreviousCall}
                          setConsiderPreviousCall={setConsiderPreviousCall}
                        />

                        {/* Черный список */}
                        <BlacklistSection
                          blacklistPhoneNumber={blacklistPhoneNumber}
                          setBlacklistPhoneNumber={setBlacklistPhoneNumber}
                          blacklistedPhones={blacklistedPhones}
                          handleAddToBlacklist={handleAddToBlacklist}
                          handleRemoveFromBlacklist={handleRemoveFromBlacklist}
                        />
                      </AccordionSection>
                    )}
                </div>
              </div>
            </div>
          )}
          </div>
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
                  onClick={onCloseTemplateModal}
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
                    onChange={(e) => setTemplateName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && templateName.trim() && !isSavingTemplate) {
                        onSaveTemplate();
                      } else if (e.key === "Escape") {
                        onCloseTemplateModal();
                      }
                    }}
                    placeholder="Введите название шаблона"
                    className="w-full h-[40px] px-[12px] border border-[#E0E0E0] rounded-[6px] font-['Montserrat'] text-[14px] text-[#415170] placeholder-[#BCBCBC] focus:outline-none focus:border-[#0177FB] transition-colors"
                    autoFocus
                  />
                </div>
              </div>
            </div>
            <div className="px-[20px] py-[10px] border-t border-[#EBEDF1] flex justify-end gap-[12px]">
              <button
                onClick={onCloseTemplateModal}
                disabled={isSavingTemplate}
                className="px-[16px] py-[8px] bg-[#EFF6FF] text-[#415170] font-['Montserrat'] font-medium text-[12px] leading-[100%] rounded-[6px] hover:bg-[#D9E7FF] transition-colors disabled:opacity-50"
              >
                Отмена
              </button>
              <button
                onClick={onSaveTemplate}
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

      {/* Модальное окно редактирования названия */}
      <EditReportName
        isOpen={isEditNameModalOpen}
        onClose={onCloseEditNameModal}
        currentName={selectedReport?.name || ""}
        currentDescription={selectedReport?.description || ""}
        onSave={onSaveReportName}
      />
    </div>
  );
};

export default EditMode;
