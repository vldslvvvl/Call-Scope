/**
 * Hook для управления CRM фильтрами в ReportPage
 *
 * Инкапсулирует:
 * - Состояния фильтров (checkboxes, duration, responsible users, etc.)
 * - Инициализацию фильтров из данных отчета
 * - Обработчики изменения фильтров
 * - Загрузку ответственных пользователей
 */

import { useState, useCallback, useRef } from "react";
import { fetchIntegrationUsers } from "../services/reportTasksService";
import {
  type ReportSettings,
  type ParsedReportFilters,
  type ParsedReportCrmData,
  type SelectedPipelinesData,
  type PipelineWithStatuses,
  type CustomFieldRule,
  type CrmQuestionData,
  type CrmField,
  type ResponsibleUser,
  type FilterCheckboxes,
  type IntegrationData,
  bitrixEntities,
} from "../pages/Reports/types";
import type { ExportAnalysisSectionRef } from "../components/IntegrationSections/ExportAnalysisSection";

// ==================== TYPES ====================

interface UseCRMFiltersParams {
  integrationData: IntegrationData | null;
  parsedReportFilters: ParsedReportFilters | null;
}

interface UseCRMFiltersReturn {
  // Filter states
  checkboxes: FilterCheckboxes;
  setCheckboxes: React.Dispatch<React.SetStateAction<FilterCheckboxes>>;
  activeDealTab: string;
  setActiveDealTab: React.Dispatch<React.SetStateAction<string>>;
  selectedNumber: number;
  setSelectedNumber: React.Dispatch<React.SetStateAction<number>>;
  activeCallTypeTab: string;
  setActiveCallTypeTab: React.Dispatch<React.SetStateAction<string>>;
  isFirstCallOnly: boolean;
  setIsFirstCallOnly: React.Dispatch<React.SetStateAction<boolean>>;
  minDuration: number | null;
  setMinDuration: React.Dispatch<React.SetStateAction<number | null>>;
  maxDuration: number | null;
  setMaxDuration: React.Dispatch<React.SetStateAction<number | null>>;

  // Responsible users
  responsibleData: ResponsibleUser[];
  setResponsibleData: React.Dispatch<React.SetStateAction<ResponsibleUser[]>>;
  responsibleFilterMode: "include" | "exclude";
  setResponsibleFilterMode: React.Dispatch<
    React.SetStateAction<"include" | "exclude">
  >;
  isLoadingResponsible: boolean;
  responsibleError: string | null;

  // Bitrix entities
  bitrixEntitiesData: Array<{ id: number; name: string; checked: boolean }>;
  setBitrixEntitiesData: React.Dispatch<
    React.SetStateAction<Array<{ id: number; name: string; checked: boolean }>>
  >;

  // Blacklist
  blacklistPhoneNumber: string;
  setBlacklistPhoneNumber: React.Dispatch<React.SetStateAction<string>>;
  blacklistedPhones: Array<{ id: number; phone: string }>;
  setBlacklistedPhones: React.Dispatch<
    React.SetStateAction<Array<{ id: number; phone: string }>>
  >;

  // Pipelines
  selectedPipelinesData: SelectedPipelinesData;
  setSelectedPipelinesData: React.Dispatch<
    React.SetStateAction<SelectedPipelinesData>
  >;

  // Custom fields & CRM questions
  customFieldsRules: CustomFieldRule[];
  setCustomFieldsRules: React.Dispatch<React.SetStateAction<CustomFieldRule[]>>;
  crmQuestions: CrmQuestionData[];
  setCrmQuestions: React.Dispatch<React.SetStateAction<CrmQuestionData[]>>;

  // Delay & previous call
  delayBeforeAnalysis: number | null;
  setDelayBeforeAnalysis: React.Dispatch<React.SetStateAction<number | null>>;
  considerPreviousCall: boolean;
  setConsiderPreviousCall: React.Dispatch<React.SetStateAction<boolean>>;

  // Ref
  exportAnalysisSectionRef: React.RefObject<ExportAnalysisSectionRef>;

  // Functions
  initializeFilterStates: (
    reportSettings: ReportSettings,
    reportFilters: ParsedReportFilters,
    reportCrmData: ParsedReportCrmData
  ) => void;
  fetchResponsibleUsers: () => Promise<void>;
  handleResponsibleItemChange: (id: number) => void;
  handleResponsibleFilterModeChange: (mode: "include" | "exclude") => void;
  handleBitrixEntityChange: (id: number) => void;
  handleAddToBlacklist: () => void;
  handleRemoveFromBlacklist: (id: number) => void;
  handleCrmFieldsUpdate: (fields: CrmField[]) => void;

  // CRM data state (for handleCrmFieldsUpdate)
  parsedReportCrmData: ParsedReportCrmData | null;
  setParsedReportCrmData: React.Dispatch<
    React.SetStateAction<ParsedReportCrmData | null>
  >;
}

// ==================== HOOK ====================

export function useCRMFilters({
  integrationData,
  parsedReportFilters,
}: UseCRMFiltersParams): UseCRMFiltersReturn {
  // ==================== FILTER STATES ====================

  const [checkboxes, setCheckboxes] = useState<FilterCheckboxes>({
    entityLink: false,
    phoneNumber: false,
    callType: false,
    callCounter: false,
    pipeline: false,
    stage: false,
    writeNote: true,
  });

  const [activeDealTab, setActiveDealTab] = useState<string>("first");
  const [selectedNumber, setSelectedNumber] = useState<number>(1);
  const [activeCallTypeTab, setActiveCallTypeTab] = useState<string>("all");
  const [isFirstCallOnly, setIsFirstCallOnly] = useState<boolean>(false);
  const [minDuration, setMinDuration] = useState<number | null>(1);
  const [maxDuration, setMaxDuration] = useState<number | null>(null);

  // ==================== RESPONSIBLE USERS ====================

  const [responsibleData, setResponsibleData] = useState<ResponsibleUser[]>([]);
  const [responsibleFilterMode, setResponsibleFilterMode] = useState<
    "include" | "exclude"
  >("include");
  const [isLoadingResponsible, setIsLoadingResponsible] =
    useState<boolean>(false);
  const [responsibleError, setResponsibleError] = useState<string | null>(null);

  // ==================== BITRIX ENTITIES ====================

  const [bitrixEntitiesData, setBitrixEntitiesData] = useState([
    ...bitrixEntities,
  ]);

  // ==================== BLACKLIST ====================

  const [blacklistPhoneNumber, setBlacklistPhoneNumber] = useState<string>("");
  const [blacklistedPhones, setBlacklistedPhones] = useState<
    Array<{ id: number; phone: string }>
  >([]);

  // ==================== PIPELINES ====================

  const [selectedPipelinesData, setSelectedPipelinesData] =
    useState<SelectedPipelinesData>({ pipelines: [] });

  // ==================== CUSTOM FIELDS & CRM QUESTIONS ====================

  const [customFieldsRules, setCustomFieldsRules] = useState<CustomFieldRule[]>(
    []
  );
  const [crmQuestions, setCrmQuestions] = useState<CrmQuestionData[]>([]);

  // ==================== DELAY & PREVIOUS CALL ====================

  const [delayBeforeAnalysis, setDelayBeforeAnalysis] = useState<number | null>(
    null
  );
  const [considerPreviousCall, setConsiderPreviousCall] =
    useState<boolean>(false);

  // ==================== CRM DATA STATE ====================

  const [parsedReportCrmData, setParsedReportCrmData] =
    useState<ParsedReportCrmData | null>(null);

  // ==================== REFS ====================

  const exportAnalysisSectionRef = useRef<ExportAnalysisSectionRef>(null);

  // ==================== INITIALIZE FILTER STATES ====================

  const initializeFilterStates = useCallback(
    (
      reportSettings: ReportSettings,
      reportFilters: ParsedReportFilters,
      reportCrmData: ParsedReportCrmData
    ) => {
      // Устанавливаем значение для activeDealTab из настроек
      if (reportSettings?.entity_deal_number) {
        const dealNumber = reportSettings.entity_deal_number;
        setActiveDealTab(
          isNaN(Number(dealNumber)) ? String(dealNumber) : "specific"
        );
        if (!isNaN(Number(dealNumber))) {
          setSelectedNumber(Number(dealNumber));
        }
      }

      // Устанавливаем значения фильтров
      if (reportFilters?.only_first_call !== undefined) {
        setIsFirstCallOnly(reportFilters.only_first_call);
      }

      if (reportFilters?.min_duration !== undefined) {
        setMinDuration(reportFilters.min_duration);
      }

      if (reportFilters?.max_duration !== undefined) {
        setMaxDuration(
          reportFilters.max_duration > 0 ? reportFilters.max_duration : null
        );
      }

      // Устанавливаем значение для типа звонка
      if (reportFilters?.allowed_call_types) {
        const callTypes = reportFilters.allowed_call_types;
        if (callTypes.includes("in") && callTypes.includes("out")) {
          setActiveCallTypeTab("all");
        } else if (callTypes.includes("in")) {
          setActiveCallTypeTab("in");
        } else if (callTypes.includes("out")) {
          setActiveCallTypeTab("out");
        }
      }

      // Устанавливаем значения для черного списка телефонов
      if (
        reportFilters?.restricted_phones &&
        Array.isArray(reportFilters.restricted_phones)
      ) {
        const phonesList = reportFilters.restricted_phones.map(
          (phone: string, index: number) => ({
            id: index + 1,
            phone: phone,
          })
        );
        setBlacklistedPhones(phonesList);
      }

      // Обрабатываем system_fields если они есть
      if (
        reportCrmData?.system_fields &&
        Array.isArray(reportCrmData.system_fields)
      ) {
        const systemFields = reportCrmData.system_fields;
        setCheckboxes((prev) => ({
          ...prev,
          entityLink: systemFields.includes("entity_link"),
          phoneNumber: systemFields.includes("phone_number"),
          callType: systemFields.includes("call_type"),
          callCounter: systemFields.includes("index_number"),
          pipeline: systemFields.includes("pipeline"),
          stage: systemFields.includes("stage"),
          writeNote: reportFilters?.write_note ?? true,
        }));
      } else {
        setCheckboxes((prev) => ({
          ...prev,
          writeNote: reportFilters?.write_note ?? true,
        }));
      }

      // Обрабатываем сущности Bitrix
      if (
        reportFilters?.bitrix_entities_in &&
        Array.isArray(reportFilters.bitrix_entities_in)
      ) {
        const selectedEntities = reportFilters.bitrix_entities_in;
        setBitrixEntitiesData(
          bitrixEntities.map((entity) => ({
            ...entity,
            checked: selectedEntities.includes(entity.name),
          }))
        );
      }

      // Обрабатываем ответственных пользователей
      if (
        reportFilters?.responsible_users ||
        reportFilters?.responsible_users_not_in
      ) {
        const excludeUsers = reportFilters.responsible_users_not_in || [];

        if (excludeUsers.length > 0) {
          setResponsibleFilterMode("exclude");
        } else {
          setResponsibleFilterMode("include");
        }
      }

      // Обрабатываем данные pipelines
      if (reportFilters?.pipelines_in || reportFilters?.pipelines_not_in) {
        const includePipelines = reportFilters.pipelines_in || [];
        const excludePipelines = reportFilters.pipelines_not_in || [];

        const allSelectedPipelines: PipelineWithStatuses[] = [
          ...includePipelines.map((pipelineId) => ({
            id: pipelineId,
            filterMode: "include" as const,
          })),
          ...excludePipelines.map((pipelineId) => ({
            id: pipelineId,
            filterMode: "exclude" as const,
          })),
        ];

        setSelectedPipelinesData({ pipelines: allSelectedPipelines });
      }

      // Обрабатываем задержку перед анализом
      if (reportCrmData?.get_deal_timeout !== undefined) {
        setDelayBeforeAnalysis(reportCrmData.get_deal_timeout);
      }

      // Обрабатываем правила фильтрации по полям
      if (
        reportFilters?.custom_fields &&
        Array.isArray(reportFilters.custom_fields)
      ) {
        setCustomFieldsRules(reportFilters.custom_fields);
      }

      // Обрабатываем consider_previous_call (из settings)
      if (reportSettings?.consider_previous_call !== undefined) {
        setConsiderPreviousCall(reportSettings.consider_previous_call);
      } else {
        setConsiderPreviousCall(false); // По умолчанию false
      }
    },
    []
  );

  // ==================== FETCH RESPONSIBLE USERS ====================

  const fetchResponsibleUsers = useCallback(async () => {
    if (!integrationData?.id) return;

    setIsLoadingResponsible(true);
    setResponsibleError(null);

    try {
      const data = await fetchIntegrationUsers(integrationData.id);

      // Получаем сохраненные настройки из parsedReportFilters
      const responsibleUsers = parsedReportFilters?.responsible_users || [];
      const responsibleUsersNotIn =
        parsedReportFilters?.responsible_users_not_in || [];

      const processedData: ResponsibleUser[] = (data || [])
        .filter((user) => user && user.id && user.name)
        .map((user) => {
          const isUserInInclude = responsibleUsers.some((u) =>
            typeof u === "object" ? u.id == user.id : u == user.id
          );
          const isUserInExclude = responsibleUsersNotIn.some((u) =>
            typeof u === "object" ? u.id == user.id : u == user.id
          );
          const isChecked = isUserInInclude || isUserInExclude;
          const filterMode: "include" | "exclude" = isUserInExclude
            ? "exclude"
            : "include";

          return {
            ...user,
            checked: isChecked,
            filterMode: filterMode,
          };
        });

      setResponsibleData(processedData);

      if (responsibleUsersNotIn.length > 0) {
        setResponsibleFilterMode("exclude");
      } else {
        setResponsibleFilterMode("include");
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Неизвестная ошибка";
      setResponsibleError(errorMessage);
    } finally {
      setIsLoadingResponsible(false);
    }
  }, [integrationData?.id, parsedReportFilters]);

  // ==================== HANDLERS ====================

  const handleResponsibleItemChange = useCallback(
    (id: number) => {
      setResponsibleData(
        responsibleData
          .filter((item) => item)
          .map((item) => {
            if (item.id === id) {
              return {
                ...item,
                checked: !item.checked,
                filterMode: !item.checked ? responsibleFilterMode : item.filterMode,
              };
            }
            return item;
          })
      );
    },
    [responsibleData, responsibleFilterMode]
  );

  const handleResponsibleFilterModeChange = useCallback(
    (mode: "include" | "exclude") => {
      setResponsibleFilterMode(mode);
    },
    []
  );

  const handleBitrixEntityChange = useCallback((id: number) => {
    setBitrixEntitiesData((prev) =>
      prev.map((entity) =>
        entity.id === id ? { ...entity, checked: !entity.checked } : entity
      )
    );
  }, []);

  const handleAddToBlacklist = useCallback(() => {
    if (blacklistPhoneNumber.trim()) {
      const newId =
        Math.max(0, ...blacklistedPhones.map((item) => item.id)) + 1;
      setBlacklistedPhones([
        ...blacklistedPhones,
        { id: newId, phone: blacklistPhoneNumber.trim() },
      ]);
      setBlacklistPhoneNumber("");
    }
  }, [blacklistPhoneNumber, blacklistedPhones]);

  const handleRemoveFromBlacklist = useCallback(
    (id: number) => {
      setBlacklistedPhones(blacklistedPhones.filter((item) => item.id !== id));
    },
    [blacklistedPhones]
  );

  const handleCrmFieldsUpdate = useCallback((fields: CrmField[]) => {
    setParsedReportCrmData((prev) => {
      if (!prev) {
        return {
          system_fields: [],
          user_fields: [],
          crm_fields: fields,
        };
      }
      return {
        ...prev,
        crm_fields: fields,
      };
    });
  }, []);

  // ==================== RETURN ====================

  return {
    // Filter states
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

    // Responsible users
    responsibleData,
    setResponsibleData,
    responsibleFilterMode,
    setResponsibleFilterMode,
    isLoadingResponsible,
    responsibleError,

    // Bitrix entities
    bitrixEntitiesData,
    setBitrixEntitiesData,

    // Blacklist
    blacklistPhoneNumber,
    setBlacklistPhoneNumber,
    blacklistedPhones,
    setBlacklistedPhones,

    // Pipelines
    selectedPipelinesData,
    setSelectedPipelinesData,

    // Custom fields & CRM questions
    customFieldsRules,
    setCustomFieldsRules,
    crmQuestions,
    setCrmQuestions,

    // Delay & previous call
    delayBeforeAnalysis,
    setDelayBeforeAnalysis,
    considerPreviousCall,
    setConsiderPreviousCall,

    // CRM data state
    parsedReportCrmData,
    setParsedReportCrmData,

    // Ref
    exportAnalysisSectionRef,

    // Functions
    initializeFilterStates,
    fetchResponsibleUsers,
    handleResponsibleItemChange,
    handleResponsibleFilterModeChange,
    handleBitrixEntityChange,
    handleAddToBlacklist,
    handleRemoveFromBlacklist,
    handleCrmFieldsUpdate,
  };
}

export default useCRMFilters;
