import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  useNavigate,
  useParams,
  useLocation,
  useSearchParams,
} from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import { useAuth } from "../../utils/AuthContext";
// import { apiUrls } from "../../config/env"; // Не используется в демо-режиме
import { apiRequest, getFromApi, postToApi, putToApi, patchToApi } from "../../services/demo/apiClient";
import { getSummarizationTasks } from "../../services/demo/summarizationService.ts";
import { fetchReportFull } from "../../services/demo/reportsService";
import {
  fetchModeAnswersByIds as fetchModeAnswersByIdsService,
  fetchIntegration,
  fetchDashboardTasks as fetchDashboardTasksService,
} from "../../services/demo/reportTasksService";
import type { ReportFullParams, ReportFullRequestBody, ViewBatch, FilterBatch, ColumnDisplayBatch } from "../../types/report";
import { buildColumnVisibilitySettings, transformBatchToAnalysisResults, convertBatchQuestionsToModeQuestions, buildTableRowsFromBatchTasks } from "../../utils/reportTransformers";
import type { ModeQuestion, TableRowData } from "../../components/CallTable/types";
import { collectQuestionIds, transformTasksToAnalysisResults, transformAnalyzeDataToCallReport } from "../../utils/taskTransformers";
import { usePaginationHandlers } from "../../hooks/usePagination";
import { usePaginationState } from "../../hooks/usePaginationState";
import { usePolling } from "../../hooks/usePolling";
import { useArchiveTask } from "../../hooks/useArchiveTask";
import { useViewMode, type TempFilter } from "../../hooks/useViewMode";
import { useCRMFilters } from "../../hooks/useCRMFilters";
import { useUnsavedChanges, type ReportSaveableData } from "../../hooks/useUnsavedChanges";
import { logger } from "../../utils/logger";
import EditMode from "./components/EditMode";
import ViewMode from "./components/ViewMode";
import {
  type PageMode,
  type ReportApiResponse,
  type CallAnalysisResult,
  type TaskStatusResponse,
  type TasksListResponse,
  type TaskDataContent,
  type IntegrationData,
  type ParsedReportFilters,
  type AnalysisResult,
} from "./types";

// Интерфейс для ответа от call_analyzes (используется только в ReportPage)
interface CallAnalyzesResponse {
  task_id: number;
}

const ReportPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { reportId } = useParams<{ reportId: string }>();
  const { userData, isLoadingUserData } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // Состояние режима страницы (по умолчанию - просмотр)
  const [pageMode, setPageMode] = useState<PageMode>("view");

  // Проверяем, находимся ли мы в режиме просмотра саммаризации
  const summarizationId = searchParams.get("summarization");
  const isSummarizationMode = !!summarizationId;
  
  // Проверяем, пришли ли мы с дашборда (клик по точке графика)
  const fromDashboard = (location.state as { fromDashboard?: Record<string, unknown> } | null)?.fromDashboard;
  const isChartViewMode = !!fromDashboard;

  // Извлекаем диапазон дат для фильтрации по Task.created (chart mode)
  // Сохраняем в state для пагинации (location.state доступен только при первом рендере)
  const initialChartDateRange = (location.state as { chartDateRange?: { from: string; to: string } } | null)?.chartDateRange;
  const [chartDateRange, setChartDateRange] = useState(initialChartDateRange);

  // Удаляем параметр view из URL при наличии summarization или chart view mode
  useEffect(() => {
    if ((isSummarizationMode || isChartViewMode) && searchParams.has("view")) {
      const newSearchParams = new URLSearchParams(searchParams);
      newSearchParams.delete("view");
      setSearchParams(newSearchParams, { replace: true });
    }
  }, [isSummarizationMode, isChartViewMode, searchParams, setSearchParams]);

  // Извлекаем активное меню из пути URL
  const getActiveMenuFromPath = () => {
    const path = location.pathname.substring(1);
    if (path.startsWith("reports")) {
      return "reports";
    }
    return path || "reports";
  };

  const [activeMenu, setActiveMenu] = useState<string>(getActiveMenuFromPath);

  // Состояния для данных отчета
  const [selectedReport, setSelectedReport] =
    useState<ReportApiResponse | null>(null);
  const [isLoadingReports, setIsLoadingReports] = useState(true);
  const [reportsError, setReportsError] = useState<string | null>(null);

  // Состояния для задач
  const [analysisResults, setAnalysisResults] = useState<CallAnalysisResult[]>(
    []
  );
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [batchQuestions, setBatchQuestions] = useState<ModeQuestion[] | undefined>();
  const [batchTableRows, setBatchTableRows] = useState<TableRowData[] | undefined>();

  // Получаем viewId из URL параметров
  const urlViewId = searchParams.get("view");

  // Проверяем есть ли фильтры из location.state (при переходе с дашборда)
  // Chart mode: chartDateRange ИЛИ tempFilters (может быть пустой массив, но не undefined)
  const locationState = location.state as {
    tempFilters?: Array<unknown>;
    chartDateRange?: { from: string; to: string };
  } | null;
  const hasFiltersFromNavigation = !!(
    locationState?.chartDateRange ||
    locationState?.tempFilters?.length
  );

  // Состояния для пагинации (view mode)
  const {
    currentPage,
    limit,
    totalPages,
    totalCount,
    showArchived,
    setCurrentPage,
    setLimit,
    setTotalPages,
    setTotalCount,
    setShowArchived,
  } = usePaginationState("reportView");

  // Состояние для хранения настроек видимости колонок
  const [columnVisibilitySettings, setColumnVisibilitySettings] =
    useState<Record<string, boolean> | null>(null);

  // Кеш видов из batch endpoint (для checkViewExists)
  const [cachedViews, setCachedViews] = useState<ViewBatch[] | null>(null);

  // Кеш фильтров из batch endpoint (для передачи в FilterPanel)
  const [cachedFilters, setCachedFilters] = useState<FilterBatch[]>([]);

  // Кеш column_displays из batch endpoint (для передачи в FilterPanel)
  // undefined = данные ещё не загружены (FilterPanel будет использовать кэш или API)
  const [cachedColumnDisplays, setCachedColumnDisplays] = useState<ColumnDisplayBatch[] | undefined>(undefined);

  // Получаем начальные фильтры из location.state (при переходе с дашборда)
  const initialFiltersFromState = (location.state as {
    tempFilters?: TempFilter[];
  } | null)?.tempFilters;

  // Hook для управления видами таблицы
  const {
    selectedViewId,
    isCurrentViewPlus,
    isLoadingViewFromUrl,
    lastUsedTempFilters,
    setSelectedViewId,
    setIsCurrentViewPlus,
    setIsLoadingViewFromUrl,
    setLastUsedTempFilters,
    cachedViewLoadedRef,
    lastFetchRequestRef,
    getCachedViewId,
    saveCachedViewId,
    checkViewExists,
    handleInvalidViewId: handleInvalidViewIdFromHook,
    handleViewSettingsLoaded,
  } = useViewMode({
    reportId,
    searchParams,
    setSearchParams,
    hasFiltersFromNavigation,
    initialFiltersFromState,
    isSummarizationMode,
    isChartViewMode,
    cachedViews,
  });

  // Ref-ы для чтения текущих значений view без включения в deps useEffect
  const selectedViewIdRef = useRef(selectedViewId);
  selectedViewIdRef.current = selectedViewId;
  const isCurrentViewPlusRef = useRef(isCurrentViewPlus);
  isCurrentViewPlusRef.current = isCurrentViewPlus;

  // Состояние для поиска
  const [searchQuery, setSearchQuery] = useState<string>("");

  // ==================== СОСТОЯНИЯ ДЛЯ РЕЖИМА РЕДАКТИРОВАНИЯ ====================
  
  // Состояния для общих настроек
  const [currentPrompt, setCurrentPrompt] = useState("");
  const [sheetId, setSheetId] = useState<string | null>(null);
  
  // Состояние для dropdown сохранения
  const [isSaveDropdownOpen, setIsSaveDropdownOpen] = useState(false);
  
  // Состояние для модального окна сохранения шаблона
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  
  // Состояние для модального окна редактирования названия
  const [isEditNameModalOpen, setIsEditNameModalOpen] = useState(false);
  
  // Состояние для Toast уведомлений
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  
  // Состояния для процесса обновления
  const [isUpdatingReport, setIsUpdatingReport] = useState(false);
  
  // ==================== СОСТОЯНИЯ ДЛЯ АНАЛИЗА ЗВОНКОВ ====================
  
  // Состояния для выбранного аудиофайла
  const [selectedAudioFile, setSelectedAudioFile] = useState<File | null>(null);
  const [selectedAudioFileUrl, setSelectedAudioFileUrl] = useState<string | null>(null);
  
  // Состояние для процесса анализа
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const { isPolling: isPollingAnalysis, poll: pollTask } = usePolling(5000);
  
  // Состояния для вкладки "Фильтры CRM"
  const [integrationData, setIntegrationData] = useState<IntegrationData | null>(null);
  const [parsedReportFilters, setParsedReportFilters] = useState<ParsedReportFilters | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [parsedReportSettings, setParsedReportSettings] = useState<any>(null);
  // noteTemplate хранится на уровне ReportPage для отслеживания изменений
  // null = не загружено, "" = пустой шаблон
  const [noteTemplateValue, setNoteTemplateValue] = useState<string | null>(null);

  // ==================== ОТСЛЕЖИВАНИЕ НЕСОХРАНЁННЫХ ИЗМЕНЕНИЙ ====================
  const { hasUnsavedChanges, saveOriginalValues, checkForChanges, markAsSaved } = useUnsavedChanges();
  const lastInitializedReportIdRef = useRef<number | null>(null);

  // Хелпер для нормализации ID ответственных (поддержка number, string, {id: number})
  const normalizeResponsibleIds = (users: unknown[]): number[] => {
    return users
      .map((u: unknown) => {
        if (typeof u === 'object' && u !== null && 'id' in u) {
          return Number((u as { id: number | string }).id);
        }
        return Number(u);
      })
      .filter((id): id is number => !isNaN(id))
      .sort((a, b) => a - b);
  };

  // CRM фильтры из hook
  const {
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
    bitrixEntitiesData,
    blacklistPhoneNumber,
    setBlacklistPhoneNumber,
    blacklistedPhones,
    selectedPipelinesData,
    setSelectedPipelinesData,
    customFieldsRules,
    setCustomFieldsRules,
    crmQuestions,
    setCrmQuestions,
    delayBeforeAnalysis,
    setDelayBeforeAnalysis,
    considerPreviousCall,
    setConsiderPreviousCall,
    parsedReportCrmData,
    setParsedReportCrmData,
    exportAnalysisSectionRef,
    initializeFilterStates,
    fetchResponsibleUsers,
    handleResponsibleItemChange,
    handleResponsibleFilterModeChange,
    handleBitrixEntityChange,
    handleAddToBlacklist,
    handleRemoveFromBlacklist,
    handleCrmFieldsUpdate,
  } = useCRMFilters({
    integrationData,
    parsedReportFilters,
  });
  
  // Состояния для таблицы звонков в дашборде (вкладка "Вопросы")
  const [dashboardAnalysisResults, setDashboardAnalysisResults] = useState<CallAnalysisResult[]>([]);
  const [isDashboardLoading, setIsDashboardLoading] = useState(false);

  // Пагинация дашборда (edit mode)
  const {
    currentPage: dashboardCurrentPage,
    limit: dashboardLimit,
    totalPages: dashboardTotalPages,
    totalCount: dashboardTotalCount,
    showArchived: dashboardShowArchived,
    setCurrentPage: setDashboardCurrentPage,
    setLimit: setDashboardLimit,
    setTotalPages: setDashboardTotalPages,
    setTotalCount: setDashboardTotalCount,
    setShowArchived: setDashboardShowArchived,
  } = usePaginationState("reportSettings");

  // ==================== ФУНКЦИИ ДЛЯ ОТСЛЕЖИВАНИЯ ИЗМЕНЕНИЙ ====================

  // Функция для построения оригинальных значений (из API данных)
  const buildOriginalValues = useCallback((): ReportSaveableData => {
    // noteTemplate из API данных (не из ref)
    const noteTemplateFromAPI = parsedReportSettings?.note_template ?? '';

    // Правильная логика преобразования allowed_call_types (как в initializeFilterStates)
    const callTypes = parsedReportFilters?.allowed_call_types || [];
    let activeCallTypeTabValue = 'all';
    if (callTypes.includes('in') && callTypes.includes('out')) {
      activeCallTypeTabValue = 'all';
    } else if (callTypes.includes('in')) {
      activeCallTypeTabValue = 'in';
    } else if (callTypes.includes('out')) {
      activeCallTypeTabValue = 'out';
    }

    // checkboxes из API данных (не из UI state)
    const systemFields = parsedReportCrmData?.system_fields || [];
    const checkboxesFromAPI = {
      entityLink: systemFields.includes("entity_link"),
      phoneNumber: systemFields.includes("phone_number"),
      callType: systemFields.includes("call_type"),
      callCounter: systemFields.includes("index_number"),
      pipeline: systemFields.includes("pipeline"),
      stage: systemFields.includes("stage"),
      writeNote: parsedReportFilters?.write_note ?? true,
    };

    // activeDealTab и selectedNumber из API данных (не из UI state)
    const dealNumber = parsedReportSettings?.entity_deal_number;
    const activeDealTabFromAPI = dealNumber
      ? (isNaN(Number(dealNumber)) ? String(dealNumber) : 'specific')
      : 'first';
    const selectedNumberFromAPI = dealNumber && !isNaN(Number(dealNumber))
      ? Number(dealNumber)
      : 1;

    return {
      minDuration: parsedReportFilters?.min_duration ?? null,
      maxDuration: parsedReportFilters?.max_duration ?? null,
      isFirstCallOnly: parsedReportFilters?.only_first_call ?? false,
      activeCallTypeTab: activeCallTypeTabValue,
      blacklistedPhones: (Array.isArray(parsedReportFilters?.restricted_phones) ? parsedReportFilters.restricted_phones : []).map((p: string, i: number) => ({ id: i + 1, phone: p })),
      delayBeforeAnalysis: parsedReportCrmData?.get_deal_timeout ?? null,

      // ВСЕГДА из parsedReportFilters - источник правды
      responsibleUsersInclude: normalizeResponsibleIds(parsedReportFilters?.responsible_users || []),
      responsibleUsersExclude: normalizeResponsibleIds(parsedReportFilters?.responsible_users_not_in || []),
      bitrixEntitiesIn: [...(parsedReportFilters?.bitrix_entities_in || [])].sort(),
      pipelinesIn: ([...(parsedReportFilters?.pipelines_in || [])] as number[]).sort((a, b) => a - b),
      pipelinesNotIn: ([...(parsedReportFilters?.pipelines_not_in || [])] as number[]).sort((a, b) => a - b),
      statusesIn: [...(parsedReportFilters?.statuses_in || [])].sort((a: number | string, b: number | string) => String(a).localeCompare(String(b))),
      statusesNotIn: [...(parsedReportFilters?.statuses_not_in || [])].sort((a: number | string, b: number | string) => String(a).localeCompare(String(b))),
      customFieldsRules: parsedReportFilters?.custom_fields || [],

      // ВСЕ из API данных (не из UI states)
      activeDealTab: activeDealTabFromAPI,
      selectedNumber: selectedNumberFromAPI,
      considerPreviousCall: parsedReportSettings?.consider_previous_call ?? false,
      checkboxes: checkboxesFromAPI,

      noteTemplate: noteTemplateFromAPI,
      userFields: parsedReportCrmData?.user_fields || [],
      crmFields: parsedReportCrmData?.crm_fields || [],

      currentPrompt: selectedReport?.context || '',
      // Нормализация: строка "null" и "" → настоящий null
      sheetId: (selectedReport?.sheet_id && selectedReport.sheet_id !== "null" && selectedReport.sheet_id !== "") ? selectedReport.sheet_id : null,
    };
  }, [parsedReportFilters, parsedReportCrmData, parsedReportSettings, selectedReport, normalizeResponsibleIds]);

  // Функция для построения текущих значений (из UI состояния)
  const buildCurrentValues = useCallback((): ReportSaveableData => {
    // noteTemplate из state (обновляется через callback из ExportAnalysisSection)
    const noteTemplateFromState = noteTemplateValue ?? '';

    // Собираем статусы из UI (если загружены)
    const uiStatusesIn: (number | string)[] = [];
    const uiStatusesNotIn: (number | string)[] = [];
    let hasLoadedStatuses = false;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    selectedPipelinesData.pipelines.forEach((pipeline: any) => {
      if (pipeline.statuses && pipeline.statuses.length > 0) {
        hasLoadedStatuses = true;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        pipeline.statuses.forEach((status: any) => {
          if (status.checked) {
            const statusId = status.status_id || status.id;
            if (statusId !== undefined) {
              if (status.filterMode === 'include') uiStatusesIn.push(statusId);
              else if (status.filterMode === 'exclude') uiStatusesNotIn.push(statusId);
            }
          }
        });
      }
    });

    // Проверяем загружены ли пайплайны с реальными данными (не только id)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const hasLoadedPipelines = selectedPipelinesData.pipelines.some((p: any) => p.name || p.statuses);

    // Проверяем инициализированы ли bitrix entities в UI
    const uiBitrixEntities = bitrixEntitiesData.filter(e => e.checked).map(e => e.name);
    const hasInitializedBitrixEntities = bitrixEntitiesData.some(e => !e.checked) || uiBitrixEntities.length > 0;

    return {
      minDuration,
      maxDuration,
      isFirstCallOnly,
      activeCallTypeTab,
      blacklistedPhones,
      delayBeforeAnalysis,

      // Из responsibleData если загружен, иначе fallback к parsedReportFilters
      responsibleUsersInclude: (responsibleData.length > 0
        ? responsibleData.filter(u => u.checked && u.filterMode === 'include').map(u => Number(u.id))
        : normalizeResponsibleIds(parsedReportFilters?.responsible_users || [])
      ).sort((a, b) => a - b),
      responsibleUsersExclude: (responsibleData.length > 0
        ? responsibleData.filter(u => u.checked && u.filterMode === 'exclude').map(u => Number(u.id))
        : normalizeResponsibleIds(parsedReportFilters?.responsible_users_not_in || [])
      ).sort((a, b) => a - b),

      // Fallback к parsedReportFilters для bitrix entities
      bitrixEntitiesIn: (hasInitializedBitrixEntities
        ? uiBitrixEntities
        : [...(parsedReportFilters?.bitrix_entities_in || [])]
      ).sort(),

      // Fallback к parsedReportFilters для pipelines
      pipelinesIn: (hasLoadedPipelines
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ? selectedPipelinesData.pipelines.filter((p: any) => p.filterMode === 'include').map((p: any) => p.id)
        : [...(parsedReportFilters?.pipelines_in || [])]
      ).sort((a: number, b: number) => a - b),
      pipelinesNotIn: (hasLoadedPipelines
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ? selectedPipelinesData.pipelines.filter((p: any) => p.filterMode === 'exclude').map((p: any) => p.id)
        : [...(parsedReportFilters?.pipelines_not_in || [])]
      ).sort((a: number, b: number) => a - b),

      // Fallback к parsedReportFilters для statuses
      statusesIn: (hasLoadedStatuses
        ? uiStatusesIn
        : [...(parsedReportFilters?.statuses_in || [])]
      ).sort((a, b) => String(a).localeCompare(String(b))),
      statusesNotIn: (hasLoadedStatuses
        ? uiStatusesNotIn
        : [...(parsedReportFilters?.statuses_not_in || [])]
      ).sort((a, b) => String(a).localeCompare(String(b))),

      customFieldsRules,

      activeDealTab,
      selectedNumber,
      considerPreviousCall,

      checkboxes: checkboxes as unknown as Record<string, boolean>,
      noteTemplate: noteTemplateFromState,
      userFields: parsedReportCrmData?.user_fields || [],
      crmFields: parsedReportCrmData?.crm_fields || [],

      currentPrompt,
      sheetId,
    };
  }, [
    minDuration, maxDuration, isFirstCallOnly, activeCallTypeTab, blacklistedPhones,
    delayBeforeAnalysis, responsibleData, parsedReportFilters, bitrixEntitiesData,
    selectedPipelinesData, customFieldsRules, activeDealTab, selectedNumber,
    considerPreviousCall, checkboxes, parsedReportCrmData, currentPrompt, sheetId,
    noteTemplateValue, normalizeResponsibleIds
  ]);

  // useEffect для инициализации оригинальных значений
  useEffect(() => {
    if (pageMode === 'edit' && selectedReport && parsedReportFilters && parsedReportCrmData && parsedReportSettings) {
      if (lastInitializedReportIdRef.current === selectedReport.id) return;

      const timeoutId = setTimeout(() => {
        saveOriginalValues(buildOriginalValues());
        lastInitializedReportIdRef.current = selectedReport.id;
      }, 150);

      return () => clearTimeout(timeoutId);
    }
  }, [pageMode, selectedReport, parsedReportFilters, parsedReportCrmData, parsedReportSettings, saveOriginalValues, buildOriginalValues]);

  // useEffect для отслеживания изменений
  useEffect(() => {
    if (pageMode === 'edit' && selectedReport && lastInitializedReportIdRef.current === selectedReport.id) {
      checkForChanges(buildCurrentValues());
    }
  }, [
    pageMode, selectedReport,
    minDuration, maxDuration, isFirstCallOnly, activeCallTypeTab, blacklistedPhones,
    checkboxes, responsibleData, bitrixEntitiesData, selectedPipelinesData,
    customFieldsRules, activeDealTab, selectedNumber, considerPreviousCall,
    parsedReportCrmData, delayBeforeAnalysis, currentPrompt, sheetId,
    noteTemplateValue,
    checkForChanges, buildCurrentValues
  ]);

  // Обновляем activeMenu при изменении пути
  useEffect(() => {
    setActiveMenu(getActiveMenuFromPath());
  }, [location.pathname]);

  // Очистка location.state после применения фильтров (чтобы при F5 не применялись повторно)
  useEffect(() => {
    if (hasFiltersFromNavigation) {
      window.history.replaceState({}, document.title);
    }
  }, []); // Выполняется только при монтировании

  // Проверка прав доступа к режиму редактирования
  const hasEditAccess = (): boolean => {
    if (!userData) return false;
    return userData.is_admin === true || userData.company_role === "admin";
  };

  // Обработчик переключения режима
  const handleModeToggle = () => {
    if (!hasEditAccess()) {
      return;
    }

    setPageMode((prev) => {
      const newMode = prev === "view" ? "edit" : "view";
      
      // Обновляем URL параметр в зависимости от нового режима
      // Используем replace: true чтобы не добавлять запись в историю браузера
      if (newMode === "edit") {
        searchParams.set("mode", "edit");
      } else {
        searchParams.delete("mode");
      }
      setSearchParams(searchParams, { replace: true });
      
      return newMode;
    });
  };

  // ==================== ФУНКЦИИ ДЛЯ РЕЖИМА РЕДАКТИРОВАНИЯ ====================

  // Функция для получения данных интеграции (делегируем в сервис)
  const fetchIntegrationData = async (integrationId: number) => {
    // Если данные интеграции уже загружены, не загружаем повторно
    if (integrationData?.id === integrationId) {
      return;
    }

    try {
      const data = await fetchIntegration(integrationId);
      setIntegrationData(data);
    } catch {
      // Ошибка обрабатывается в сервисе
    }
  };

  // Функция для загрузки задач для дашборда (вкладка "Вопросы" в режиме редактирования)
  // Эндпоинт: /tasks?source=dashboard - делегируем в сервис
  const fetchDashboardTasks = useCallback(
    async (reportId: string) => {
      setIsDashboardLoading(true);

      try {
        const offset = dashboardLimit * (dashboardCurrentPage - 1);
        const { results, totalCount, totalPages } = await fetchDashboardTasksService(
          reportId,
          dashboardLimit,
          offset,
          dashboardShowArchived
        );

        setDashboardTotalCount(totalCount);
        setDashboardTotalPages(totalPages);

        if (totalPages > 0 && dashboardCurrentPage > totalPages) {
          setDashboardCurrentPage(totalPages);
        } else if (totalPages === 0) {
          setDashboardCurrentPage(1);
        }

        setDashboardAnalysisResults(results.length > 0 ? results : []);
      } catch {
        setDashboardAnalysisResults([]);
      } finally {
        setIsDashboardLoading(false);
      }
    },
    [dashboardShowArchived, dashboardCurrentPage, dashboardLimit]
  );

  // Функция для получения информации о вопросах по их ID (делегируем в сервис)
  const fetchModeAnswersByIds = fetchModeAnswersByIdsService;

  // Функция для получения данных отчета по ID (кэшируется, загружается ОДИН РАЗ)
  // Эндпоинт: /reports/{id}
  const fetchReportById = async (reportId: string, forceRefresh = false) => {
    // Если отчет уже загружен полностью (не stub), не загружаем повторно
    // Stub определяется по пустым settings или integration_id === 0
    const isStub = selectedReport?.settings === "{}" || selectedReport?.integration_id === 0;
    if (selectedReport?.id === parseInt(reportId) && !isStub && !forceRefresh) {
      return;
    }

    // Проверяем, что мы все еще на странице отчетов
    if (activeMenu !== "reports") {
      return;
    }
    setIsLoadingReports(true);
    setReportsError(null);

    try {
      const data: ReportApiResponse = await getFromApi<ReportApiResponse>(`/reports/${reportId}`);
      setSelectedReport(data);

      // Инициализируем currentPrompt из context отчета
      if (data.context) {
        setCurrentPrompt(data.context);
      }

      // Инициализируем sheetId из отчета (нормализуем "null" и "" в null)
      if (data.sheet_id !== undefined) {
        const normalizedSheetId = (data.sheet_id === "null" || data.sheet_id === "") ? null : data.sheet_id;
        setSheetId(normalizedSheetId);
      }

      // Парсим данные отчета для фильтров
      try {
        const parsedSettings = data.settings ? JSON.parse(data.settings) : {};
        const parsedFilters = data.filters ? JSON.parse(data.filters) : {};
        const parsedCrmData = data.crm_data ? JSON.parse(data.crm_data) : {};
        setParsedReportSettings(parsedSettings);
        setParsedReportFilters(parsedFilters);
        setParsedReportCrmData(parsedCrmData);

        // Инициализируем состояния фильтров
        initializeFilterStates(parsedSettings, parsedFilters, parsedCrmData);
      } catch (parseError) {
        setParsedReportFilters({});
        setParsedReportCrmData({});
      }
    } catch (err: unknown) {
      let errorMessage = "Произошла ошибка при получении отчета";
      if (err instanceof Error) {
        if (err.message.includes("401") || err.message.includes("авторизации")) {
          errorMessage = "Ошибка авторизации при получении отчета";
        } else if (err.message.includes("404") || err.message.includes("не найден")) {
          errorMessage = "Отчет не найден";
        } else if (err.message.includes("500") || err.message.includes("ошибка на сервере")) {
          errorMessage = "Произошла ошибка на сервере при получении отчета";
        } else if (
          err.message.includes("Failed to fetch") ||
          err.message.includes("NetworkError")
        ) {
          errorMessage =
            "Ошибка соединения с сервером. Проверьте подключение к интернету";
        } else {
          errorMessage = err.message;
        }
      }

      setReportsError(errorMessage);
    } finally {
      setIsLoadingReports(false);
    }
  };

  // Функция для получения задач отчета с указанным видом
  // Отслеживаем изменения URL параметра mode для переключения режима редактирования
  useEffect(() => {
    const modeParam = searchParams.get("mode");
    
    // Если в URL указан mode=edit и пользователь имеет права - включаем режим редактирования
    if (modeParam === "edit" && hasEditAccess()) {
      setPageMode("edit");
    } else if (modeParam !== "edit") {
      // Если параметра нет или он другой - возвращаемся в режим просмотра
      setPageMode("view");
    }
  }, [searchParams, userData]);

  // Отслеживаем изменения URL параметра view (только для внешних изменений URL)
  // При изменении URL вызывает fetchReportFullData напрямую (императивно).
  useEffect(() => {
    // В режиме просмотра саммаризации или из графика не обрабатываем view параметр
    if (isSummarizationMode || isChartViewMode) {
      return;
    }

    const newUrlViewId = searchParams.get("view");
    const newViewId = newUrlViewId ? parseInt(newUrlViewId, 10) : null;

    // Синхронизируем состояние только если URL действительно изменился извне
    if (newViewId !== selectedViewIdRef.current) {
      // Проверяем существование вида перед применением (если есть view в URL)
      if (newViewId !== null && selectedReport) {
        checkViewExists(newViewId, selectedReport.id).then((viewExists) => {
          if (viewExists) {
            // Вид существует - синхронизируем состояние и загружаем данные
            setSelectedViewId(newViewId);
            setIsCurrentViewPlus(false);
            saveCachedViewId(selectedReport.id, newViewId);
            fetchReportFullData(selectedReport.id, newViewId, false);
          } else {
            // Вид не существует - удаляем из кэша и URL
            saveCachedViewId(selectedReport.id, null);
            setSelectedViewId(null);
            setIsCurrentViewPlus(true);
            setColumnVisibilitySettings(null);

            // Удаляем view из URL
            const newSearchParams = new URLSearchParams(searchParams);
            newSearchParams.delete("view");
            setSearchParams(newSearchParams, { replace: true });
            fetchReportFullData(selectedReport.id, null, true);
          }
        });
      } else {
        // Нет view в URL или нет selectedReport — просто синхронизируем состояние
        setSelectedViewId(newViewId);
        setIsCurrentViewPlus(!newViewId);

        // Если есть selectedReport и view удален из URL, обновляем кэш и загружаем данные
        if (selectedReport && newViewId === null) {
          saveCachedViewId(selectedReport.id, null);
          setColumnVisibilitySettings(null);
          fetchReportFullData(selectedReport.id, null, true);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, selectedReport, isSummarizationMode, isChartViewMode]);

  // Функция для получения задач отчета (оригинальная, использует состояние)
  const fetchReportTasks = useCallback(
    async (reportId: number, tempFilters?: Array<{
      mode_question_id: number;
      operation: string;
      value: string;
    }> | null) => {
      // Проверяем, что мы все еще на странице отчетов
      if (activeMenu !== "reports") {
        return;
      }

      // Если указан viewId, проверяем его существование
      if (selectedViewId && !isCurrentViewPlus && selectedReport?.id) {
        const viewExists = await checkViewExists(
          selectedViewId,
          selectedReport.id
        );
        if (!viewExists) {
          handleInvalidViewId();
          return;
        }
      }

      setIsLoadingTasks(true);

      try {
        const offset = limit * (currentPage - 1);

        // Определяем, использовать ли temp_filters
        // ВАЖНО: различаем undefined (не передано) от null/[] (явно очищено)
        const tempFiltersToUse = tempFilters !== undefined ? tempFilters : lastUsedTempFilters;

        // Режим temp_filters включается если tempFiltersToUse !== null
        // (даже пустой массив означает "без фильтров", а не "использовать фильтры из вида")
        const useTempFiltersMode = tempFiltersToUse !== null;
        const hasTempFilters = useTempFiltersMode && tempFiltersToUse && tempFiltersToUse.length > 0;

        let endpoint: string;
        let requestData: { temp_filters: Array<unknown> } | undefined = undefined;
        let method: "GET" | "POST" = "GET";

        // Формируем endpoint с параметрами (БЕЗ table_settings_id, если есть temp_filters)
        endpoint = `/tasks?report_id=${reportId}&status=done&is_archived=${showArchived}&limit=${limit}&offset=${offset}&source=main`;

        if (hasTempFilters && tempFiltersToUse) {
          // Есть temp_filters — POST с фильтрами
          requestData = {
            temp_filters: tempFiltersToUse,
          };
          method = "POST";
        } else if (useTempFiltersMode) {
          // Режим temp_filters, но фильтров нет (пустой массив) — GET БЕЗ table_settings_id
          // Не добавляем table_settings_id, чтобы не применялись фильтры из вида
        } else if (selectedViewId && !isCurrentViewPlus) {
          // Обычный режим вида — GET с table_settings_id
          endpoint += `&table_settings_id=${selectedViewId}`;
        }

        const tasksResponse: TasksListResponse = await apiRequest<TasksListResponse>(endpoint, method, requestData);

        // Проверяем структуру ответа
        if (!tasksResponse || typeof tasksResponse !== "object") {
          throw new Error("Некорректный формат ответа от сервера");
        }

        // Проверяем новый формат (items) и старый формат (tasks) для обратной совместимости
        const tasks = (tasksResponse as TasksListResponse & { items?: TaskStatusResponse[] }).items || tasksResponse.tasks || [];
        const newTotalCount = tasksResponse.total_count || 0;
        const newTotalPages = Math.ceil(newTotalCount / limit);

        // Обновляем состояния пагинации
        setTotalCount(newTotalCount);
        setTotalPages(newTotalPages);

        // Если текущая страница больше чем общее количество страниц, сбрасываем на последнюю доступную
        if (newTotalPages > 0 && currentPage > newTotalPages) {
          setCurrentPage(newTotalPages);
        } else if (newTotalPages === 0) {
          setCurrentPage(1);
        }

        // Собираем все уникальные ID вопросов из всех задач
        const questionIds = collectQuestionIds(tasks);

        // Получаем маппинг questionId → short_name
        // Приоритет: batchQuestions (уже загружены), fallback на API
        let questionMapping: Record<string, string> = {};
        if (batchQuestions && batchQuestions.length > 0) {
          batchQuestions.forEach(q => {
            questionMapping[q.id.toString()] = q.short_name;
          });
        } else if (questionIds.length > 0) {
          questionMapping = await fetchModeAnswersByIds(questionIds);
        }

        // Преобразуем задачи в формат CallAnalysisResult
        const existingResults = transformTasksToAnalysisResults(tasks, questionMapping);

        // В режиме temp_filters сбрасываем batchTableRows — CallTable загрузит
        // полные данные (включая CRM поля) через демо-данные
        if (useTempFiltersMode) {
          setBatchTableRows(undefined);
        }

        // Добавляем существующие результаты в состояние
        if (existingResults.length > 0) {
          setAnalysisResults(existingResults);
        } else {
          // Если нет результатов, очищаем таблицу
          setAnalysisResults([]);
        }
      } catch (err) {
        // Ошибка залогирована, но не отображается пользователю
      } finally {
        setIsLoadingTasks(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [showArchived, currentPage, limit, selectedViewId, isCurrentViewPlus, activeMenu, selectedReport, lastUsedTempFilters]
  );

  // Загрузка данных отчета через batch endpoint (GET/POST /reports/{id}/full)
  // options.paramsOverride и options.body используются для chart mode (POST с created_from/created_to)
  const fetchReportFullData = useCallback(
    async (
      reportId: number,
      viewId: number | null,
      isCurrentPlus: boolean,
      options?: { paramsOverride?: Partial<ReportFullParams>; body?: ReportFullRequestBody }
    ) => {
      if (activeMenu !== "reports") return;

      const isChartMode = !!options?.body || !!options?.paramsOverride?.created_from;

      // Защита от дублирующихся запросов (только для view mode, не chart mode)
      if (!isChartMode) {
        const now = Date.now();
        if (lastFetchRequestRef.current) {
          const last = lastFetchRequestRef.current;
          if (
            last.reportId === reportId &&
            last.viewId === viewId &&
            last.isCurrentPlus === isCurrentPlus &&
            last.currentPage === currentPage &&
            last.limit === limit &&
            now - last.timestamp < 2000
          ) {
            return; // Дублирующийся запрос — пропускаем
          }
        }

        lastFetchRequestRef.current = {
          reportId,
          viewId,
          isCurrentPlus,
          currentPage,
          limit,
          timestamp: now,
        };
      }

      setIsLoadingTasks(true);
      setBatchTableRows(undefined);

      try {
        const offset = limit * (currentPage - 1);

        const params: ReportFullParams = {
          limit,
          offset,
          status: "done",
          is_archived: showArchived,
          source: "main",
          ...options?.paramsOverride, // Override with chart mode params
        };

        if (viewId && !isCurrentPlus && !isChartMode) {
          params.table_settings_id = viewId;
        }

        const response = await fetchReportFull(reportId, params, options?.body);

        // Валидируем view (только для view mode, не chart mode)
        if (!isChartMode && viewId && !isCurrentPlus) {
          const viewExists = response.views.some((v) => v.id === viewId);
          if (!viewExists) {
            handleInvalidViewId();
            setIsLoadingTasks(false);
            return;
          }
        }

        // Обновляем selectedReport данными из batch
        setSelectedReport((prev) => {
          if (
            prev &&
            prev.id === response.report.id &&
            prev.name === response.report.name &&
            prev.description === response.report.description &&
            prev.active === response.report.active
          ) {
            return prev;
          }
          return {
            id: response.report.id,
            name: response.report.name,
            description: response.report.description,
            active: response.report.active,
            created: prev?.created || new Date().toISOString(),
            priority: prev?.priority || 0,
            integration_id: prev?.integration_id || 0,
            settings: prev?.settings || "{}",
            filters: prev?.filters || "{}",
            crm_data: prev?.crm_data || "{}",
          } as ReportApiResponse;
        });

        setCachedViews(response.views);

        // В chart mode нет table_settings_id — filters и column_displays пустые
        if (isChartMode) {
          setCachedFilters([]);
          setCachedColumnDisplays([]);
          setColumnVisibilitySettings({});
        } else {
          setCachedFilters(response.filters || []);
          setCachedColumnDisplays(response.column_displays || []);
          if (response.column_displays.length > 0) {
            const visibilitySettings = buildColumnVisibilitySettings(response.column_displays);
            setColumnVisibilitySettings(visibilitySettings);
          } else {
            setColumnVisibilitySettings({});
          }
        }

        setTotalCount(response.tasks.total_count);
        const newTotalPages = Math.ceil(response.tasks.total_count / limit);
        setTotalPages(newTotalPages);

        if (newTotalPages > 0 && currentPage > newTotalPages) {
          setCurrentPage(newTotalPages);
        } else if (newTotalPages === 0) {
          setCurrentPage(1);
        }

        const analysisResults = transformBatchToAnalysisResults(response);
        setAnalysisResults(analysisResults);

        // Batch данные для CallTable (на моках всегда выдаём при наличии questions и tasks)
        if (response.questions.length > 0) {
          const convertedQuestions = convertBatchQuestionsToModeQuestions(response.questions);
          setBatchQuestions(convertedQuestions);
        } else {
          setBatchQuestions(undefined);
        }
        if (response.tasks?.items?.length && analysisResults.length > 0) {
          const tableRows = buildTableRowsFromBatchTasks(
            response.tasks.items,
            analysisResults,
            response.questions
          );
          setBatchTableRows(tableRows);
        } else {
          setBatchTableRows(undefined);
        }
      } catch (err) {
        logger.error("[ReportPage] Error in fetchReportFullData:", err);
      } finally {
        setIsLoadingTasks(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeMenu, selectedReport, showArchived, currentPage, limit]
  );

  // Функция для загрузки задач саммаризации
  const fetchSummarizationTasks = useCallback(
    async (summarizationId: string) => {
      setIsLoadingTasks(true);

      try {
        const offset = limit * (currentPage - 1);
        const response = await getSummarizationTasks(
          parseInt(summarizationId),
          limit,
          offset
        );

        const tasks = response.items || response.tasks || [];
        const newTotalCount = response.total_count || 0;
        const newTotalPages = Math.ceil(newTotalCount / limit);

        setTotalCount(newTotalCount);
        setTotalPages(newTotalPages);

        if (newTotalPages > 0 && currentPage > newTotalPages) {
          setCurrentPage(newTotalPages);
        } else if (newTotalPages === 0) {
          setCurrentPage(1);
        }

        // Собираем все уникальные ID вопросов
        const questionIds = collectQuestionIds(tasks);

        // Получаем информацию о вопросах
        const questionMapping = questionIds.length > 0
          ? await fetchModeAnswersByIds(questionIds)
          : {};

        // Преобразуем задачи в формат CallAnalysisResult
        const existingResults = transformTasksToAnalysisResults(tasks, questionMapping);

        setAnalysisResults(existingResults.length > 0 ? existingResults : []);
      } catch (err) {
        // Ошибка залогирована, но не отображается пользователю
        setAnalysisResults([]);
      } finally {
        setIsLoadingTasks(false);
      }
    },
    [currentPage, limit]
  );

  // Загрузка данных при монтировании (один раз)
  useEffect(() => {
    if (!reportId || activeMenu !== "reports") return;

    const numericId = parseInt(reportId, 10);
    if (isNaN(numericId)) return;

    // В режиме редактирования: ждём userData и загружаем отчёт через отдельный endpoint.
    if (pageMode === "edit") {
      if (!userData || isLoadingUserData) return;
      fetchReportById(reportId);
      return;
    }

    // В режиме просмотра: выставляем stub сразу по reportId (не ждём userData),
    // чтобы основной эффект загрузки запустился и подтянул звонки через fetchReportFullData.
    if (!selectedReport || selectedReport.id !== numericId) {
      setSelectedReport({
        id: numericId,
        name: "",
        description: "",
        active: true,
        created: "",
        priority: 0,
        integration_id: 0,
        settings: "{}",
        filters: "{}",
        crm_data: "{}",
      } as ReportApiResponse);
      setIsLoadingReports(false);
    }
  }, [reportId, activeMenu, userData, isLoadingUserData, pageMode]);

  // Загрузка полных данных отчёта и интеграции при переходе в edit mode
  useEffect(() => {
    // integration_id = 0 означает "без интеграции", загружаем только если > 0
    const hasIntegration = selectedReport?.integration_id && selectedReport.integration_id > 0;
    if (pageMode === "edit" && hasIntegration && !integrationData) {
      fetchIntegrationData(selectedReport.integration_id);
    }
  }, [pageMode, selectedReport?.integration_id, integrationData]);

  // Сбрасываем ref кэша при смене reportId
  useEffect(() => {
    cachedViewLoadedRef.current = null;
  }, [reportId]);

  // Загрузка вида из кэша после загрузки отчета (если нет URL параметра)
  useEffect(() => {
    // В режиме просмотра саммаризации или из графика НЕ загружаем вид из кэша
    if (isSummarizationMode || isChartViewMode) {
      cachedViewLoadedRef.current = null;
      return;
    }

    // Проверяем, что отчет загружен и нет URL параметра view
    if (!selectedReport || urlViewId) {
      // Сбрасываем ref при смене отчета или наличии URL параметра
      cachedViewLoadedRef.current = null;
      return;
    }

    // Проверяем, что вид еще не был загружен из кэша для этого отчета
    if (cachedViewLoadedRef.current === selectedReport.id) {
      return;
    }

    // Загружаем вид из кэша
    const cachedViewId = getCachedViewId(selectedReport.id);
    
    // Если в кэше есть вид и он отличается от текущего - применяем его
    if (cachedViewId !== null && selectedViewId !== cachedViewId) {
      // Отмечаем, что вид из кэша загружен для этого отчета
      cachedViewLoadedRef.current = selectedReport.id;

      setSelectedViewId(cachedViewId);
      setIsCurrentViewPlus(false);

      // Напрямую обновляем рефы, чтобы main load effect (который запустится
      // в этом же рендер-цикле после этого эффекта) использовал правильный viewId.
      // setSelectedViewId/setIsCurrentViewPlus обновят state только в следующем рендере,
      // но main load effect читает значения из рефов.
      selectedViewIdRef.current = cachedViewId;
      isCurrentViewPlusRef.current = false;

      // Обновляем URL без добавления в историю (replace: true)
      const newSearchParams = new URLSearchParams(searchParams);
      newSearchParams.set("view", cachedViewId.toString());
      setSearchParams(newSearchParams, { replace: true });
    } else {
      // Если кэша нет или вид уже выбран - отмечаем как загруженный
      cachedViewLoadedRef.current = selectedReport.id;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedReport?.id, urlViewId, isSummarizationMode, isChartViewMode]);

  // Закрытие dropdown меню сохранения при клике вне его области
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (
        isSaveDropdownOpen &&
        !target.closest(".save-dropdown-container") &&
        !target.closest("[data-name-edit]")
      ) {
        setIsSaveDropdownOpen(false);
      }
    };

    if (isSaveDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isSaveDropdownOpen]);

  // Загрузка задач для дашборда при изменении параметров
  // Загружаем только если находимся в режиме редактирования
  useEffect(() => {
    if (reportId && pageMode === "edit") {
      fetchDashboardTasks(reportId);
    }
  }, [reportId, pageMode, dashboardShowArchived, dashboardCurrentPage, dashboardLimit, fetchDashboardTasks]);

  // Загрузка задач при изменении выбранного отчета или параметров пагинации.
  // Выполняется и в режиме просмотра (view), и при смене отчёта/summarization/chart mode.
  // В view mode загрузка идёт по selectedReport.id или по reportId из URL, чтобы звонки подтягивались сразу.
  // ВАЖНО: selectedViewId и isCurrentViewPlus НЕ входят в deps —
  // переключение видов обрабатывается императивно (handleViewSelect, URL sync, cached view loading).
  useEffect(() => {
    const reportIdNum = reportId ? parseInt(reportId, 10) : NaN;
    const hasReportToLoad = activeMenu === "reports" && (selectedReport?.id ?? (!isNaN(reportIdNum) && reportIdNum > 0));
    const idToLoad = selectedReport?.id ?? reportIdNum;

    if (hasReportToLoad && idToLoad) {
      // Если мы в режиме просмотра саммаризации:
      // 1. Загружаем структуру отчёта (колонки) через batch endpoint
      // 2. Затем загружаем задачи из саммаризации (перезаписывает analysisResults)
      if (isSummarizationMode && summarizationId) {
        (async () => {
          // Держим лоадер на протяжении обоих запросов, чтобы избежать моргания
          setIsLoadingTasks(true);
          await fetchReportFullData(idToLoad, null, true);
          // Сбрасываем batchTableRows — задачи саммаризации могут отличаться от задач отчёта,
          // CallTable загрузит данные строк через демо-данные (fetchModeAnswersForTasks)
          setBatchTableRows(undefined);
          setAnalysisResults([]);
          await fetchSummarizationTasks(summarizationId);
          setIsLoadingViewFromUrl(false);
        })();
      } else if (hasFiltersFromNavigation) {
        // Навигация с temp_filters (клик по точке графика, переход с дашборда с фильтрами)
        // ОДИН запрос POST /full с created_from/created_to и temp_filters
        (async () => {
          const paramsOverride: Partial<ReportFullParams> = {};
          if (chartDateRange) {
            paramsOverride.created_from = chartDateRange.from;
            paramsOverride.created_to = chartDateRange.to;
          }

          const body: ReportFullRequestBody | undefined = lastUsedTempFilters?.length
            ? { temp_filters: lastUsedTempFilters }
            : undefined;

          await fetchReportFullData(idToLoad, null, true, { paramsOverride, body });
          setIsLoadingViewFromUrl(false);
        })();
      } else {
        // Основная загрузка отчета — batch endpoint
        if (lastUsedTempFilters !== null) {
          // Активны temp_filters — передаём их в body (POST)
          fetchReportFullData(idToLoad, null, true, { body: { temp_filters: lastUsedTempFilters } });
        } else {
          fetchReportFullData(idToLoad, selectedViewIdRef.current, isCurrentViewPlusRef.current);
        }

        if (!selectedViewIdRef.current || isCurrentViewPlusRef.current) {
          setIsLoadingViewFromUrl(false);
        }
      }
    } else {
      // Очищаем результаты если отчет не выбран или мы не на странице отчетов
      setAnalysisResults([]);
      setTotalCount(0);
      setTotalPages(0);
      setIsLoadingViewFromUrl(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    reportId,
    selectedReport?.id, // ВАЖНО: .id вместо объекта — предотвращает повторное срабатывание
    pageMode, // перезагрузка при переключении view/edit, чтобы звонки отображались в режиме просмотра
    fetchSummarizationTasks,
    activeMenu,
    isSummarizationMode,
    summarizationId,
  ]);

  // Пагинация в chart mode — отдельный useEffect для изменения страницы
  // (основной useEffect не реагирует на currentPage чтобы не ломать view mode)
  const chartModeInitialLoadDone = useRef(false);
  useEffect(() => {
    // Только для chart mode (когда есть chartDateRange)
    if (!chartDateRange || !selectedReport || activeMenu !== "reports") {
      chartModeInitialLoadDone.current = false;
      return;
    }

    // Пропускаем первый рендер — он обрабатывается основным useEffect
    if (!chartModeInitialLoadDone.current) {
      chartModeInitialLoadDone.current = true;
      return;
    }

    // Пагинация: перезагружаем с теми же фильтрами
    const paramsOverride: Partial<ReportFullParams> = {
      created_from: chartDateRange.from,
      created_to: chartDateRange.to,
    };

    const body: ReportFullRequestBody | undefined = lastUsedTempFilters?.length
      ? { temp_filters: lastUsedTempFilters }
      : undefined;

    fetchReportFullData(selectedReport.id, null, true, { paramsOverride, body });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, limit, showArchived, chartDateRange, selectedReport?.id]);

  // Сброс chartDateRange при уходе со страницы отчёта
  useEffect(() => {
    return () => {
      setChartDateRange(undefined);
    };
  }, [reportId]);

  // Функция для обновления данных с сохранением текущего вида
  const handleRefreshData = useCallback(() => {
    if (selectedReport) {
      fetchReportFullData(
        selectedReport.id,
        selectedViewIdRef.current,
        isCurrentViewPlusRef.current
      );
    }
  }, [
    selectedReport,
    fetchReportFullData,
  ]);

  // Функция для обработки сохранения вида
  const handleViewSaved = useCallback(() => {
    if (selectedReport && selectedViewId && !isCurrentViewPlus) {
      // Обновляем данные с новыми фильтрами
      fetchReportFullData(
        selectedReport.id,
        selectedViewId,
        isCurrentViewPlus
      );
    }
  }, [
    selectedReport,
    selectedViewId,
    isCurrentViewPlus,
    fetchReportFullData,
  ]);

  // Функция для архивирования/разархивирования задачи (используем hook)
  const handleArchiveTask = useArchiveTask(
    setAnalysisResults,
    () => selectedReport && fetchReportTasks(selectedReport.id)
  );

  // Обработчики для пагинации (используем hook)
  const { handlePageChange, handlePreviousPage, handleNextPage, handleLimitChange } =
    usePaginationHandlers({
      currentPage,
      totalPages,
      limit,
      setCurrentPage,
      setLimit,
      clearResults: () => setAnalysisResults([]),
      storageKey: "reportView_limit",
    });

  // Обработчик изменения активной вкладки
  const handleMenuChange = (menu: string) => {
    navigate(`/${menu}`);
  };

  // Обработчик изменения чекбокса "Показывать архивированные"
  const handleShowArchivedChange = (checked: boolean) => {
    setShowArchived(checked);
    setCurrentPage(1);
    localStorage.setItem("reportView_showArchived", JSON.stringify(checked));
    setAnalysisResults([]);
    setTotalCount(0);
    setTotalPages(0);
  };

  // Обработчик для сброса невалидного viewId (использует hook + fetchReportFullData)
  const handleInvalidViewId = useCallback(() => {
    handleInvalidViewIdFromHook(() => {
      if (selectedReport) {
        fetchReportFullData(selectedReport.id, null, true);
      }
    });
  }, [selectedReport, fetchReportFullData, handleInvalidViewIdFromHook]);

  // Обработчик выбора вида таблицы (императивный — не полагается на useEffect)
  const handleViewSelect = async (viewId: number | null, isCurrentPlus: boolean) => {
    // Игнорируем клик по уже выбранному виду
    if (viewId === selectedViewId && isCurrentPlus === isCurrentViewPlus) {
      return;
    }

    setSelectedViewId(viewId);
    setIsCurrentViewPlus(isCurrentPlus);

    // Сохраняем выбранный вид в кэш (только если это не "Текущий +")
    if (selectedReport && viewId && !isCurrentPlus) {
      saveCachedViewId(selectedReport.id, viewId);
      // Сбрасываем temp_filters при выборе вида (вид использует GET запрос с table_settings_id)
      setLastUsedTempFilters(null);
    } else if (selectedReport && isCurrentPlus) {
      // Если выбран "Текущий +", удаляем из кэша
      saveCachedViewId(selectedReport.id, null);
    }

    if (isCurrentPlus) {
      setIsLoadingViewFromUrl(false);
    }

    const newSearchParams = new URLSearchParams(searchParams);
    if (viewId && !isCurrentPlus) {
      newSearchParams.set("view", viewId.toString());
    } else {
      newSearchParams.delete("view");
    }
    setSearchParams(newSearchParams);

    setCurrentPage(1);
    setAnalysisResults([]);

    if (selectedReport) {
      // Сбрасываем batch-кэш, чтобы FilterPanel не использовал stale данные от предыдущего вида
      setCachedColumnDisplays(undefined);

      // Загружаем данные напрямую (императивно)
      fetchReportFullData(selectedReport.id, viewId, isCurrentPlus);
    }
  };

  // Используем useRef для стабильной ссылки на fetchReportTasks
  const fetchReportTasksRef = useRef(fetchReportTasks);
  useEffect(() => {
    fetchReportTasksRef.current = fetchReportTasks;
  }, [fetchReportTasks]);

  // Используем useRef для стабильной ссылки на selectedReport
  const selectedReportRef = useRef(selectedReport);
  useEffect(() => {
    selectedReportRef.current = selectedReport;
  }, [selectedReport]);

  // Обработчик обновления фильтров (стабильная функция, не пересоздается)
  const handleFiltersUpdated = useCallback(
    (
      validFilters: Array<{
        mode_question_id: number;
        operation: string;
        value: string;
      }>
    ) => {
      const currentReport = selectedReportRef.current;

      if (!currentReport?.id) {
        return;
      }

      // Сохраняем последние использованные фильтры
      // ВАЖНО: [] означает "без фильтров", null — "использовать фильтры из вида"
      setLastUsedTempFilters(validFilters);

      // Загружаем задачи с temp_filters
      fetchReportTasksRef.current(currentReport.id, validFilters);
    },
    [] // Пустой массив зависимостей - функция стабильна
  );

  // Обработчик возврата назад
  const handleBack = () => {
    // Проверяем, есть ли данные о дашборде в location.state
    const dashboardState = (location.state as { fromDashboard?: {
      id: number | null;
      name?: string;
      selectedDateTab?: string;
      dateRange?: { from_date: string; to_date: string };
      stepMode?: string;
    } })?.fromDashboard;

    if (dashboardState && dashboardState.id) {
      // Возвращаемся на дашборд с сохраненными параметрами
      const params = new URLSearchParams();
      
      // Добавляем параметры дат
      if (dashboardState.selectedDateTab) {
        params.set('tab', dashboardState.selectedDateTab);
      }
      
      if (dashboardState.selectedDateTab === 'custom' && dashboardState.dateRange) {
        if (dashboardState.dateRange.from_date) {
          params.set('from', dashboardState.dateRange.from_date);
        }
        if (dashboardState.dateRange.to_date) {
          params.set('to', dashboardState.dateRange.to_date);
        }
      }
      
      // Добавляем stepMode
      if (dashboardState.stepMode) {
        params.set('step', dashboardState.stepMode);
      }
      
      const queryString = params.toString();
      navigate(`/dashboards/${dashboardState.id}${queryString ? `?${queryString}` : ''}`);
    } else {
      // Если нет данных о дашборде, возвращаемся на страницу отчетов
      navigate("/reports");
    }
  };

  // ==================== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ====================

  // Функция для показа Toast уведомления
  const showToast = (message: string) => {
    setToastMessage(message);
    setToastVisible(true);
  };

  // ==================== ФУНКЦИИ ДЛЯ АНАЛИЗА ЗВОНКОВ ====================

  // Обработчик выбора аудиофайла
  const handleAudioFileSelected = (file: File, fileUrl: string) => {
    setSelectedAudioFile(file);
    setSelectedAudioFileUrl(fileUrl);
    showToast(`Файл "${file.name}" успешно загружен`);
  };

  // Функция для анализа звонка
  const handleAnalyzeCall = async () => {
    if (!selectedAudioFileUrl) {
      showToast("Сначала загрузите аудиофайл");
      return;
    }

    if (!selectedReport) {
      showToast("Отсутствуют данные отчета");
      return;
    }

    // Функция для формирования полной ссылки на аудио
    const prepareAudioUrl = (url: string) => {
      // Если URL уже содержит протокол, возвращаем как есть
      if (url.startsWith("http://") || url.startsWith("https://")) {
        return url;
      }
      
      // В демо-режиме просто возвращаем URL как есть
      // Если URL начинается с '/', добавляем базовый URL
      if (url.startsWith("/")) {
        return `https://demo.example.com${url}`;
      }
      // Если URL относительный без '/', добавляем базовый URL и '/'
      return `https://demo.example.com/${url}`;
    };

    setIsAnalyzing(true);

    try {
      let requestBody: any = {
        report_id: selectedReport.id.toString(),
      };

      // Анализ по аудиофайлу
      requestBody.call_url = prepareAudioUrl(selectedAudioFileUrl);

      const result: CallAnalyzesResponse = await postToApi<CallAnalyzesResponse>(`/call_analyzes`, requestBody);
      // Проверяем наличие task_id в ответе
      if (result.task_id) {
        const taskId = result.task_id;

        // Запускаем polling статуса анализа (хук управляет isPollingAnalysis автоматически)
        const taskData = await pollTask<TaskStatusResponse, AnalysisResult>(
          () => getFromApi<TaskStatusResponse>(`/tasks/${taskId}`),
          async (taskResult) => {
            // Парсим данные из поля data
            let taskDataContent: TaskDataContent | null = null;
            try {
              if (taskResult.data) {
                taskDataContent = JSON.parse(taskResult.data);
              }
            } catch {
              // Ошибка парсинга — продолжаем без taskDataContent
            }

            if (taskDataContent) {
              if (taskDataContent.report_status === "done") {
                // Извлекаем call_report из данных
                let callReport: Record<string, string> = {};

                // Приоритет: call_report из data, затем analyze_data как fallback
                if (taskDataContent.call_report) {
                  callReport = taskDataContent.call_report;
                } else if (taskResult.analyze_data) {
                  // Fallback: пытаемся извлечь данные из analyze_data
                  const questionIds = collectQuestionIds([taskResult]);
                  const questionMapping = questionIds.length > 0
                    ? await fetchModeAnswersByIds(questionIds)
                    : {};
                  callReport = transformAnalyzeDataToCallReport(taskResult.analyze_data, questionMapping);
                }

                return {
                  done: true,
                  value: {
                    call_report: callReport,
                    transcript: taskDataContent.transcript || null,
                    status_message: null,
                  },
                };
              } else if (taskDataContent.report_status === "error") {
                return { error: new Error(taskResult.error_details || "Ошибка при анализе") };
              }
              // Если статус "in_progress", продолжаем polling
              return { done: false };
            } else {
              // Если не удалось распарсить данные, но статус задачи есть
              if (taskResult.status === "done") {
                let callReport: Record<string, string> = {};
                if (taskResult.analyze_data) {
                  const questionIds = collectQuestionIds([taskResult]);
                  const questionMapping = questionIds.length > 0
                    ? await fetchModeAnswersByIds(questionIds)
                    : {};
                  callReport = transformAnalyzeDataToCallReport(taskResult.analyze_data, questionMapping);
                }

                return {
                  done: true,
                  value: {
                    call_report: callReport,
                    transcript: null,
                    status_message: null,
                  },
                };
              } else if (taskResult.status === "error") {
                return { error: new Error(taskResult.error_details || "Ошибка при анализе") };
              }
              return { done: false };
            }
          }
        );

        if (taskData && taskData.call_report) {
          // Создаем новый результат анализа
          const newAnalysisResult: CallAnalysisResult = {
            id: Date.now(), // Используем timestamp как уникальный ID
            call_report: taskData.call_report,
            transcript: taskData.transcript,
            timestamp: new Date().toLocaleString("ru-RU"),
            is_archived: false, // Новые анализы не архивированы
          };

          // Добавляем результат в состояние (в начало списка, чтобы новые были сверху)
          setAnalysisResults((prev) => [newAnalysisResult, ...prev]);

          // Сбрасываем на первую страницу и перезагружаем данные для обновления пагинации
          setCurrentPage(1);
          if (selectedReport) {
            fetchReportTasks(selectedReport.id);

            // Также обновляем данные дашборда в режиме редактирования
            if (pageMode === "edit" && reportId) {
              shouldRefreshDashboardRef.current = true;
              handleRefreshDashboard();
            }
          }
          showToast("Анализ звонка успешно завершен!");
        } else {
          showToast("Анализ завершен, но данные не получены");
        }
      } else {
        showToast("Анализ звонка запущен, но task_id не получен");
      }
    } catch (err) {
      let errorMessage = "Произошла ошибка при анализе звонка";
      if (err instanceof Error) {
        errorMessage = err.message;

        // Более детальное логирование типа ошибки
        if (err.message.includes("call_analyzes")) {
        } else if (err.message.includes("задач")) {
        } else {
        }
      }

      showToast(errorMessage);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // ==================== ФУНКЦИИ СОХРАНЕНИЯ ====================

  // Функция для обновления отчета
  const updateReportData = async () => {
    if (!selectedReport) {
      showToast("Нет данных отчета для обновления");
      return false;
    }

    setIsUpdatingReport(true);

    try {
      // Собираем данные фильтров из состояния
      const reportFilters = {
        min_duration: minDuration,
        max_duration: maxDuration,
        only_first_call: isFirstCallOnly,
        allowed_call_types:
          activeCallTypeTab === "all"
            ? ["in", "out"]
            : activeCallTypeTab === "in"
            ? ["in"]
            : ["out"],
        restricted_phones: blacklistedPhones.map((item) => item.phone),
        write_note: checkboxes.writeNote,
        responsible_users: responsibleData
          .filter((user) => user.checked && user.filterMode === "include")
          .map((user) => user.id),
        responsible_users_not_in: responsibleData
          .filter((user) => user.checked && user.filterMode === "exclude")
          .map((user) => user.id),
        bitrix_entities_in: bitrixEntitiesData
          .filter((entity) => entity.checked)
          .map((entity) => entity.name),
        pipelines_in: selectedPipelinesData.pipelines
          .filter((pipeline) => pipeline.filterMode === "include")
          .map((pipeline) => pipeline.id),
        pipelines_not_in: selectedPipelinesData.pipelines
          .filter((pipeline) => pipeline.filterMode === "exclude")
          .map((pipeline) => pipeline.id),
        statuses_in: (() => {
          const statusesIn: (number | string)[] = [];
          selectedPipelinesData.pipelines.forEach((pipeline) => {
            if (pipeline.statuses) {
              const includedStatusIds = pipeline.statuses
                .filter(
                  (status) =>
                    status.checked && status.filterMode === "include"
                )
                .map((status) => {
                  return status.status_id || status.id;
                });
              statusesIn.push(...includedStatusIds);
            }
          });
          return statusesIn;
        })(),
        statuses_not_in: (() => {
          const statusesNotIn: (number | string)[] = [];
          selectedPipelinesData.pipelines.forEach((pipeline) => {
            if (pipeline.statuses) {
              const excludedStatusIds = pipeline.statuses
                .filter(
                  (status) =>
                    status.checked && status.filterMode === "exclude"
                )
                .map((status) => {
                  return status.status_id || status.id;
                });
              statusesNotIn.push(...excludedStatusIds);
            }
          });
          return statusesNotIn;
        })(),
        custom_fields: customFieldsRules,
      };

      // Получаем шаблон примечания из ExportAnalysisSection
      let noteTemplate = "";
      if (exportAnalysisSectionRef.current) {
        noteTemplate = exportAnalysisSectionRef.current.getBackendTemplate();
      }

      // Собираем настройки
      const reportSettings = {
        entity_deal_number:
          activeDealTab === "specific" ? selectedNumber : activeDealTab,
        consider_previous_call: considerPreviousCall,
        note_template: noteTemplate,
      };

      // Собираем данные CRM
      const reportCrmData = {
        system_fields: Object.entries(checkboxes)
          .filter(([key, value]) => value && key !== "writeNote")
          .map(([key]) => {
            switch (key) {
              case "entityLink":
                return "entity_link";
              case "phoneNumber":
                return "phone_number";
              case "callType":
                return "call_type";
              case "callCounter":
                return "index_number";
              case "pipeline":
                return "pipeline";
              case "stage":
                return "stage";
              default:
                return key;
            }
          }),
        user_fields: parsedReportCrmData?.user_fields || [],
        crm_fields: parsedReportCrmData?.crm_fields || [],
        get_deal_timeout: delayBeforeAnalysis,
      };

      const requestBody = {
        ...selectedReport,
        context: currentPrompt,
        sheet_id: sheetId,
        settings: JSON.stringify(reportSettings),
        filters: JSON.stringify(reportFilters),
        crm_data: JSON.stringify(reportCrmData),
      };

      const updatedData = await putToApi<ReportApiResponse>(`/reports/${selectedReport.id}`, requestBody);
      setSelectedReport(updatedData);

      // Обновляем sheetId из ответа
      if (updatedData.sheet_id !== undefined) {
        setSheetId(updatedData.sheet_id);
      }

      // Обновляем распарсенные данные
      setParsedReportFilters(
        updatedData.filters ? JSON.parse(updatedData.filters) : {}
      );
      setParsedReportCrmData(
        updatedData.crm_data ? JSON.parse(updatedData.crm_data) : {}
      );

      showToast("Отчет успешно обновлен");
      markAsSaved(buildCurrentValues());
      return true;
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Произошла ошибка при обновлении отчета";
      showToast(errorMessage);
      return false;
    } finally {
      setIsUpdatingReport(false);
    }
  };

  // Общая функция сохранения (вызывается из UI)
  const handleSaveReport = async () => {
    const reportSuccess = await updateReportData();
    
    if (reportSuccess) {
      showToast("Отчет успешно сохранен");
    } else {
      showToast("Ошибка при сохранении отчета");
    }
  };

  // Обработчик переключения активности отчета
  const handleToggleActive = async () => {
    if (!selectedReport) return;

    try {
      const newActiveStatus = !selectedReport.active;

      await patchToApi(`/reports/${selectedReport.id}`, {
        active: newActiveStatus,
      });

      setSelectedReport({
        ...selectedReport,
        active: newActiveStatus,
      });

      showToast(`Отчет ${newActiveStatus ? "активирован" : "деактивирован"}`);
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Произошла ошибка при изменении статуса активности";
      showToast(errorMessage);
    }
  };

  // Обработчики dropdown сохранения
  const handleToggleSaveDropdown = () => {
    setIsSaveDropdownOpen(!isSaveDropdownOpen);
  };

  const handleOpenTemplateModal = () => {
    setIsSaveDropdownOpen(false);
    setIsTemplateModalOpen(true);
    setTemplateName("");
  };

  const handleCloseTemplateModal = () => {
    setIsTemplateModalOpen(false);
    setTemplateName("");
  };

  const handleSaveTemplate = async () => {
    if (!templateName.trim()) {
      showToast("Введите название шаблона");
      return;
    }

    if (!selectedReport?.id) {
      showToast("Нет ID отчета для сохранения шаблона");
      return;
    }

    setIsSavingTemplate(true);

    try {
      const requestBody: any = {
        name: templateName.trim(),
        report_id: selectedReport.id,
      };

      if (currentPrompt) {
        requestBody.context = currentPrompt;
      }

      if (selectedReport.final_model) {
        requestBody.final_model = selectedReport.final_model;
      }

      await postToApi(`/mode_templates`, requestBody);

      showToast(`Шаблон "${templateName.trim()}" успешно сохранен`);
      handleCloseTemplateModal();
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Произошла ошибка при сохранении шаблона";
      showToast(errorMessage);
    } finally {
      setIsSavingTemplate(false);
    }
  };

  // Обработчики модального окна редактирования названия
  const handleOpenEditNameModal = () => {
    setIsEditNameModalOpen(true);
  };

  const handleCloseEditNameModal = () => {
    setIsEditNameModalOpen(false);
  };

  const handleSaveReportName = async (newName: string, newDescription: string) => {
    if (!selectedReport?.id) {
      showToast("Нет ID отчета для обновления");
      return;
    }

    try {
      const updatedReport = await patchToApi<ReportApiResponse>(`/reports/${selectedReport.id}`, {
        name: newName,
        description: newDescription,
      });
      setSelectedReport(updatedReport);
      
      showToast("Название и описание успешно обновлены");
      handleCloseEditNameModal();
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Произошла ошибка при обновлении отчета";
      showToast(errorMessage);
      throw err; // Прокидываем ошибку, чтобы компонент знал о неудаче
    }
  };

  // Функция для дополнения массива результатов пустыми строками до минимум 10
  const fillWithEmptyRows = useCallback((results: CallAnalysisResult[]): CallAnalysisResult[] => {
    const minRows = 10;
    if (results.length >= minRows) {
      return results;
    }

    const emptyRows: CallAnalysisResult[] = [];
    const emptyRowsCount = minRows - results.length;

    for (let i = 0; i < emptyRowsCount; i++) {
      emptyRows.push({
        id: -(i + 1), // Отрицательные ID для пустых строк
        call_report: {},
        transcript: null,
        timestamp: "",
        is_archived: false,
      });
    }

    return [...results, ...emptyRows];
  }, []);

  // Ref для отслеживания, нужно ли обновлять дашборд
  // Используется для предотвращения лишних загрузок при открытии/закрытии модальных окон
  const shouldRefreshDashboardRef = useRef(false);

  // Callback для обновления данных после изменения колонок в CallTable
  // ВАЖНО: Обновление происходит только если установлен флаг shouldRefreshDashboardRef
  // Это предотвращает загрузку при открытии/закрытии модального окна
  const handleRefreshDashboard = useCallback(() => {
    if (reportId && shouldRefreshDashboardRef.current) {
      shouldRefreshDashboardRef.current = false; // Сбрасываем флаг после использования
      fetchDashboardTasks(reportId);
    } else {
    }
  }, [reportId, fetchDashboardTasks]);

  // ==================== ОБРАБОТЧИКИ ДЛЯ ДАШБОРДА ====================

  // Обработчики пагинации дашборда (используем hook)
  const {
    handlePageChange: handleDashboardPageChange,
    handlePreviousPage: handleDashboardPreviousPage,
    handleNextPage: handleDashboardNextPage,
    handleLimitChange: handleDashboardLimitChange,
  } = usePaginationHandlers({
    currentPage: dashboardCurrentPage,
    totalPages: dashboardTotalPages,
    limit: dashboardLimit,
    setCurrentPage: setDashboardCurrentPage,
    setLimit: setDashboardLimit,
    clearResults: () => setDashboardAnalysisResults([]),
    storageKey: "reportSettings_limit",
  });

  const handleDashboardShowArchivedChange = (checked: boolean) => {
    setDashboardShowArchived(checked);
    setDashboardCurrentPage(1);
    setDashboardAnalysisResults([]);
    localStorage.setItem("reportSettings_showArchived", JSON.stringify(checked));
  };

  // Обработчик архивирования задачи в дашборде (используем hook)
  const handleDashboardArchiveTask = useArchiveTask(
    setDashboardAnalysisResults,
    () => {
      if (reportId && shouldRefreshDashboardRef.current) {
        shouldRefreshDashboardRef.current = false;
        fetchDashboardTasks(reportId);
      }
    }
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#f9f9f9]">
      <Sidebar
        onMenuChange={handleMenuChange}
        activeMenu={activeMenu}
        selectedReportId={selectedReport?.id}
      />
      <div className="flex-1 overflow-auto bg-[#f9f9f9] pl-0">
        {pageMode === "view" ? (
          <>
            {activeMenu === "reports" && (
              <ViewMode
                isLoadingReports={isLoadingReports}
                isLoadingUserData={isLoadingUserData}
                reportsError={reportsError}
                isLoadingViewFromUrl={isLoadingViewFromUrl}
                isLoadingTasks={isLoadingTasks}
                selectedReport={selectedReport}
                analysisResults={analysisResults}
                limit={limit}
                currentPage={currentPage}
                totalPages={totalPages}
                totalCount={totalCount}
                showArchived={showArchived}
                selectedViewId={selectedViewId}
                searchQuery={searchQuery}
                columnVisibilitySettings={columnVisibilitySettings}
                batchQuestions={batchQuestions}
                batchTableRows={batchTableRows}
                initialViews={cachedViews || undefined}
                initialFilters={cachedFilters}
                initialColumnDisplays={cachedColumnDisplays}
                companyId={userData?.company_id?.toString()}
                integrationServiceName={integrationData?.service_name}
                isSummarizationMode={isSummarizationMode}
                isChartViewMode={isChartViewMode}
                hasEditAccess={hasEditAccess()}
                onPageChange={handlePageChange}
                onPreviousPage={handlePreviousPage}
                onNextPage={handleNextPage}
                onLimitChange={handleLimitChange}
                onArchiveTask={handleArchiveTask}
                onShowArchivedChange={handleShowArchivedChange}
                onViewSelect={handleViewSelect}
                onRefreshData={handleRefreshData}
                onViewSaved={handleViewSaved}
                onViewSettingsLoaded={handleViewSettingsLoaded}
                onColumnVisibilitySettingsChange={setColumnVisibilitySettings}
                onFiltersUpdated={handleFiltersUpdated}
                onEditModeToggle={handleModeToggle}
                onBackClick={handleBack}
                onSearchQueryChange={setSearchQuery}
              />
            )}
          </>
        ) : (
          <EditMode
            reportId={reportId}
            companyId={userData?.company_id?.toString()}
            onModeToggle={handleModeToggle}
            onBackClick={handleBack}
            selectedReport={selectedReport}
            currentPrompt={currentPrompt}
            setCurrentPrompt={setCurrentPrompt}
            sheetId={sheetId}
            setSheetId={setSheetId}
            dashboardAnalysisResults={dashboardAnalysisResults}
            isDashboardLoading={isDashboardLoading}
            dashboardCurrentPage={dashboardCurrentPage}
            dashboardLimit={dashboardLimit}
            dashboardTotalPages={dashboardTotalPages}
            dashboardTotalCount={dashboardTotalCount}
            dashboardShowArchived={dashboardShowArchived}
            onDashboardPageChange={handleDashboardPageChange}
            onDashboardPreviousPage={handleDashboardPreviousPage}
            onDashboardNextPage={handleDashboardNextPage}
            onDashboardLimitChange={handleDashboardLimitChange}
            onDashboardShowArchivedChange={handleDashboardShowArchivedChange}
            onDashboardArchiveTask={handleDashboardArchiveTask}
            onSave={handleSaveReport}
            isUpdating={isUpdatingReport}
            integrationData={integrationData}
            parsedReportCrmData={parsedReportCrmData}
            onCrmFieldsUpdate={handleCrmFieldsUpdate}
            checkboxes={checkboxes}
            setCheckboxes={setCheckboxes}
            activeDealTab={activeDealTab}
            setActiveDealTab={setActiveDealTab}
            selectedNumber={selectedNumber}
            setSelectedNumber={setSelectedNumber}
            activeCallTypeTab={activeCallTypeTab}
            setActiveCallTypeTab={setActiveCallTypeTab}
            isFirstCallOnly={isFirstCallOnly}
            setIsFirstCallOnly={setIsFirstCallOnly}
            minDuration={minDuration}
            setMinDuration={setMinDuration}
            maxDuration={maxDuration}
            setMaxDuration={setMaxDuration}
            responsibleData={responsibleData}
            responsibleFilterMode={responsibleFilterMode}
            isLoadingResponsible={isLoadingResponsible}
            responsibleError={responsibleError}
            handleResponsibleItemChange={handleResponsibleItemChange}
            handleResponsibleFilterModeChange={handleResponsibleFilterModeChange}
            fetchResponsibleUsers={fetchResponsibleUsers}
            bitrixEntitiesData={bitrixEntitiesData}
            handleBitrixEntityChange={handleBitrixEntityChange}
            blacklistPhoneNumber={blacklistPhoneNumber}
            setBlacklistPhoneNumber={setBlacklistPhoneNumber}
            blacklistedPhones={blacklistedPhones}
            handleAddToBlacklist={handleAddToBlacklist}
            handleRemoveFromBlacklist={handleRemoveFromBlacklist}
            setSelectedPipelinesData={setSelectedPipelinesData}
            crmQuestions={crmQuestions}
            setCrmQuestions={setCrmQuestions}
            delayBeforeAnalysis={delayBeforeAnalysis}
            setDelayBeforeAnalysis={setDelayBeforeAnalysis}
            customFieldsRules={customFieldsRules}
            setCustomFieldsRules={setCustomFieldsRules}
            considerPreviousCall={considerPreviousCall}
            setConsiderPreviousCall={setConsiderPreviousCall}
            onToggleActive={handleToggleActive}
            isSaveDropdownOpen={isSaveDropdownOpen}
            onToggleSaveDropdown={handleToggleSaveDropdown}
            isTemplateModalOpen={isTemplateModalOpen}
            templateName={templateName}
            setTemplateName={setTemplateName}
            isSavingTemplate={isSavingTemplate}
            onOpenTemplateModal={handleOpenTemplateModal}
            onCloseTemplateModal={handleCloseTemplateModal}
            onSaveTemplate={handleSaveTemplate}
            isEditNameModalOpen={isEditNameModalOpen}
            onOpenEditNameModal={handleOpenEditNameModal}
            onCloseEditNameModal={handleCloseEditNameModal}
            onSaveReportName={handleSaveReportName}
            fillWithEmptyRows={fillWithEmptyRows}
            selectedAudioFile={selectedAudioFile}
            selectedAudioFileUrl={selectedAudioFileUrl}
            isAnalyzing={isAnalyzing}
            isPollingAnalysis={isPollingAnalysis}
            onAudioFileSelected={handleAudioFileSelected}
            onAnalyzeCall={handleAnalyzeCall}
            exportAnalysisSectionRef={exportAnalysisSectionRef}
            hasUnsavedChanges={hasUnsavedChanges}
            noteTemplateValue={noteTemplateValue}
            onNoteTemplateChange={setNoteTemplateValue}
          />
        )}
      </div>

      {/* Toast уведомления */}
      <Toast
        message={toastMessage}
        visible={toastVisible}
        onClose={() => setToastVisible(false)}
      />
    </div>
  );
};

// Toast компонент
const Toast: React.FC<{
  message: string;
  visible: boolean;
  onClose: () => void;
}> = ({ message, visible, onClose }) => {
  useEffect(() => {
    if (visible) {
      const timer = setTimeout(() => {
        onClose();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [visible, onClose]);

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 right-4 bg-[#0177FB] text-white py-2 px-4 rounded-md shadow-lg z-50 animate-fade-in">
      {message}
    </div>
  );
};

export default ReportPage;
