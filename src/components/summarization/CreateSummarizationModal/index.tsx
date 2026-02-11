import React, { useEffect, useRef, useState, useCallback } from "react";
import { CreateSummarizationModalProps, CreationMode, SummarizationItem, Report } from "./types";
import Step1TemplateSelection from "./Step1TemplateSelection";
import Step2ReportSelection from "./Step2ReportSelection";
import Step3FilterSelection, { FilterItem, ModeQuestion } from "./Step3FilterSelection";
import Step4CriteriaSelection from "./Step4CriteriaSelection";
import Step5FinalStep from "./Step5FinalStep";
import { createSummarization, estimateSummarizationCost, SummarizationCostEstimate } from "../../../services/summarizationService";
import { fetchTasks } from "../../../services/reportTasksService";
import Toast from "../../ui/Toast";

// Константа для пустого массива фильтров (чтобы избежать пересоздания на каждый рендер)
const EMPTY_FILTERS: Array<{ mode_question_id: number; operation: string; value: string }> = [];

const CreateSummarizationModal: React.FC<CreateSummarizationModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialReport = null,
  initialStep = 1,
  initialFilters = EMPTY_FILTERS,
  initialSelectedColumnId = null,
}) => {
  const modalRef = useRef<HTMLDivElement | null>(null);

  // Состояния для шагов
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4 | 5>(initialStep);

  // Шаг 1: Выбор шаблона
  const [selectedMode, setSelectedMode] = useState<CreationMode | null>(null);
  const [selectedBaseSummarization, setSelectedBaseSummarization] = useState<SummarizationItem | null>(null);

  // Шаг 2: Выбор отчета
  const [selectedReport, setSelectedReport] = useState<Report | null>(initialReport);

  // Шаг 3: Настройка фильтров
  const [filters, setFilters] = useState<FilterItem[]>([]);
  const [modeQuestions, setModeQuestions] = useState<ModeQuestion[]>([]);
  
  // Функция для преобразования фильтров из формата CallTable в формат FilterItem
  const convertFiltersToFilterItems = useCallback((filtersToConvert: Array<{
    mode_question_id: number;
    operation: string;
    value: string;
  }>): FilterItem[] => {
    return filtersToConvert.map((filter, index) => {
      // Обработка диапазона дат (формат: "2024-01-01-2024-01-31")
      let value = filter.value;
      let valueTo: string | undefined = undefined;
      
      if (filter.operation === "range" && filter.value.includes("-")) {
        const parts = filter.value.split("-");
        if (parts.length >= 2) {
          // Берем последние две части как даты
          value = parts.slice(-2).join("-");
          if (parts.length > 2) {
            valueTo = parts.slice(-1)[0];
            value = parts.slice(-2, -1)[0];
          }
        }
      }
      
      return {
        id: `filter-${Date.now()}-${index}`,
        name: "", // Имя будет заполнено в Step3 при загрузке modeQuestions
        filterType: "question" as const,
        operator: filter.operation || "contains",
        value,
        valueTo,
        questionId: filter.mode_question_id,
        isDeleted: false,
      };
    });
  }, []);

  // Шаг 4: Выбор критерия
  const [selectedColumns, setSelectedColumns] = useState<number[]>([]);
  const [useTranscripts, setUseTranscripts] = useState<boolean>(false);

  // Шаг 5: Финальные данные
  const [summarizationName, setSummarizationName] = useState<string>("");
  const [summarizationPrompt, setSummarizationPrompt] = useState<string>("");
  const [periodStart, setPeriodStart] = useState<string>("");
  const [periodEnd, setPeriodEnd] = useState<string>("");
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [isLoadingPeriods, setIsLoadingPeriods] = useState<boolean>(false);
  const [costEstimate, setCostEstimate] = useState<SummarizationCostEstimate | null>(null);
  const [isEstimating, setIsEstimating] = useState<boolean>(false);
  const estimateTimeoutRef = useRef<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toastVisible, setToastVisible] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>("");

  // Подсчёт количества звонков
  const [tasksCount, setTasksCount] = useState<number | null>(null);
  const [isLoadingTasksCount, setIsLoadingTasksCount] = useState<boolean>(false);
  const tasksCountTimeoutRef = useRef<number | null>(null);

  // Эффект для инициализации начальных значений при открытии модального окна
  useEffect(() => {
    if (isOpen) {
      // Устанавливаем начальный шаг
      setCurrentStep(initialStep);
      
      // Устанавливаем начальный отчет
      if (initialReport) {
        setSelectedReport(initialReport);
      } else {
        setSelectedReport(null);
      }
      
      // Если открываем с шага 3, устанавливаем режим "from_scratch"
      if (initialStep === 3) {
        setSelectedMode("from_scratch");
      }
      
      // Преобразуем и устанавливаем начальные фильтры
      // Важно: делаем это после установки режима, чтобы не перезаписывались другими эффектами
      if (initialFilters.length > 0) {
        const convertedFilters = convertFiltersToFilterItems(initialFilters);
        setFilters(convertedFilters);
      } else {
        setFilters([]);
      }
    } else {
      // Сбрасываем состояние при закрытии
      setCurrentStep(1);
      setSelectedReport(null);
      setFilters([]);
      setSelectedMode(null);
      setSelectedBaseSummarization(null);
      setSelectedColumns([]);
      setUseTranscripts(false);
      setSummarizationName("");
      setSummarizationPrompt("");
      setPeriodStart("");
      setPeriodEnd("");
      setError(null);
    }
  }, [isOpen, initialStep, initialReport, initialFilters, convertFiltersToFilterItems]);

  // Эффект для автозаполнения промпта из выбранной саммаризации при переходе на шаг 5
  useEffect(() => {
    if (selectedBaseSummarization && currentStep === 5 && !summarizationPrompt) {
      // Автозаполняем промпт из выбранной саммаризации
      if (selectedBaseSummarization.prompt) {
        setSummarizationPrompt(selectedBaseSummarization.prompt);
      }
    }
  }, [selectedBaseSummarization, currentStep, summarizationPrompt]);

  // Эффект для загрузки фильтров из выбранной саммаризации
  useEffect(() => {
    if (selectedMode === "based_on" && selectedBaseSummarization && currentStep === 3) {
      // Конвертируем фильтры из саммаризации в формат FilterItem
      const convertedFilters: FilterItem[] = selectedBaseSummarization.filters.map((filter, index) => {
        // Проверяем, какой формат используется (новый или старый)
        let questionId: number | undefined;
        let operator: string;
        let name: string;
        
        if (filter.mode_question_id) {
          // Новый формат
          questionId = filter.mode_question_id;
          operator = filter.operation || "contains";
          name = filter.short_name || "";
        } else if (filter.column) {
          // Старый формат - нужно найти questionId по имени колонки
          // Пока оставим undefined, он будет найден в Step3 по имени
          questionId = undefined;
          operator = "contains"; // По умолчанию
          name = filter.column;
        } else {
          // Неизвестный формат
          questionId = undefined;
          operator = "contains";
          name = "Неизвестный фильтр";
        }
        
        const value = filter.value;
        const filterType: FilterItem["filterType"] = "question";

        return {
          id: `filter-${Date.now()}-${index}`,
          name,
          filterType,
          operator,
          value,
          valueTo: undefined,
          questionId,
          isDeleted: false, // По умолчанию не удален, проверка будет в Step3
        };
      });

      setFilters(convertedFilters);
    }
  }, [selectedMode, selectedBaseSummarization, currentStep]);

  // Эффект для автовыбора колонок из выбранной саммаризации на шаге 4
  useEffect(() => {
    if (selectedMode === "based_on" && selectedBaseSummarization && currentStep === 4) {
      // Автоматически выбираем колонки из mode_question_ids выбранной саммаризации
      if (selectedBaseSummarization.mode_question_ids && selectedBaseSummarization.mode_question_ids.length > 0) {
        setSelectedColumns(selectedBaseSummarization.mode_question_ids);
        // Если есть колонки, значит используем режим колонок, а не транскриптов
        setUseTranscripts(false);
      }
    }
  }, [selectedMode, selectedBaseSummarization, currentStep]);

  // Эффект для автоматического выбора колонки при переходе на шаг 4
  useEffect(() => {
    if (initialSelectedColumnId && currentStep === 4 && selectedColumns.length === 0) {
      // Автоматически выбираем колонку, через которую пользователь зашел
      // Только если колонки еще не выбраны
      setSelectedColumns([initialSelectedColumnId]);
      // Используем режим колонок, а не транскриптов
      setUseTranscripts(false);
    }
  }, [initialSelectedColumnId, currentStep, selectedColumns.length]);

  // Эффект для сброса фильтров при смене отчета
  const previousReportIdRef = useRef<number | string | null>(null);
  useEffect(() => {
    const currentReportId = selectedReport?.id ?? null;
    
    // Если report_id изменился (и предыдущий был не null, чтобы не сбрасывать при первом выборе),
    // или отчет был сброшен (стал null), сбрасываем фильтры и связанные данные
    if (
      (previousReportIdRef.current !== null && currentReportId !== previousReportIdRef.current) ||
      (previousReportIdRef.current !== null && currentReportId === null)
    ) {
      setFilters([]);
      setModeQuestions([]);
      setSelectedColumns([]);
      setUseTranscripts(false);
    }
    
    // Обновляем ref с текущим report_id
    previousReportIdRef.current = currentReportId;
  }, [selectedReport]);

  const handleOverlayClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
      onClose();
    }
  };

  const handleNextStep = () => {
    // Сбрасываем ошибку при переходе на следующий шаг
    setError(null);
    
    if (currentStep === 1) {
      if (selectedMode === "from_scratch") {
        // Если создаем с нуля - переход к шагу 2 (выбор отчета)
        setCurrentStep(2);
      } else if (selectedMode === "based_on" && selectedBaseSummarization) {
        // Если создаем на основе - берем report_id из шаблона и переходим сразу к шагу 3
        if (selectedBaseSummarization.report_id) {
          // Загружаем данные отчета из выбранной саммаризации
          setSelectedReport({
            id: selectedBaseSummarization.report_id,
            name: selectedBaseSummarization.report_name || "",
            description: "",
            integration: selectedBaseSummarization.integration,
            active: true,
          });
        }
        setCurrentStep(3);
      }
    } else if (currentStep === 2) {
      setCurrentStep(3);
    } else if (currentStep === 3) {
      setCurrentStep(4);
    } else if (currentStep === 4) {
      setCurrentStep(5);
    }
  };

  const handlePreviousStep = () => {
    // Сбрасываем ошибку при возврате на предыдущий шаг
    setError(null);

    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as 1 | 2 | 3 | 4 | 5);
    }
  };

  const handleStepClick = (step: 1 | 2 | 3 | 4 | 5) => {
    // Можно переходить только на предыдущие шаги
    if (step >= currentStep) {
      return;
    }

    // Сбрасываем ошибку при переходе
    setError(null);

    setCurrentStep(step);
  };

  const canProceedFromStep1 = selectedMode === "from_scratch" || (selectedMode === "based_on" && selectedBaseSummarization !== null);
  const canProceedFromStep2 = selectedReport !== null;
  const canProceedFromStep4 = useTranscripts || (selectedColumns.length > 0);
  const canProceedFromStep5 = summarizationName.trim() !== "" && summarizationPrompt.trim() !== "" && periodStart !== "" && periodEnd !== "" && !isLoadingPeriods;

  // Функция для преобразования фильтров в формат temp_filters для запроса к /tasks
  const convertFiltersToTempFilters = useCallback((filtersToConvert: FilterItem[]): Array<{
    mode_question_id: number;
    operation: string;
    value: string;
  }> => {
    return filtersToConvert
      .filter((filter) => !filter.isDeleted && filter.questionId && filter.value)
      .map((filter) => {
        let filterValue: string = filter.value;

        // Обработка диапазона дат
        if (filter.filterType === "date" && filter.operator === "range" && filter.valueTo) {
          filterValue = `${filter.value}-${filter.valueTo}`;
        }

        // Обработка multiple_choice (JSON массив) - для temp_filters оставляем как строку
        if (filter.filterType === "question" && filter.questionId) {
          const question = modeQuestions.find((q) => q.id === filter.questionId);
          if (question?.answer_type === "multiple_choice" || question?.answer_type === "list_of_values") {
            // Для temp_filters оставляем как JSON строку
            try {
              const parsed = JSON.parse(filter.value);
              if (Array.isArray(parsed)) {
                filterValue = filter.value; // Оставляем как JSON строку
              }
            } catch {
              // Если не удалось распарсить, оставляем как есть
            }
          }
        }

        return {
          mode_question_id: filter.questionId!,
          operation: filter.operator,
          value: filterValue,
        };
      });
  }, [modeQuestions]);

  // Функция для получения периодов через reportTasksService (демо: моки без реального API)
  const fetchPeriodsFromTasks = useCallback(async (): Promise<{ periodStart: string; periodEnd: string } | null> => {
    if (!selectedReport) {
      return null;
    }

    const reportId = typeof selectedReport.id === "number" ? selectedReport.id : parseInt(String(selectedReport.id), 10);
    const tempFilters = convertFiltersToTempFilters(filters);

    try {
      const first = await fetchTasks({
        reportId,
        limit: 1,
        offset: 0,
        showArchived: false,
        source: "main",
        tempFilters: tempFilters.length > 0 ? tempFilters : null,
      });

      const totalCount = first.totalCount;
      const firstTask = first.tasks && first.tasks.length > 0 ? first.tasks[0] : null;

      if (!firstTask || !firstTask.created) {
        return null;
      }

      const firstTaskCreated = firstTask.created;

      if (totalCount <= 1) {
        return { periodStart: firstTaskCreated, periodEnd: firstTaskCreated };
      }

      const second = await fetchTasks({
        reportId,
        limit: 1,
        offset: totalCount - 1,
        showArchived: false,
        source: "main",
        tempFilters: tempFilters.length > 0 ? tempFilters : null,
      });

      const lastTask = second.tasks && second.tasks.length > 0 ? second.tasks[0] : null;
      if (!lastTask || !lastTask.created) {
        return { periodStart: firstTaskCreated, periodEnd: firstTaskCreated };
      }

      return {
        periodStart: lastTask.created,
        periodEnd: firstTaskCreated,
      };
    } catch (error) {
      throw error;
    }
  }, [selectedReport, filters, convertFiltersToTempFilters]);

  // Функция для получения количества звонков через reportTasksService (демо: моки)
  const fetchTasksCount = useCallback(async () => {
    if (!selectedReport) {
      setTasksCount(null);
      return;
    }

    const reportId = typeof selectedReport.id === "number" ? selectedReport.id : parseInt(String(selectedReport.id), 10);
    const tempFilters = convertFiltersToTempFilters(filters);

    setIsLoadingTasksCount(true);
    try {
      const result = await fetchTasks({
        reportId,
        limit: 1,
        offset: 0,
        showArchived: false,
        source: "main",
        tempFilters: tempFilters.length > 0 ? tempFilters : null,
      });
      setTasksCount(result.totalCount);
    } catch {
      setTasksCount(null);
    } finally {
      setIsLoadingTasksCount(false);
    }
  }, [selectedReport, filters, convertFiltersToTempFilters]);

  // Эффект для загрузки периодов при переходе на шаг 5
  useEffect(() => {
    const loadPeriods = async () => {
      // Загружаем периоды если:
      // - мы на шаге 5
      // - выбран отчет
      // - периоды еще не загружены
      // - не идет процесс загрузки
      if (currentStep === 5 && selectedReport && !periodStart && !periodEnd && !isLoadingPeriods) {
        setIsLoadingPeriods(true);
        try {
          const periods = await fetchPeriodsFromTasks();
          if (periods) {
            setPeriodStart(periods.periodStart);
            setPeriodEnd(periods.periodEnd);
          }
        } catch (error) {
        } finally {
          setIsLoadingPeriods(false);
        }
      }
    };

    loadPeriods();
  }, [currentStep, selectedReport, periodStart, periodEnd, isLoadingPeriods, fetchPeriodsFromTasks]);

  // Ref для отслеживания предыдущих фильтров
  const prevFiltersRef = useRef<string>("");

  // Эффект для загрузки количества звонков при изменении фильтров (с debounce)
  useEffect(() => {
    // Если не на шаге 3+ или нет отчёта — сбрасываем и выходим
    if (currentStep < 3 || !selectedReport) {
      setTasksCount(null);
      prevFiltersRef.current = "";
      return;
    }

    const currentFiltersKey = JSON.stringify(filters);
    const filtersChanged = prevFiltersRef.current !== currentFiltersKey;
    const needsInitialLoad = tasksCount === null && prevFiltersRef.current === "";

    // Запрос только если: первая загрузка ИЛИ фильтры изменились
    if (needsInitialLoad || filtersChanged) {
      // Очищаем предыдущий таймер
      if (tasksCountTimeoutRef.current) {
        clearTimeout(tasksCountTimeoutRef.current);
      }

      // Запускаем с задержкой 500ms
      tasksCountTimeoutRef.current = window.setTimeout(() => {
        fetchTasksCount();
        prevFiltersRef.current = currentFiltersKey;
      }, 500);
    }

    return () => {
      if (tasksCountTimeoutRef.current) {
        clearTimeout(tasksCountTimeoutRef.current);
      }
    };
  }, [currentStep, selectedReport, filters, tasksCount, fetchTasksCount]);

  // Функция для подготовки данных запроса (используется для создания и расчета стоимости)
  const prepareRequestData = useCallback(() => {
    if (!selectedReport) {
      return null;
    }

    // Определяем report_id: из выбранного отчета на шаге 2 или из выбранной саммаризации на шаге 1
    let reportId: number;
    if (selectedReport.id) {
      reportId = typeof selectedReport.id === "number" ? selectedReport.id : parseInt(String(selectedReport.id));
    } else if (selectedBaseSummarization?.report_id) {
      reportId = selectedBaseSummarization.report_id;
    } else {
      return null;
    }

      // Преобразуем фильтры в формат для API
      const apiFilters = filters
        .filter((filter) => !filter.isDeleted && filter.questionId && filter.value)
        .map((filter) => {
          let filterValue: string | string[] = filter.value;

          // Обработка диапазона дат
          if (filter.filterType === "date" && filter.operator === "range" && filter.valueTo) {
            filterValue = `${filter.value}-${filter.valueTo}`;
          }

          // Обработка multiple_choice (JSON массив)
          if (filter.filterType === "question" && filter.questionId) {
            const question = modeQuestions.find((q) => q.id === filter.questionId);
            if (question?.answer_type === "multiple_choice" || question?.answer_type === "list_of_values") {
              try {
                const parsed = JSON.parse(filter.value);
                if (Array.isArray(parsed)) {
                  filterValue = parsed;
                }
              } catch {
                // Если не удалось распарсить, оставляем как есть
              }
            }
          }

          return {
            mode_question_id: filter.questionId!,
            operation: filter.operator,
            value: filterValue,
          };
        });

      // Определяем mode_question_ids на основе выбранного режима в Step4
      // Если выбран режим "transcription", то selectedColumns будет пустым массивом
      const modeQuestionIds = selectedColumns.length > 0 ? selectedColumns : [];

    return {
        name: summarizationName.trim(),
      report_id: reportId,
      period_start: periodStart,
      period_end: periodEnd,
        user_prompt: summarizationPrompt.trim(),
        mode_question_ids: modeQuestionIds,
        filters: apiFilters,
        use_transcripts: useTranscripts,
      };
  }, [
    selectedReport,
    selectedBaseSummarization,
    filters,
    modeQuestions,
    selectedColumns,
    useTranscripts,
    summarizationName,
    summarizationPrompt,
    periodStart,
    periodEnd,
  ]);

  // Функция для запроса стоимости
  const fetchCostEstimate = useCallback(async () => {
    // Рассчитываем стоимость если:
    // - мы на шаге 5
    // - все обязательные поля заполнены
    // - периоды загружены (не идет загрузка)
    if (
      currentStep === 5 &&
      selectedReport &&
      summarizationName.trim() &&
      summarizationPrompt.trim() &&
      periodStart &&
      periodEnd &&
      !isLoadingPeriods
    ) {
      const requestData = prepareRequestData();
      
      if (requestData) {
        setIsEstimating(true);
        try {
          const estimate = await estimateSummarizationCost(requestData);
          setCostEstimate(estimate);
        } catch (error) {
          setCostEstimate(null);
        } finally {
          setIsEstimating(false);
        }
      } else {
        setCostEstimate(null);
      }
    } else {
      // Сбрасываем оценку стоимости если условия не выполнены
      setCostEstimate(null);
    }
  }, [
    currentStep,
    selectedReport,
    summarizationName,
    summarizationPrompt,
    periodStart,
    periodEnd,
    isLoadingPeriods,
    prepareRequestData,
  ]);

  // Эффект для debounce-запроса стоимости при изменении данных на шаге 5
  useEffect(() => {
    // Очищаем предыдущий таймер
    if (estimateTimeoutRef.current) {
      clearTimeout(estimateTimeoutRef.current);
    }

    // Запускаем новый таймер с задержкой 500мс
    estimateTimeoutRef.current = window.setTimeout(() => {
      fetchCostEstimate();
    }, 500);

    // Очистка при размонтировании
    return () => {
      if (estimateTimeoutRef.current) {
        clearTimeout(estimateTimeoutRef.current);
      }
    };
  }, [
    currentStep,
    selectedReport,
    summarizationName,
    summarizationPrompt,
    periodStart,
    periodEnd,
    isLoadingPeriods,
    fetchCostEstimate,
  ]);

  // Функция создания саммаризации
  const handleCreateSummarization = async () => {
    if (!selectedReport || !summarizationName.trim() || !summarizationPrompt.trim() || !periodStart || !periodEnd) {
      setError("Пожалуйста, заполните все обязательные поля");
      return;
    }

    // Очищаем предыдущую ошибку
    setError(null);
    setIsCreating(true);

    try {
      const requestData = prepareRequestData();
      
      if (!requestData) {
        throw new Error("Не удалось подготовить данные для создания саммаризации");
      }

      await createSummarization(requestData);

      // Показываем toast об успехе
      setToastMessage("Саммаризация успешно создана");
      setToastVisible(true);

      // Сбрасываем состояния
      setCurrentStep(1);
      setSelectedMode(null);
      setSelectedBaseSummarization(null);
      setSelectedReport(null);
      setFilters([]);
      setModeQuestions([]);
      setSelectedColumns([]);
      setUseTranscripts(false);
      setSummarizationName("");
      setSummarizationPrompt("");
      setPeriodStart("");
      setPeriodEnd("");
      setCostEstimate(null);
      setIsEstimating(false);
      setError(null);

      onSuccess();
      onClose();
    } catch (error: any) {
      // Формируем сообщение об ошибке
      let errorMessage = "Не удалось создать саммаризацию";
      if (error?.message) {
        errorMessage = error.message;
      } else if (error?.originalMessage) {
        errorMessage = error.originalMessage;
      } else if (typeof error === "string") {
        errorMessage = error;
      }
      
      setError(errorMessage);
      // При ошибке не закрываем модальное окно
    } finally {
      setIsCreating(false);
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[12000] flex items-center justify-center bg-[#050810]/60 backdrop-blur-sm p-4"
      onMouseDown={handleOverlayClick}
    >
      <div
        ref={modalRef}
        className="w-[90vw] min-h-[450px] max-h-[90vh] rounded-[12px] bg-white shadow-xl flex flex-col"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* Шапка модального окна */}
        <div className="flex items-center justify-between p-[10px] bg-[#F3F7FF] rounded-t-[12px] flex-shrink-0">
          {/* Хлебные крошки */}
          <div className="flex items-center gap-[4px]">
            {currentStep >= 1 && (
              <>
                {currentStep === 1 ? (
                  <span className="font-['Montserrat'] text-[12px] font-semibold text-[#415170]">
                    Выбор шаблона
                  </span>
                ) : (
                  <button
                    onClick={() => handleStepClick(1)}
                    className="font-['Montserrat'] text-[12px] font-semibold text-[#67758F] hover:text-[#415170] transition-colors cursor-pointer"
                    type="button"
                  >
                    Выбор шаблона
                  </button>
                )}
                {currentStep >= 2 && (
                  <>
                    <span className="text-[#67758F] text-[12px]">/</span>
                    {currentStep === 2 ? (
                      <span className="font-['Montserrat'] text-[12px] font-semibold text-[#415170]">
                        Выбор отчета
                      </span>
                    ) : (
                      <button
                        onClick={() => handleStepClick(2)}
                        className="font-['Montserrat'] text-[12px] font-semibold text-[#67758F] hover:text-[#415170] transition-colors cursor-pointer"
                        type="button"
                      >
                        Выбор отчета
                      </button>
                    )}
                  </>
                )}
                {currentStep >= 3 && (
                  <>
                    <span className="text-[#67758F] text-[12px]">/</span>
                    {currentStep === 3 ? (
                      <span className="font-['Montserrat'] text-[12px] font-semibold text-[#415170]">
                        Фильтры
                      </span>
                    ) : (
                      <button
                        onClick={() => handleStepClick(3)}
                        className="font-['Montserrat'] text-[12px] font-semibold text-[#67758F] hover:text-[#415170] transition-colors cursor-pointer"
                        type="button"
                      >
                        Фильтры
                      </button>
                    )}
                  </>
                )}
                {currentStep >= 4 && (
                  <>
                    <span className="text-[#67758F] text-[12px]">/</span>
                    {currentStep === 4 ? (
                      <span className="font-['Montserrat'] text-[12px] font-semibold text-[#415170]">
                        Выбор критерия
                      </span>
                    ) : (
                      <button
                        onClick={() => handleStepClick(4)}
                        className="font-['Montserrat'] text-[12px] font-semibold text-[#67758F] hover:text-[#415170] transition-colors cursor-pointer"
                        type="button"
                      >
                        Выбор критерия
                      </button>
                    )}
                  </>
                )}
                {currentStep >= 5 && (
                  <>
                    <span className="text-[#67758F] text-[12px]">/</span>
                    <span className="font-['Montserrat'] text-[12px] font-semibold text-[#415170]">
                      Саммаризация
                    </span>
                  </>
                )}
              </>
            )}
          </div>
          <button
            onClick={() => {
              setError(null);
              onClose();
            }}
            className="flex w-[20px] h-[20px] items-center justify-center rounded-[6px] text-[#67758F] transition-colors hover:bg-[#E0E0E0] hover:text-[#0177FB]"
            aria-label="Закрыть"
            type="button"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 4L4 12M4 4L12 12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {/* Контент модального окна */}
        <div className="flex-1 overflow-y-auto custom-scroll p-[10px]">
          {currentStep === 1 && (
            <Step1TemplateSelection
              selectedMode={selectedMode}
              onModeSelect={setSelectedMode}
              selectedBaseSummarization={selectedBaseSummarization}
              onBaseSummarizationSelect={setSelectedBaseSummarization}
            />
          )}

          {currentStep === 2 && (
            <Step2ReportSelection
              selectedReport={selectedReport}
              onReportSelect={setSelectedReport}
            />
          )}

          {currentStep === 3 && (
            <Step3FilterSelection
              selectedReport={selectedReport}
              filters={filters}
              onFiltersChange={setFilters}
              onModeQuestionsLoad={setModeQuestions}
            />
          )}

          {currentStep === 4 && (
            <Step4CriteriaSelection
              modeQuestions={modeQuestions}
              selectedColumns={selectedColumns}
              onSelectedColumnsChange={setSelectedColumns}
              useTranscripts={useTranscripts}
              onUseTranscriptsChange={setUseTranscripts}
            />
          )}

          {currentStep === 5 && (
            <>
              <Step5FinalStep
                summarizationName={summarizationName}
                onSummarizationNameChange={setSummarizationName}
                summarizationPrompt={summarizationPrompt}
                onSummarizationPromptChange={setSummarizationPrompt}
                periodStart={periodStart}
                onPeriodStartChange={setPeriodStart}
                periodEnd={periodEnd}
                onPeriodEndChange={setPeriodEnd}
                selectedBaseSummarization={selectedBaseSummarization}
                isLoadingPeriods={isLoadingPeriods}
              />
              
              {/* Отображение ошибки */}
              {error && (
                <div className="mt-[10px] p-[12px] bg-[#FEF2F2] border border-[#FEE2E2] rounded-[8px]">
                  <div className="flex items-start gap-[8px]">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="flex-shrink-0 mt-[2px]"
                    >
                      <circle cx="12" cy="12" r="10" stroke="#DC2626" strokeWidth="2" />
                      <path
                        d="M12 8V12M12 16H12.01"
                        stroke="#DC2626"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <div className="flex-1">
                      <p className="font-['Montserrat'] text-[12px] font-medium text-[#DC2626] mb-[4px]">
                        Ошибка создания саммаризации
                      </p>
                      <p className="font-['Montserrat'] text-[11px] text-[#991B1B]">
                        {error}
                      </p>
                    </div>
                    <button
                      onClick={() => setError(null)}
                      className="flex-shrink-0 text-[#DC2626] hover:text-[#991B1B] transition-colors"
                      type="button"
                      aria-label="Закрыть ошибку"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M12 4L4 12M4 4L12 12"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Футер модального окна */}
        <div className="flex flex-col border-t border-[#EFF6FF] mx-[10px] flex-shrink-0">
          {/* Блок с информацией о количестве звонков и стоимости */}
          {currentStep >= 3 && (
            <div className="py-[10px] border-b border-[#EFF6FF] flex justify-between items-center">
              {/* Левая часть — количество звонков */}
              <div className="flex items-center gap-[8px]">
                {isLoadingTasksCount ? (
                  <>
                    <svg
                      className="h-[14px] w-[14px] animate-spin text-[#0177FB]"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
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
                    <span className="font-['Montserrat'] text-[12px] text-[#67758F]">
                      Подсчёт звонков...
                    </span>
                  </>
                ) : tasksCount !== null ? (
                  <span className="font-['Montserrat'] text-[12px] text-[#415170]">
                    Звонков: <span className="font-medium text-[#0177FB]">{tasksCount.toLocaleString('ru-RU')}</span>
                  </span>
                ) : null}
              </div>

              {/* Правая часть — стоимость (только на шаге 5) */}
              {currentStep === 5 && (
                <div className="flex items-center gap-[8px]">
                  {isEstimating ? (
                    <>
                      <svg
                        className="h-[14px] w-[14px] animate-spin text-[#0177FB]"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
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
                      <span className="font-['Montserrat'] text-[12px] text-[#67758F]">
                        Рассчитываем...
                      </span>
                    </>
                  ) : costEstimate ? (
                    <span className="font-['Montserrat'] text-[12px] text-[#415170]">
                      Спишется: <span className="font-medium text-[#0177FB]">~ {Math.round(costEstimate.max_cost / 60)} мин</span>
                    </span>
                  ) : null}
                </div>
              )}
            </div>
          )}

          {/* Кнопки управления */}
          <div className="flex items-center justify-between py-[10px]">
          {/* Левая часть - кнопка "Назад/Закрыть" */}
          <button
            onClick={currentStep === 1 ? onClose : handlePreviousStep}
            className="h-[38px] bg-[#EFF6FF] rounded-[8px] px-[10px] font-['Montserrat'] text-[12px] font-semibold text-[#0177FB] hover:bg-[#F3F7FF] transition-colors flex items-center gap-[6px]"
            type="button"
          >
            <svg width="23" height="22" viewBox="0 0 23 22" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M14.9043 5L8.9043 11L14.9043 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            {currentStep === 1 ? "Закрыть" : "Назад"}
          </button>

          {/* Центр - индикатор шага */}
          <div className="font-['Montserrat'] text-[16px] text-[#0177FB]">
            Шаг <span className="font-semibold text-[#0177FB]">{currentStep}</span>/5
          </div>

          {/* Правая часть - кнопка "Далее/Создать" */}
          {currentStep < 5 ? (
            <button
              onClick={handleNextStep}
              disabled={
                (currentStep === 1 && !canProceedFromStep1) ||
                (currentStep === 2 && !canProceedFromStep2) ||
                (currentStep === 4 && !canProceedFromStep4)
              }
              className={`h-[38px] rounded-[8px] px-[12px] font-['Montserrat'] text-[12px] font-regular text-white transition-colors flex items-center gap-[6px] ${
                (currentStep === 1 && !canProceedFromStep1) ||
                (currentStep === 2 && !canProceedFromStep2) ||
                (currentStep === 4 && !canProceedFromStep4)
                  ? "bg-[#C5D5F5] cursor-not-allowed"
                  : "bg-[#0177FB] hover:bg-[#0159C7]"
              }`}
              type="button"
            >
              Далее
              <svg width="23" height="22" viewBox="0 0 23 22" fill="none" xmlns="http://www.w3.org/2000/svg" className="rotate-180">
                <path d="M14.9043 5L8.9043 11L14.9043 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          ) : (
            <button
              onClick={handleCreateSummarization}
              disabled={!canProceedFromStep5 || isCreating}
              className={`h-[28px] rounded-[8px] px-[10px] font-['Montserrat'] text-[12px] font-semibold text-white transition-colors ${
                !canProceedFromStep5 || isCreating
                  ? "bg-[#C5D5F5] cursor-not-allowed"
                  : "bg-[#0177FB] hover:bg-[#0159C7]"
              }`}
              type="button"
            >
              {isCreating ? "Создание..." : "Создать"}
            </button>
          )}
          </div>
        </div>
      </div>
      
      {/* Toast уведомление */}
      <Toast
        message={toastMessage}
        visible={toastVisible}
        onClose={() => setToastVisible(false)}
      />
    </div>
  );
};

export default CreateSummarizationModal;
