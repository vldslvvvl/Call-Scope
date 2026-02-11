import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { getFromApi, postToApi, patchToApi, deleteFromApi } from "../../services/apiClient";
import { chartColors, ChartColor } from "../../utils/chartColors";
import { isAnswerVariant as checkIsAnswerVariant, validateAllParameters, validateAllFilters } from "./utils";
import { DeleteButton, ParameterHeader } from "./components";
import { useDropdownState } from "./useDropdownState";
import { ColorPicker } from "../ui/ColorPicker";
import { logger } from "../../utils/logger";

export interface ReportItem {
  id: number;
  name: string;
  description?: string;
  created?: string;
  type?: string;
  integration?: {
    id: number;
    service_name: "bitrix24" | "amocrm" | "beeline" | "sipuni" | "mango" | "zoom" | "onlinepbx" | "telegram" | "custom";
  };
}

export interface CreateChartModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChartCreated?: (chartId: number, chartName: string) => void; // Колбэк для уведомления о создании/обновлении графика с ID и именем
  reportId?: number; // reportId для автоматического выбора отчета
  existingCharts?: Array<{ order: number }>; // Существующие графики для расчета order
  userReports?: ReportItem[]; // Список доступных отчетов
  editingChartId?: number; // ID редактируемого графика (если передан - режим редактирования)
}

export interface ModeQuestion {
  id: number;
  report_id: number;
  short_name: string;
  question_text: string;
  context: string;
  answer_format?:
    | "answer_variant"
    | "percentage"
    | "percent"
    | "number"
    | "integer"
    | "число"
    | "text"
    | "rating"
    | "numbered_list"
    | "unordered_list"
    | "date"
    | null
    | undefined;
  answer_type?:
    | "answer_variant"
    | "percentage"
    | "percent"
    | "number"
    | "integer"
    | "число"
    | "text"
    | "rating"
    | "numbered_list"
    | "unordered_list"
    | "multiple_choice"
    | "date"
    | null
    | undefined;
  answer_options?: string | null;
  column_index: number;
  variant_colors?: string | null;
  is_active: boolean;
  created: string;
  updated_at: string;
  data?: string | null;
}

export interface Parameter {
  id: number; // Локальный ID для UI
  apiId?: number; // ID параметра из API (для редактирования)
  name: string;
  isExpanded: boolean;
  selectedQuestionId?: number;
  selectedColor?: ChartColor;
  displayFormat?: "number" | "percentage";
  aggregationType?: "average" | "max" | "min" | string;
  selectedOptions?: string[]; // Для мультивыбора опций
  multipleChoiceOperation?: string; // Для операций множественного выбора (count, percentage_of_total)
}

export interface ChartFilter {
  id: number;
  name: string;
  isExpanded: boolean;
  selectedQuestionId?: number;
  filterType: "date" | "number" | "text" | "list" | "question";
  operator: string;
  value: string;
  valueTo?: string; // для диапазона дат
}

// Интерфейс для операций фильтра
export interface FilterOperation {
  operation: string;
  display_name: string;
}

// Интерфейс для ответа API filter_operations
export interface FilterOperationsResponse {
  result: {
    string: FilterOperation[];
    integer: FilterOperation[];
    date: FilterOperation[];
    multiple_choice: FilterOperation[];
    percent: FilterOperation[];
    list_of_values: FilterOperation[];
  };
}

// Интерфейс для опции дропдауна
export interface DropdownOption {
  label: string;
  value: string;
}

// Интерфейс для кастомного дропдауна
export interface CustomDropdownProps {
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

// Интерфейс для множественного дропдауна
export interface MultiSelectDropdownProps {
  options: DropdownOption[];
  value: string; // JSON строка с массивом выбранных значений
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

// Интерфейс для фильтра на бэке
export interface BackendChartFilter {
  mode_question_id: number;
  operation: string;
  value: string;
}


// Интерфейс для загруженного фильтра графика с бэка
export interface LoadedChartFilter {
  id: number;
  mode_question_id: number;
  operation: string;
  value: string;
}

export interface MetricOption {
  operation: string;
  display_name: string;
}

export interface ChartsOptionsResponse {
  result: {
    metrics_options: {
      integer: MetricOption[];
      percent: MetricOption[];
      multiple_choice: MetricOption[];
    };
  };
}

const CreateChartModal: React.FC<CreateChartModalProps> = ({
  isOpen,
  onClose,
  onChartCreated, // Колбэк для уведомления о создании/обновлении графика
  reportId, // reportId из пропсов (для автоматического выбора)
  existingCharts = [], // Существующие графики для расчета order
  userReports = [], // Список доступных отчетов
  editingChartId, // ID редактируемого графика
}) => {
  const isEditMode = !!editingChartId; // Определяем режим работы модалки
  const [chartName, setChartName] = useState("");
  const [selectedReportId, setSelectedReportId] = useState<number | undefined>(reportId);
  const [parameters, setParameters] = useState<Parameter[]>([
    {
      id: 1,
      name: "",
      isExpanded: true,
      displayFormat: "number",
      aggregationType: "average",
      selectedColor: chartColors[0], // Автоматически назначаем первый цвет
    },
  ]);
  const [chartFilters, setChartFilters] = useState<ChartFilter[]>([]);
  const [originalParameterIds, setOriginalParameterIds] = useState<number[]>([]); // Хранит apiId оригинальных параметров
  const [isFiltersExpanded, setIsFiltersExpanded] = useState<boolean>(true); // Состояние раскрытия секции фильтров
  
  // Локальные состояния для mode_questions
  const [modeQuestions, setModeQuestions] = useState<ModeQuestion[]>([]);
  const [isLoadingModeQuestions, setIsLoadingModeQuestions] = useState<boolean>(false);
  const [modeQuestionsError, setModeQuestionsError] = useState<string | null>(null);
  const [availableFilterOperations, setAvailableFilterOperations] = useState<{
    string: FilterOperation[];
    integer: FilterOperation[];
    date: FilterOperation[];
    multiple_choice: FilterOperation[];
    percent: FilterOperation[];
    list_of_values: FilterOperation[];
  } | null>(null);
  const [, setIsLoadingFilterOperations] = useState(false);

  // Состояния для загруженных фильтров с бэка
  const [loadedChartFilters, setLoadedChartFilters] = useState<LoadedChartFilter[]>([]);
  const [metricsOptions, setMetricsOptions] = useState<{
    integer: MetricOption[];
    percent: MetricOption[];
    multiple_choice: MetricOption[];
  }>({ integer: [], percent: [], multiple_choice: [] });
  const [isLoadingMetricsOptions, setIsLoadingMetricsOptions] = useState(false);
  const [metricsOptionsError, setMetricsOptionsError] = useState<string | null>(
    null
  );
  // Унифицированное управление состоянием дропдаунов
  const dropdownState = useDropdownState();
  
  // Вспомогательные функции для работы с дропдаунами по типам
  const getDropdownKey = (type: string, id: number | string) => `${type}-${id}`;
  
  // Для обратной совместимости создаем функции-обертки
  const isParamDropdownOpen = (id: number) => dropdownState.isDropdownOpen(getDropdownKey("param", id));
  const getParamDropdownPosition = (id: number) => dropdownState.getDropdownPosition(getDropdownKey("param", id));
  const toggleParamDropdown = (id: number) => dropdownState.toggleDropdown(getDropdownKey("param", id));
  
  const isColorDropdownOpen = (id: number) => dropdownState.isDropdownOpen(getDropdownKey("color", id));
  const getColorDropdownPosition = (id: number) => dropdownState.getDropdownPosition(getDropdownKey("color", id));
  const toggleColorDropdown = (id: number) => dropdownState.toggleDropdown(getDropdownKey("color", id));
  
  const isFormatDropdownOpen = (id: string) => dropdownState.isDropdownOpen(getDropdownKey("format", id));
  const getFormatDropdownPosition = (id: string) => dropdownState.getDropdownPosition(getDropdownKey("format", id));
  const toggleFormatDropdown = (id: string) => dropdownState.toggleDropdown(getDropdownKey("format", id));
  
  
  const isFilterParamDropdownOpen = (id: number) => dropdownState.isDropdownOpen(getDropdownKey("filterParam", id));
  const getFilterParamDropdownPosition = (id: number) => dropdownState.getDropdownPosition(getDropdownKey("filterParam", id));
  const toggleFilterParamDropdown = (id: number) => dropdownState.toggleDropdown(getDropdownKey("filterParam", id));
  
  const isFilterOperatorDropdownOpen = (id: number) => dropdownState.isDropdownOpen(getDropdownKey("filterOperator", id));
  const getFilterOperatorDropdownPosition = (id: number) => dropdownState.getDropdownPosition(getDropdownKey("filterOperator", id));
  const toggleFilterOperatorDropdown = (id: number) => dropdownState.toggleDropdown(getDropdownKey("filterOperator", id));
  
  const isReportDropdownOpen = () => dropdownState.isDropdownOpen("report");
  const getReportDropdownPosition = () => dropdownState.getDropdownPosition("report");
  const toggleReportDropdown = () => dropdownState.toggleDropdown("report");
  const [isCreatingChart, setIsCreatingChart] = useState(false);
  const [createChartError, setCreateChartError] = useState<string | null>(null);
  const [customColorInput, setCustomColorInput] = useState<{ [key: number]: string }>({});

  // Состояния для продвинутого color picker
  const [isColorPickerOpen, setIsColorPickerOpen] = useState<boolean>(false);
  const [colorPickerPosition, setColorPickerPosition] = useState<{
    x: number;
    y: number;
  }>({ x: 0, y: 0 });
  const [currentColorParameter, setCurrentColorParameter] = useState<number | null>(null);

  // Функция для расчета следующего order
  const getNextOrder = useCallback(() => {
    if (existingCharts.length === 0) {
      return 1;
    }
    const maxOrder = Math.max(...existingCharts.map(chart => chart.order));
    return maxOrder + 1;
  }, [existingCharts]);

  // Функция для получения следующего доступного цвета по порядку
  const getNextAvailableColor = useCallback((): string | undefined => {
    // Получаем все использованные цвета из текущих параметров
    const usedColors = parameters
      .filter((p) => p.selectedColor)
      .map((p) => p.selectedColor!);

    // Ищем первый доступный цвет из chartColors по порядку
    for (const color of chartColors) {
      if (!usedColors.includes(color)) {
        return color;
      }
    }

    // Если все стандартные цвета использованы, берем первый доступный из кастомных
    const customColors = Object.values(customColorInput).filter(
      (color) => color && !usedColors.includes(color) && !chartColors.includes(color as ChartColor)
    );
    
    // Если есть кастомные цвета, возвращаем первый доступный
    if (customColors.length > 0) {
      return customColors[0];
    }
    
    // Если все стандартные цвета заняты и нет кастомных, возвращаем undefined
    // Пользователь должен будет выбрать цвет вручную
    return undefined;
  }, [parameters, customColorInput]);


  // Функция для обработки мультивыбора опций
  const handleOptionToggle = useCallback((parameterId: number, option: string) => {
    setParameters((prevParameters) => {
      const newParameters = prevParameters.map((param) => {
        if (param.id === parameterId) {
          const currentOptions = param.selectedOptions || [];
          const isSelected = currentOptions.includes(option);
          
          const newOptions = isSelected
            ? currentOptions.filter(opt => opt !== option)
            : [...currentOptions, option];
          
          return {
            ...param,
            selectedOptions: newOptions,
          };
        }
        return param;
      });
      return newParameters;
    });
  }, []);


  // Функции calculate*Position больше не нужны - хук сам вычисляет позицию

  // Загружаем опции метрик и операции фильтров при открытии модального окна
  useEffect(() => {
    if (isOpen) {
      fetchMetricsOptions();
      fetchFilterOperations();
    }
  }, [isOpen]);

  const fetchMetricsOptions = async () => {
    setIsLoadingMetricsOptions(true);
    setMetricsOptionsError(null);

    try {
      const data: ChartsOptionsResponse = await getFromApi<ChartsOptionsResponse>("/charts_options");
      setMetricsOptions(data.result.metrics_options);
    } catch (error) {
      logger.error("Ошибка при загрузке опций метрик:", error);
      setMetricsOptionsError(
        error instanceof Error ? error.message : "Неизвестная ошибка"
      );
    } finally {
      setIsLoadingMetricsOptions(false);
    }
  };

  // Функция для загрузки доступных операций фильтров
  const fetchFilterOperations = async () => {
    setIsLoadingFilterOperations(true);

    try {
      const data: FilterOperationsResponse = await getFromApi<FilterOperationsResponse>('/filter_operations');
      setAvailableFilterOperations(data.result);
    } catch (error) {
      logger.error("Ошибка при загрузке операций фильтров:", error);
    } finally {
      setIsLoadingFilterOperations(false);
    }
  };

  const addParameter = () => {
    // Закрываем все дропдауны при добавлении параметра
    dropdownState.closeAllDropdowns();
    
    const newId =
      parameters.length > 0 ? Math.max(...parameters.map((p) => p.id)) + 1 : 1;
    
    // Автоматически назначаем следующий доступный цвет
    const nextColor = getNextAvailableColor();
    
    const newParameter: Parameter = {
      id: newId,
      name: "",
      isExpanded: true,
      displayFormat: "number",
      aggregationType: "average",
      selectedColor: nextColor, // Автоматически назначаем цвет
    };
    setParameters([...parameters, newParameter]);
  };

  const toggleParameter = (id: number) => {
    // Закрываем все дропдауны при переключении параметра
    dropdownState.closeAllDropdowns();
    
    setParameters(
      parameters.map((param) =>
        param.id === id ? { ...param, isExpanded: !param.isExpanded } : param
      )
    );
  };

  const handleQuestionSelect = useCallback(
    (parameterId: number, questionId: number) => {
      const selectedQuestion = modeQuestions.find((q) => q.id === questionId);

      setParameters((prevParameters) => {
        const newParameters = prevParameters.map((param) => {
          if (param.id === parameterId) {
            // Автоматически устанавливаем формат отображения и тип агрегации на основе answer_format
            let displayFormat: "number" | "percentage" = "number";
            let aggregationType: string = "average";

            if (selectedQuestion?.answer_type === "percent" || selectedQuestion?.answer_format === "percentage") {
              displayFormat = "percentage";
            } else if (selectedQuestion?.answer_type === "number" || selectedQuestion?.answer_type === "число" || selectedQuestion?.answer_type === "integer" || 
                      selectedQuestion?.answer_format === "number" || selectedQuestion?.answer_format === "число" || selectedQuestion?.answer_format === "integer") {
              displayFormat = "number";
            }

            let selectedOptions: string[] | undefined = undefined;
            let multipleChoiceOperation: string | undefined = undefined;

            if (
              (selectedQuestion?.answer_type === "answer_variant" || selectedQuestion?.answer_format === "answer_variant") &&
              selectedQuestion?.answer_options
            ) {
              // Для answer_variant инициализируем пустой массив для мультивыбора
              selectedOptions = [];
              // Устанавливаем первую доступную операцию для множественного выбора
              multipleChoiceOperation =
                metricsOptions.multiple_choice.length > 0
                  ? metricsOptions.multiple_choice[0].operation
                  : "count";
            } else {
              // Для остальных типов используем динамические опции
              const availableOptions =
                displayFormat === "percentage"
                  ? metricsOptions.percent
                  : metricsOptions.integer;

              aggregationType =
                availableOptions.length > 0
                  ? availableOptions[0].operation
                  : "average";
            }

            return {
              ...param,
              selectedQuestionId: questionId,
              displayFormat,
              aggregationType,
              selectedOptions,
              multipleChoiceOperation,
            };
          } else if (param.selectedQuestionId === questionId) {
            // Очищаем выбор вопроса в других параметрах, если он был выбран там
            return {
              ...param,
              selectedQuestionId: undefined,
              selectedColor: undefined,
              selectedOptions: undefined,
              multipleChoiceOperation: undefined,
            };
          }
          return param;
        });
        return newParameters;
      });

      dropdownState.closeDropdown(getDropdownKey("param", parameterId));
    },
    [modeQuestions, metricsOptions]
  );

  // toggleDropdown теперь использует хук через toggleParamDropdown

  const getSelectedQuestionText = useCallback(
    (selectedQuestionId: number | undefined) => {
      const question = modeQuestions.find((q) => q.id === selectedQuestionId);
      return question ? question.short_name || question.question_text : null;
    },
    [modeQuestions]
  );

  const getSelectedFilterQuestionText = useCallback(
    (selectedQuestionId: number | undefined) => {
      const question = modeQuestions.find((q) => q.id === selectedQuestionId);
      return question ? question.short_name || question.question_text : null;
    },
    [modeQuestions]
  );

  // toggleColorDropdown теперь использует хук через toggleColorDropdown


  // toggleFilterDropdown и toggleFilterParameterDropdown теперь используют хук

  const handleFilterQuestionSelect = useCallback(
    (filterId: number, questionId: number) => {
      const selectedQuestion = modeQuestions.find((q) => q.id === questionId);

      setChartFilters((prevFilters) => {
        const newFilters = prevFilters.map((filter) => {
          if (filter.id === filterId) {
            // Определяем тип фильтра на основе выбранного вопроса
            let filterType: "date" | "number" | "text" | "list" | "question" = "text";
            let operator = "contains";

            if (selectedQuestion) {
              const answerType = selectedQuestion.answer_type || selectedQuestion.answer_format || "string";

              // Сначала проверяем date отдельно
              if (answerType === "date") {
                filterType = "date";
                operator = "range";
              } else {
                switch (answerType) {
                  case "percent":
                  case "number":
                  case "integer":
                  case "число":
                    filterType = "number";
                    operator = "greater_or_equal";
                    break;
                  case "answer_variant":
                  case "rating":
                  case "numbered_list":
                  case "unordered_list":
                  case "multiple_choice":
                    filterType = "list";
                    operator = "contains";
                    break;
                  case "text":
                  case "string":
                  default:
                    filterType = "text";
                    operator = "contains";
                    break;
                }
              }

              // Получаем доступные операции для нового типа
              if (availableFilterOperations) {
                const operations = availableFilterOperations[answerType as keyof typeof availableFilterOperations];
                if (operations && operations.length > 0) {
                  operator = operations[0].operation;
                }
              }
            }

            // Определяем начальное значение в зависимости от типа фильтра
            let initialValue = "";
            if (selectedQuestion) {
              const isMultipleChoice = 
                (selectedQuestion.answer_type === "answer_variant" ||
                 selectedQuestion.answer_type === "multiple_choice") &&
                !!selectedQuestion.answer_options;
              
              if (isMultipleChoice) {
                initialValue = JSON.stringify([]); // Пустой массив для множественного выбора
              }
            }

            return {
              ...filter,
              selectedQuestionId: questionId,
              filterType,
              operator,
              value: initialValue,
              valueTo: "",
            };
          } else if (filter.selectedQuestionId === questionId) {
            // Очищаем выбор вопроса в других фильтрах, если он был выбран там
            return {
              ...filter,
              selectedQuestionId: undefined,
              filterType: "text" as const,
              operator: "contains",
              value: "",
              valueTo: "",
            };
          }
          return filter;
        });
        return newFilters;
      });

      dropdownState.closeDropdown(getDropdownKey("filter", filterId));
      dropdownState.closeDropdown(getDropdownKey("filterParam", filterId));
    },
    [modeQuestions, availableFilterOperations]
  );

  // Обработчик изменения оператора фильтра
  const handleFilterOperatorChange = useCallback(
    (filterId: number, newOperator: string) => {
      setChartFilters((prevFilters) =>
        prevFilters.map((filter) =>
          filter.id === filterId
            ? { ...filter, operator: newOperator, value: "", valueTo: "" }
            : filter
        )
      );
    },
    []
  );

  // Обработчик изменения значения фильтра
  const handleFilterValueChange = useCallback(
    (filterId: number, newValue: string) => {
      setChartFilters((prevFilters) =>
        prevFilters.map((filter) =>
          filter.id === filterId
            ? { ...filter, value: newValue }
            : filter
        )
      );
    },
    []
  );

  // Обработчик изменения второго значения фильтра (для диапазонов)
  const handleFilterValueToChange = useCallback(
    (filterId: number, newValue: string) => {
      setChartFilters((prevFilters) =>
        prevFilters.map((filter) =>
          filter.id === filterId
            ? { ...filter, valueTo: newValue }
            : filter
        )
      );
    },
    []
  );

  const handleColorSelect = useCallback(
    (parameterId: number, color: string) => {
      setParameters((prevParameters) => {
        const newParameters = prevParameters.map((param) => {
          if (param.id === parameterId) {
            return { ...param, selectedColor: color };
          }
          return param;
        });
        return newParameters;
      });

      dropdownState.closeDropdown(getDropdownKey("color", parameterId));
    },
    []
  );

  // Функция для обработки кастомного цвета
  const handleCustomColorChange = useCallback((parameterId: number, color: string) => {
    setCustomColorInput(prev => ({
      ...prev,
      [parameterId]: color
    }));
  }, []);

  // Функции для продвинутого color picker
  const openColorPicker = useCallback((parameterId: number, event: React.MouseEvent) => {
    const rect = (event.target as HTMLElement).getBoundingClientRect();
    const pickerWidth = 280;
    const pickerHeight = 450;

    // Вычисляем позицию X (справа от кнопки, но не выходим за экран)
    let x = rect.right + 10;
    if (x + pickerWidth > window.innerWidth) {
      x = rect.left - pickerWidth - 10; // Показываем слева от кнопки
    }

    // Вычисляем позицию Y (не выходим за экран)
    let y = rect.top - 50;
    if (y + pickerHeight > window.innerHeight) {
      y = window.innerHeight - pickerHeight - 20;
    }
    if (y < 20) {
      y = 20;
    }

    setColorPickerPosition({ x, y });
    setCurrentColorParameter(parameterId);
    setIsColorPickerOpen(true);
  }, []);

  // Функция для применения выбранного цвета (callback для ColorPicker)
  const handleColorPickerApply = useCallback((color: string) => {
    if (currentColorParameter !== null) {
      handleCustomColorChange(currentColorParameter, color);
      handleColorSelect(currentColorParameter, color);
    }
    setIsColorPickerOpen(false);
    setCurrentColorParameter(null);
  }, [currentColorParameter, handleCustomColorChange, handleColorSelect]);

  // Функция для отмены выбора цвета (callback для ColorPicker)
  const cancelColorPicker = useCallback(() => {
    setIsColorPickerOpen(false);
    setCurrentColorParameter(null);
  }, []);

  const getAvailableColors = useCallback(
    (currentParameterId: number) => {
      const usedColors = parameters
        .filter((p) => p.id !== currentParameterId && p.selectedColor)
        .map((p) => p.selectedColor!);

      // Фильтруем стандартные цвета, которые не используются
      const availableStandardColors = chartColors.filter(
        (color: ChartColor) => !usedColors.includes(color)
      );

      // Добавляем кастомные цвета, которые не используются
      const customColors = Object.values(customColorInput).filter(
        (color) => color && !usedColors.includes(color) && !chartColors.includes(color as ChartColor)
      );

      return [...availableStandardColors, ...customColors];
    },
    [parameters, customColorInput]
  );

  // Компонент для радиокнопки
  const RadioButton = useCallback(
    ({
      parameterId,
      value,
      label,
      checked,
      onChange,
    }: {
      parameterId: number;
      value: string;
      label: string;
      checked: boolean;
      onChange: (value: string) => void;
    }) => (
      <div
        className={`flex items-center gap-[2px] cursor-pointer bg-[#FFFFFF] rounded-full pl-[2px] pr-[8px] py-[2px] ${
          checked
            ? "border border-[#0177FB] hover:bg-[#EFF6FF]"
            : "border border-[#D9E7FF] hover:bg-[#EFF6FF] hover:border-[#D9E7FF]"
        }`}
        onClick={() => onChange(value)}
      >
        <div className="relative size-[24px] flex items-center justify-center">
          <input
            type="radio"
            name={`aggregation-${parameterId}`}
            value={value}
            checked={checked}
            onChange={() => onChange(value)}
            className="sr-only" // Скрываем стандартный input
          />
          {/* Кастомная радиокнопка */}
          <div
            className={`w-[14px] h-[14px] rounded-[4px] border-[1px] transition-all duration-200 flex items-center justify-center ${
              checked
                ? "border-[#0177FB]"
                : "border-[#D1D5DB] bg-[#FFFFFF] hover:border-[#0177FB]"
            }`}
          >
            {/* Иконка галочки для активного состояния */}
            {checked && (
              <div className="w-[10px] h-[10px] rounded-[2px] bg-[#0177FB]"></div>
            )}
          </div>
        </div>
        <span className={`text-[12px] text-[#415170] ${checked ? "font-medium" : "font-normal"}`}>{label}</span>
      </div>
    ),
    []
  );

  const getSelectedQuestion = useCallback(
    (selectedQuestionId: number | undefined) => {
      return modeQuestions.find((q) => q.id === selectedQuestionId);
    },
    [modeQuestions]
  );

  // Функция для получения доступных вопросов для конкретного параметра
  const getAvailableQuestions = useCallback(
    (currentParameterId: number) => {
      // Получаем ID уже выбранных вопросов в других параметрах
      const usedQuestionIds = parameters
        .filter((param) => param.id !== currentParameterId && param.selectedQuestionId)
        .map((param) => param.selectedQuestionId!);

      // Фильтруем вопросы:
      // 1. Исключаем уже выбранные в других параметрах
      // 2. Показываем только вопросы с типами integer, percent, multiple_choice
      return modeQuestions.filter((question) => {
        // Проверяем, что вопрос не выбран в других параметрах
        if (usedQuestionIds.includes(question.id)) {
          return false;
        }
        
        // Фильтруем по типам ответов: только integer, percent, multiple_choice (и answer_variant как синоним)
        const answerType = question.answer_type || question.answer_format;
        const allowedTypes = ['integer', 'percent', 'multiple_choice', 'answer_variant'];
        
        return allowedTypes.includes(answerType || '');
      });
    },
    [parameters, modeQuestions]
  );

  // Функция для получения доступных вопросов для фильтров
  const getAvailableQuestionsForFilters = useCallback(
    (currentFilterId: number) => {
      // Получаем ID уже выбранных вопросов в других фильтрах
      const usedQuestionIds = chartFilters
        .filter((filter) => filter.id !== currentFilterId && filter.selectedQuestionId)
        .map((filter) => filter.selectedQuestionId!);

      // Фильтруем вопросы, исключая уже выбранные в фильтрах
      return modeQuestions.filter((question) => !usedQuestionIds.includes(question.id));
    },
    [chartFilters, modeQuestions]
  );



  const handleAggregationTypeChange = useCallback(
    (parameterId: number, aggregationType: string) => {
      setParameters((prevParameters) => {
        const newParameters = prevParameters.map((param) => {
          if (param.id === parameterId) {
            return { ...param, aggregationType };
          }
          return param;
        });
        return newParameters;
      });
    },
    []
  );

  const handleMultipleChoiceOperationChange = useCallback(
    (parameterId: number, operation: string) => {
      setParameters((prevParameters) => {
        const newParameters = prevParameters.map((param) => {
          if (param.id === parameterId) {
            return { ...param, multipleChoiceOperation: operation };
          }
          return param;
        });
        return newParameters;
      });
    },
    []
  );

  const removeParameter = useCallback((parameterId: number) => {
    // Закрываем все дропдауны при удалении параметра
    dropdownState.closeAllDropdowns();
    
    setParameters((prevParameters) => {
      const newParameters = prevParameters.filter(
        (param) => param.id !== parameterId
      );
      // Если удаляем последний параметр, добавляем новый
      if (newParameters.length === 0) {
        return [
          {
            id: 1,
            name: "",
            isExpanded: true,
            displayFormat: "number",
            aggregationType: "average",
            selectedColor: chartColors[0], // Автоматически назначаем первый цвет (список пуст)
          },
        ];
      }
      return newParameters;
    });
  }, [dropdownState]);

  const addChartFilter = useCallback(() => {
    // Закрываем все дропдауны при добавлении фильтра
    dropdownState.closeAllDropdowns();
    
    // Проверяем, что modeQuestions доступны
    if (!modeQuestions || modeQuestions.length === 0) {
      return;
    }

    // Получаем доступные вопросы для нового фильтра
    const availableQuestions = modeQuestions.filter((question) => {
      // Исключаем вопросы, которые уже выбраны в других фильтрах
      const usedQuestionIds = chartFilters
        .filter((filter) => filter.selectedQuestionId)
        .map((filter) => filter.selectedQuestionId!);
      return !usedQuestionIds.includes(question.id);
    });

    // Если нет доступных вопросов, не создаем фильтр
    if (availableQuestions.length === 0) {
      return;
    }

    // Автоматически выбираем первый доступный вопрос
    const firstQuestion = availableQuestions[0];
    const selectedQuestion = modeQuestions.find((q) => q.id === firstQuestion.id);

    const newId =
      chartFilters.length > 0 ? Math.max(...chartFilters.map((f) => f.id)) + 1 : 1;

    // Определяем тип фильтра на основе выбранного вопроса
    let filterType: "date" | "number" | "text" | "list" | "question" = "text";
    let operator = "contains";

    if (selectedQuestion) {
      const answerType = selectedQuestion.answer_type || selectedQuestion.answer_format || "string";

      // Сначала проверяем date отдельно
      if (answerType === "date") {
        filterType = "date";
        operator = "range";
      } else {
        switch (answerType) {
          case "percent":
          case "number":
          case "integer":
          case "число":
            filterType = "number";
            operator = "greater_or_equal";
            break;
          case "answer_variant":
          case "rating":
          case "numbered_list":
          case "unordered_list":
          case "multiple_choice":
            filterType = "list";
            operator = "contains";
            break;
          case "text":
          case "string":
          default:
            filterType = "text";
            operator = "contains";
            break;
        }
      }

      // Получаем доступные операции для нового типа
      if (availableFilterOperations) {
        const operations = availableFilterOperations[answerType as keyof typeof availableFilterOperations];
        if (operations && operations.length > 0) {
          operator = operations[0].operation;
        }
      }
    }

    // Определяем начальное значение в зависимости от типа фильтра
    let initialValue = "";
    if (selectedQuestion) {
      const isMultipleChoice = 
        (selectedQuestion.answer_type === "answer_variant" ||
         selectedQuestion.answer_type === "multiple_choice") &&
        !!selectedQuestion.answer_options;
      
      if (isMultipleChoice) {
        initialValue = JSON.stringify([]); // Пустой массив для множественного выбора
      }
    }

    const newFilter: ChartFilter = {
      id: newId,
      name: selectedQuestion?.short_name || "",
      isExpanded: true,
      filterType,
      operator,
      value: initialValue,
      valueTo: "",
      selectedQuestionId: firstQuestion.id,
    };
    setChartFilters([...chartFilters, newFilter]);
  }, [chartFilters, modeQuestions, availableFilterOperations, dropdownState]);

  const removeChartFilter = useCallback(
    (filterId: number) => {
      // Закрываем все дропдауны при удалении фильтра
      dropdownState.closeAllDropdowns();
      
      setChartFilters((prevFilters) => {
        const newFilters = prevFilters.filter(
          (filter) => filter.id !== filterId
        );
        return newFilters;
      });
    },
    [dropdownState]
  );

  // Функция для проверки, является ли фильтр текстовым

  // Функция для получения текста операции фильтра

  // Обработчик изменения значения текстового фильтра

  // Обработчик выбора операции текстового фильтра

  // Функция для парсинга answer_options из строки JSON
  const parseAnswerOptions = useCallback((answerOptions: string | null): string[] => {
    if (!answerOptions) return [];

    try {
      // Пытаемся распарсить как JSON
      const parsed = JSON.parse(answerOptions);
      if (Array.isArray(parsed)) {
        return parsed;
      }
      return [];
    } catch (error) {
      logger.warn("Не удалось распарсить answer_options:", answerOptions);
      return [];
    }
  }, []);

  // Функция для получения вариантов ответа для вопроса
  const getAnswerOptionsForQuestion = useCallback(
    (questionId: number): { label: string; value: string }[] => {
      const question = modeQuestions?.find((q) => q.id === questionId);
      if (!question || !question.answer_options) {
        return [
          { label: "Выберите", value: "" },
          { label: "Да", value: "yes" },
          { label: "Нет", value: "no" },
        ];
      }

      const options = parseAnswerOptions(question.answer_options);
      if (options.length === 0) {
        return [
          { label: "Выберите", value: "" },
          { label: "Да", value: "yes" },
          { label: "Нет", value: "no" },
        ];
      }

      // Преобразуем варианты в формат для дропдауна
      return [
        { label: "Выберите", value: "" },
        ...options.map((option) => ({ label: option, value: option })),
      ];
    },
    [modeQuestions, parseAnswerOptions]
  );

  // Функция для рендера строки фильтра по типу
  const renderChartFilterRow = (filter: ChartFilter) => {
    // Определяем answer_type для текущего фильтра
    let answerType = "string"; // По умолчанию
    if (filter.selectedQuestionId) {
      const question = modeQuestions?.find((q) => q.id === filter.selectedQuestionId);
      answerType = question?.answer_type || question?.answer_format || "string";
    }

    // Получаем доступные операции для текущего answer_type
    let availableOperations: FilterOperation[] = [];
    if (availableFilterOperations && answerType in availableFilterOperations) {
      availableOperations =
        availableFilterOperations[
          answerType as keyof typeof availableFilterOperations
        ];
    }

    // Если операции не загружены, используем fallback
    if (availableOperations.length === 0) {
      switch (answerType) {
        case "integer":
        case "percent":
          availableOperations = [
            { operation: "greater_or_equal", display_name: "Больше или равно" },
            { operation: "less_or_equal", display_name: "Меньше или равно" },
            { operation: "equal", display_name: "Равно" },
          ];
          break;
        case "date":
          availableOperations = [
            { operation: "range", display_name: "Дата от-до" },
            { operation: "exact_date", display_name: "Конкретная дата" },
            { operation: "last_x_days", display_name: "За последние X дней" },
          ];
          break;
        case "multiple_choice":
        case "list_of_values":
        case "answer_variant":
        case "rating":
        case "numbered_list":
        case "unordered_list":
          availableOperations = [
            { operation: "contains", display_name: "Содержит" },
            { operation: "not_contains", display_name: "Не содержит" },
          ];
          break;
        default:
          availableOperations = [
            { operation: "contains", display_name: "Содержит" },
            { operation: "not_contains", display_name: "Не содержит" },
            { operation: "starts_with", display_name: "Начинается с" },
          ];
          break;
      }
    }

    // Универсальный компонент для выбора параметра
    const renderParameterSelector = () => (
      <div style={{ minWidth: 140, flex: 1 }}>
        <div className="relative">
          <button
            type="button"
            ref={(el) =>
              dropdownState.setButtonRef(getDropdownKey("filterParam", filter.id), el)
            }
            disabled={!selectedReportId || modeQuestions.length === 0}
            onClick={() => {
              if (selectedReportId && modeQuestions.length > 0) {
                toggleFilterParamDropdown(filter.id);
              }
            }}
            className={`filter-parameter-dropdown-button w-full h-[38px] px-[10px] bg-[#EFF6FF] border border-[#D9E7FF] text-[12px] font-regular flex items-center justify-between rounded-tl-[8px] rounded-bl-[8px] ${
              !selectedReportId || modeQuestions.length === 0
                ? "bg-[#F6F6F6] text-[#C3C3C3] cursor-not-allowed"
                : "bg-[#EFF6FF] text-[#415170] cursor-pointer focus:outline-none focus:border-[#0177FB]"
            }`}
          >
            <span className="truncate">
              {!selectedReportId
                ? "Сначала выберите отчет"
                : modeQuestions.length === 0
                ? "Нет доступных параметров"
                : filter.selectedQuestionId
                ? getSelectedFilterQuestionText(filter.selectedQuestionId) || "Выберите вопрос"
                : "Выберите вопрос"}
            </span>
            <svg
              width="16"
              height="16"
              viewBox="0 0 12 12"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className={`transition-transform ${
                isFilterParamDropdownOpen(filter.id)
                  ? "rotate-180"
                  : ""
              }`}
            >
              <path
                d="M3 4.5L6 7.5L9 4.5"
                stroke={!selectedReportId || modeQuestions.length === 0 ? "#C3C3C3" : "#0177FB"}
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {/* Выпадающий список */}
          {isFilterParamDropdownOpen(filter.id) &&
            getFilterParamDropdownPosition(filter.id) &&
            createPortal(
              <div
                className="filter-parameter-dropdown-content fixed bg-white border border-[#EBEDF1] rounded-[8px] shadow-lg z-50 max-h-[200px] overflow-y-auto"
                style={{
                  top: getFilterParamDropdownPosition(filter.id)!.top,
                  left: getFilterParamDropdownPosition(filter.id)!.left,
                  width: getFilterParamDropdownPosition(filter.id)!.width,
                }}
              >
                {getAvailableQuestionsForFilters(filter.id).map((question) => {
                  const isSelected = filter.selectedQuestionId === question.id;
                  return (
                    <div
                      key={question.id}
                      onClick={() =>
                        handleFilterQuestionSelect(filter.id, question.id)
                      }
                      className={`px-[12px] py-[10px] cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-[#0177FB] text-white"
                          : "text-[#415170] hover:bg-[#F8FBFF]"
                      } ${
                        isSelected
                          ? "rounded-[6px] mx-[4px] my-[2px]"
                          : ""
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-medium truncate">
                          {question.short_name || question.question_text}
                        </span>
                        {isSelected && (
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 16 16"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              d="M13 4L6 11L3 8"
                              stroke="white"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>,
              document.body
            )}
        </div>
      </div>
    );

    // Универсальный компонент для выбора операции
    const renderOperationSelector = () => {
      // Получаем выбранную операцию для отображения
      const selectedOperation = availableOperations.find(
        (op) => op.operation === filter.operator
      );
      
      return (
        <div style={{ minWidth: 120 }}>
          <div className="relative">
            <button
              type="button"
              ref={(el) =>
                dropdownState.setButtonRef(getDropdownKey("filterOperator", filter.id), el)
              }
              disabled={!filter.selectedQuestionId || availableOperations.length === 0}
              onClick={() => {
                if (filter.selectedQuestionId && availableOperations.length > 0) {
                  toggleFilterOperatorDropdown(filter.id);
                }
              }}
              className={`filter-operator-dropdown-button w-full h-[38px] px-[10px] text-[12px] font-regular flex items-center justify-between ${
                !filter.selectedQuestionId || availableOperations.length === 0
                  ? "bg-[#F6F6F6] text-[#C3C3C3] cursor-not-allowed border-t border-b border-[#D9E7FF]"
                  : isFilterOperatorDropdownOpen(filter.id)
                  ? "bg-[#EFF6FF] text-[#415170] cursor-pointer border border-[#0177FB]"
                  : "bg-[#EFF6FF] text-[#415170] cursor-pointer border-t border-b border-[#D9E7FF]"
              }`}
            >
              <span className="truncate">
                {!filter.selectedQuestionId
                  ? "Выберите параметр"
                  : availableOperations.length === 0
                  ? "Нет доступных операций"
                  : selectedOperation
                  ? selectedOperation.display_name
                  : "Выберите операцию"}
              </span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 12 12"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className={`transition-transform ${
                  isFilterOperatorDropdownOpen(filter.id)
                    ? "rotate-180"
                    : ""
                }`}
              >
                <path
                  d="M3 4.5L6 7.5L9 4.5"
                  stroke={!filter.selectedQuestionId || availableOperations.length === 0 ? "#C3C3C3" : "#0177FB"}
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {/* Выпадающий список */}
            {isFilterOperatorDropdownOpen(filter.id) &&
              getFilterOperatorDropdownPosition(filter.id) &&
              createPortal(
                <div
                  className="filter-operator-dropdown-content fixed bg-white border border-[#EBEDF1] rounded-[8px] shadow-lg z-50 max-h-[200px] overflow-y-auto"
                  style={{
                    top: getFilterOperatorDropdownPosition(filter.id)!.top,
                    left: getFilterOperatorDropdownPosition(filter.id)!.left,
                    width: getFilterOperatorDropdownPosition(filter.id)!.width,
                  }}
                >
                  {availableOperations.map((operation) => {
                    const isSelected = filter.operator === operation.operation;
                    return (
                      <div
                        key={operation.operation}
                        onClick={() => {
                          handleFilterOperatorChange(filter.id, operation.operation);
                          dropdownState.closeDropdown(getDropdownKey("filterOperator", filter.id));
                        }}
                        className={`px-[12px] py-[10px] cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-[#0177FB] text-white"
                            : "text-[#415170] hover:bg-[#F8FBFF]"
                        } ${
                          isSelected
                            ? "rounded-[6px] mx-[4px] my-[2px]"
                            : ""
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[12px] font-medium truncate">
                            {operation.display_name}
                          </span>
                          {isSelected && (
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 16 16"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                d="M13 4L6 11L3 8"
                                stroke="white"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>,
                document.body
              )}
          </div>
        </div>
      );
    };

    switch (filter.filterType) {
      case "date":
        return (
          <div className="flex items-center w-full mx-[20px]" style={{ width: "calc(100% - 40px)" }}>
            {renderParameterSelector()}
            {renderOperationSelector()}
            {filter.operator === "range" ? (
              <>
                <input
                  type="date"
                  value={filter.value}
                  onChange={(e) =>
                    handleFilterValueChange(filter.id, e.target.value)
                  }
                  onFocus={() => dropdownState.closeAllDropdowns()}
                  className="flex-1 h-[38px] px-[12px] bg-[#F6F6F6] border border-[#EDEDED] font-['Montserrat'] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px] placeholder:text-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%]"
                />
                <input
                  type="date"
                  value={filter.valueTo || ""}
                  onChange={(e) =>
                    handleFilterValueToChange(filter.id, e.target.value)
                  }
                  onFocus={() => dropdownState.closeAllDropdowns()}
                  className="flex-1 h-[38px] px-[12px] bg-[#F6F6F6] border border-[#EDEDED] font-['Montserrat'] rounded-tr-[6px] rounded-br-[6px] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px] placeholder:text-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%]"
                />
              </>
            ) : filter.operator === "last_x_days" ? (
              <input
                type="number"
                min={1}
                value={filter.value}
                onChange={(e) =>
                  handleFilterValueChange(filter.id, e.target.value)
                }
                onFocus={() => dropdownState.closeAllDropdowns()}
                className="flex-1 h-[38px] px-[12px] bg-[#F6F6F6] border border-[#EDEDED] font-['Montserrat'] rounded-tr-[6px] rounded-br-[6px] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px] placeholder:text-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%]"
              />
            ) : (
              <input
                type="date"
                value={filter.value}
                onChange={(e) =>
                  handleFilterValueChange(filter.id, e.target.value)
                }
                onFocus={() => dropdownState.closeAllDropdowns()}
                className="flex-1 h-[38px] px-[12px] bg-[#F6F6F6] border border-[#EDEDED] font-['Montserrat'] rounded-tr-[6px] rounded-br-[6px] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px] placeholder:text-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%]"
              />
            )}
            <DeleteButton onClick={() => removeChartFilter(filter.id)} variant="icon" />
          </div>
        );
      case "number":
        return (
          <div className="flex items-center w-full mx-[20px]" style={{ width: "calc(100% - 40px)" }}>
            {renderParameterSelector()}
            {renderOperationSelector()}
            <input
              type="number"
              value={filter.value}
              placeholder="Введите значение"
              onChange={(e) =>
                handleFilterValueChange(filter.id, e.target.value)
              }
              onFocus={() => dropdownState.closeAllDropdowns()}
              className="flex-1 h-[38px] px-[12px] bg-[#F6F6F6] border border-[#EDEDED] font-['Montserrat'] rounded-tr-[6px] rounded-br-[6px] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px] placeholder:text-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%]"
            />
            <button
              onClick={() => removeChartFilter(filter.id)}
              className="ml-[6px] flex items-center bg-[#FFF0F0] w-[38px] h-[38px] justify-center text-[12px] font-medium text-[#FF4B55] hover:text-[#FF3333] hover:bg-[#FF4C0033]  rounded-[6px] transition-colors"
            >
              
              <svg width="21" height="21" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M14.3722 7.17188H7.37215V15.3385C7.37215 15.6607 7.63332 15.9219 7.95548 15.9219H13.7888C14.111 15.9219 14.3722 15.6607 14.3722 15.3385V7.17188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M6.20614 7.17188H15.5395" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M12.6215 5.42188H9.1215C8.79933 5.42188 8.53817 5.68304 8.53817 6.00521V7.17188H13.2048V6.00521C13.2048 5.68304 12.9437 5.42188 12.6215 5.42188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>

            </button>
          </div>
        );
      case "text":
        return (
          <div className="flex items-center w-full mx-[20px]" style={{ width: "calc(100% - 40px)" }}>
            {renderParameterSelector()}
            {renderOperationSelector()}
            <input
              type="text"
              value={filter.value}
              placeholder="Введите значение"
              onChange={(e) =>
                handleFilterValueChange(filter.id, e.target.value)
              }
              onFocus={() => dropdownState.closeAllDropdowns()}
              className="flex-1 h-[38px] px-[12px] bg-[#F6F6F6] border border-[#EDEDED] font-['Montserrat'] rounded-tr-[6px] rounded-br-[6px] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px] placeholder:text-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%]"
            />
            <button
              onClick={() => removeChartFilter(filter.id)}
              className="ml-[6px] flex items-center bg-[#FFF0F0] w-[38px] h-[38px] justify-center text-[12px] font-medium text-[#FF4B55] hover:text-[#FF3333] hover:bg-[#FF4C0033]  rounded-[6px] transition-colors"
            >
              <svg width="21" height="21" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M14.3722 7.17188H7.37215V15.3385C7.37215 15.6607 7.63332 15.9219 7.95548 15.9219H13.7888C14.111 15.9219 14.3722 15.6607 14.3722 15.3385V7.17188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M6.20614 7.17188H15.5395" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M12.6215 5.42188H9.1215C8.79933 5.42188 8.53817 5.68304 8.53817 6.00521V7.17188H13.2048V6.00521C13.2048 5.68304 12.9437 5.42188 12.6215 5.42188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>

            </button>
          </div>
        );
      case "list":
        // Для случая "list" проверяем, нужен ли multiple_choice
        const listQuestion = modeQuestions?.find(
          (q) => q.id === filter.selectedQuestionId
        );
        let isListMultipleChoice = false;

        if (listQuestion) {
          isListMultipleChoice =
            (listQuestion.answer_type === "answer_variant" ||
              listQuestion.answer_type === "multiple_choice") &&
            !!listQuestion.answer_options;
        }

        return (
          <div className="flex items-center w-full mx-[20px]" style={{ width: "calc(100% - 40px)" }}>
            {renderParameterSelector()}
            {renderOperationSelector()}
            {isListMultipleChoice ? (
              <MultiSelectDropdown
                options={getAnswerOptionsForQuestion(
                  filter.selectedQuestionId || 0
                ).filter((opt) => opt.value !== "")}
                value={filter.value}
                onChange={(value) => handleFilterValueChange(filter.id, value)}
                placeholder="Выберите варианты"
              />
            ) : (
              <CustomDropdown
                options={getAnswerOptionsForQuestion(
                  filter.selectedQuestionId || 0
                )}
                value={filter.value}
                onChange={(value) =>
                  handleFilterValueChange(filter.id, value)
                }
                placeholder="Выберите"
              />
            )}
            <button
              onClick={() => removeChartFilter(filter.id)}
              className="ml-[6px] flex items-center bg-[#FFF0F0] w-[38px] h-[38px] justify-center text-[12px] font-medium text-[#FF4B55] hover:text-[#FF3333] hover:bg-[#FF4C0033]  rounded-[6px] transition-colors"
            >
              <svg width="21" height="21" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M14.3722 7.17188H7.37215V15.3385C7.37215 15.6607 7.63332 15.9219 7.95548 15.9219H13.7888C14.111 15.9219 14.3722 15.6607 14.3722 15.3385V7.17188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M6.20614 7.17188H15.5395" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M12.6215 5.42188H9.1215C8.79933 5.42188 8.53817 5.68304 8.53817 6.00521V7.17188H13.2048V6.00521C13.2048 5.68304 12.9437 5.42188 12.6215 5.42188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>

            </button>
          </div>
        );
      case "question":
        // Рендерим фильтр для вопроса на основе его типа
        const question = modeQuestions?.find((q) => q.id === filter.selectedQuestionId);
        if (!question) return null;

        // Обработка вопросов с типом даты (answer_type === 'date') вне switch, чтобы не нарушать типизацию union
        if (question.answer_type === 'date' || question.answer_format === 'date') {
          return (
            <div className="flex items-center w-full mx-[20px]" style={{ width: "calc(100% - 40px)" }}>
              {renderParameterSelector()}
              {renderOperationSelector()}
              {filter.operator === "range" ? (
                <>
                  <input
                    type="date"
                    value={filter.value}
                    onChange={(e) =>
                      handleFilterValueChange(filter.id, e.target.value)
                    }
                    onFocus={() => dropdownState.closeAllDropdowns()}
                    className="flex-1 h-[38px] px-[12px] bg-[#F6F6F6] border border-[#EDEDED] font-['Montserrat'] rounded-tr-[6px] rounded-br-[6px] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px] placeholder:text-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%]"
                  />
                  <input
                    type="date"
                    value={filter.valueTo || ""}
                    onChange={(e) =>
                      handleFilterValueToChange(filter.id, e.target.value)
                    }
                    onFocus={() => dropdownState.closeAllDropdowns()}
                    className="flex-1 h-[38px] px-[12px] bg-[#F6F6F6] border border-[#EDEDED] font-['Montserrat'] rounded-tr-[6px] rounded-br-[6px] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px] placeholder:text-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%]"
                  />
                </>
              ) : filter.operator === "last_x_days" ? (
                <input
                  type="number"
                  min={1}
                  value={filter.value}
                  onChange={(e) =>
                    handleFilterValueChange(filter.id, e.target.value)
                  }
                  onFocus={() => dropdownState.closeAllDropdowns()}
                  className="flex-1 h-[38px] px-[12px] bg-[#F6F6F6] border border-[#EDEDED] font-['Montserrat'] rounded-tr-[6px] rounded-br-[6px] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px] placeholder:text-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%]"
                />
              ) : (
                <input
                  type="date"
                  value={filter.value}
                  onChange={(e) =>
                    handleFilterValueChange(filter.id, e.target.value)
                  }
                  onFocus={() => dropdownState.closeAllDropdowns()}
                  className="flex-1 h-[38px] px-[12px] bg-[#F6F6F6] border border-[#EDEDED] font-['Montserrat'] rounded-tr-[6px] rounded-br-[6px] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px] placeholder:text-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%]"
                />
              )}
              <button
                onClick={() => removeChartFilter(filter.id)}
                className="ml-[6px] flex items-center bg-[#FFF0F0] w-[38px] h-[38px] justify-center text-[12px] font-medium text-[#FF4B55] hover:text-[#FF3333] hover:bg-[#FF4C0033]  rounded-[6px] transition-colors"
              >
                <svg width="21" height="21" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M14.3722 7.17188H7.37215V15.3385C7.37215 15.6607 7.63332 15.9219 7.95548 15.9219H13.7888C14.111 15.9219 14.3722 15.6607 14.3722 15.3385V7.17188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M6.20614 7.17188H15.5395" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M12.6215 5.42188H9.1215C8.79933 5.42188 8.53817 5.68304 8.53817 6.00521V7.17188H13.2048V6.00521C13.2048 5.68304 12.9437 5.42188 12.6215 5.42188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>

              </button>
            </div>
          );
        }

        // Определяем, есть ли варианты ответов для более точного определения типа
        let hasAnswerOptions = false;
        if (question.answer_options) {
          try {
            const options = JSON.parse(question.answer_options);
            hasAnswerOptions = Array.isArray(options) && options.length > 0;
          } catch (error) {
            hasAnswerOptions = false;
          }
        }

        switch (question.answer_type || question.answer_format || "string") {
          case "percent":
          case "number":
          case "integer":
          case "число":
            return (
              <div className="flex items-center w-full mx-[20px]" style={{ width: "calc(100% - 40px)" }}>
                {renderParameterSelector()}
                {renderOperationSelector()}
                <input
                  type="number"
                  value={filter.value}
                  placeholder="Введите значение"
                  onChange={(e) =>
                    handleFilterValueChange(filter.id, e.target.value)
                  }
                  onFocus={() => dropdownState.closeAllDropdowns()}
                  className="flex-1 h-[38px] px-[12px] bg-[#F6F6F6] border border-[#EDEDED] font-['Montserrat'] rounded-tr-[6px] rounded-br-[6px] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px] placeholder:text-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%]"
                />
                <button
                  onClick={() => removeChartFilter(filter.id)}
                  className="ml-[6px] flex items-center bg-[#FFF0F0] w-[38px] h-[38px] justify-center text-[12px] font-medium text-[#FF4B55] hover:text-[#FF3333] hover:bg-[#FF4C0033]  rounded-[6px] transition-colors"
                >
<svg width="21" height="21" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M14.3722 7.17188H7.37215V15.3385C7.37215 15.6607 7.63332 15.9219 7.95548 15.9219H13.7888C14.111 15.9219 14.3722 15.6607 14.3722 15.3385V7.17188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M6.20614 7.17188H15.5395" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M12.6215 5.42188H9.1215C8.79933 5.42188 8.53817 5.68304 8.53817 6.00521V7.17188H13.2048V6.00521C13.2048 5.68304 12.9437 5.42188 12.6215 5.42188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>

                </button>
              </div>
            );
          case "answer_variant":
          case "rating":
          case "numbered_list":
          case "unordered_list":
          case "multiple_choice":
            // Если есть варианты ответов, показываем дропдаун с вариантами
            if (hasAnswerOptions) {
              // Определяем multiple_choice по четким критериям
              let isMultipleChoice =
                (question.answer_type === "answer_variant" ||
                  question.answer_type === "multiple_choice") &&
                !!question.answer_options;

              return (
                <div className="flex items-center w-full mx-[20px]" style={{ width: "calc(100% - 40px)" }}>
                  {renderParameterSelector()}
                  {renderOperationSelector()}
                  {isMultipleChoice ? (
                    <MultiSelectDropdown
                      options={getAnswerOptionsForQuestion(
                        filter.selectedQuestionId || 0
                      ).filter((opt) => opt.value !== "")}
                      value={filter.value}
                      onChange={(value) =>
                        handleFilterValueChange(filter.id, value)
                      }
                      placeholder="Выберите варианты"
                    />
                  ) : (
                    <CustomDropdown
                      options={getAnswerOptionsForQuestion(
                        filter.selectedQuestionId || 0
                      )}
                      value={filter.value}
                      onChange={(value) =>
                        handleFilterValueChange(filter.id, value)
                      }
                      placeholder="Выберите"
                    />
                  )}
                              <button
              onClick={() => removeChartFilter(filter.id)}
              className="ml-[6px] flex items-center bg-[#FFF0F0] w-[38px] h-[38px] justify-center text-[12px] font-medium text-[#FF4B55] hover:text-[#FF3333] hover:bg-[#FF4C0033]  rounded-[6px] transition-colors"
            >
              
              <svg width="21" height="21" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M14.3722 7.17188H7.37215V15.3385C7.37215 15.6607 7.63332 15.9219 7.95548 15.9219H13.7888C14.111 15.9219 14.3722 15.6607 14.3722 15.3385V7.17188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M6.20614 7.17188H15.5395" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M12.6215 5.42188H9.1215C8.79933 5.42188 8.53817 5.68304 8.53817 6.00521V7.17188H13.2048V6.00521C13.2048 5.68304 12.9437 5.42188 12.6215 5.42188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>

            </button>
                </div>
              );
            } else {
              // Если вариантов нет, показываем текстовое поле
              return (
                <div className="flex items-center w-full mx-[20px]" style={{ width: "calc(100% - 40px)" }}>
                  {renderParameterSelector()}
                  {renderOperationSelector()}
                  <input
                    type="text"
                    value={filter.value}
                    onChange={(e) =>
                      handleFilterValueChange(filter.id, e.target.value)
                    }
                    onFocus={() => dropdownState.closeAllDropdowns()}
                    className="flex-1 h-[38px] px-[12px] bg-white border border-[#D1D5DB] font-['Montserrat'] rounded-tr-[6px] rounded-bl-[6px] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px]"
                  />
                              <button
              onClick={() => removeChartFilter(filter.id)}
              className="ml-[6px] flex items-center bg-[#FFF0F0] w-[38px] h-[38px] justify-center text-[12px] font-medium text-[#FF4B55] hover:text-[#FF3333] hover:bg-[#FF4C0033]  rounded-[6px] transition-colors"
            >
              
              <svg width="21" height="21" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M14.3722 7.17188H7.37215V15.3385C7.37215 15.6607 7.63332 15.9219 7.95548 15.9219H13.7888C14.111 15.9219 14.3722 15.6607 14.3722 15.3385V7.17188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M6.20614 7.17188H15.5395" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M12.6215 5.42188H9.1215C8.79933 5.42188 8.53817 5.68304 8.53817 6.00521V7.17188H13.2048V6.00521C13.2048 5.68304 12.9437 5.42188 12.6215 5.42188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>

            </button>
                </div>
              );
            }
          case "text":
          case "string":
          default:
            // По умолчанию текстовый фильтр
            return (
              <div className="flex items-center w-full mx-[20px]" style={{ width: "calc(100% - 40px)" }}>
                
                {renderParameterSelector()}
                {renderOperationSelector()}
                <input
                  type="text"
                  value={filter.value}
                  placeholder="Введите значение"
                  onChange={(e) =>
                    handleFilterValueChange(filter.id, e.target.value)
                  }
                  onFocus={() => dropdownState.closeAllDropdowns()}
                  className="flex-1 h-[38px] px-[12px] bg-[#F6F6F6] border border-[#EDEDED] font-['Montserrat'] rounded-tr-[6px] rounded-br-[6px] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px] placeholder:text-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%]"
                />
                <button
                  onClick={() => removeChartFilter(filter.id)}
                  className="ml-[6px] flex items-center bg-[#FFF0F0] w-[38px] h-[38px] justify-center text-[12px] font-medium text-[#FF4B55] hover:text-[#FF3333] hover:bg-[#FF4C0033]  rounded-[6px] transition-colors"
                >
                  <svg width="21" height="21" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M14.3722 7.17188H7.37215V15.3385C7.37215 15.6607 7.63332 15.9219 7.95548 15.9219H13.7888C14.111 15.9219 14.3722 15.6607 14.3722 15.3385V7.17188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M6.20614 7.17188H15.5395" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M12.6215 5.42188H9.1215C8.79933 5.42188 8.53817 5.68304 8.53817 6.00521V7.17188H13.2048V6.00521C13.2048 5.68304 12.9437 5.42188 12.6215 5.42188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>

                </button>
              </div>
            );
        }
      default:
        return null;
    }
  };

  // Кастомный дропдаун
  const CustomDropdown: React.FC<CustomDropdownProps> = ({
    options,
    value,
    onChange,
    placeholder = "Выберите",
    disabled = false,
  }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (
          dropdownRef.current &&
          !dropdownRef.current.contains(event.target as Node)
        ) {
          setIsOpen(false);
        }
      };

      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }, []);

    const selectedOption = options.find((option) => option.value === value);

    const handleOptionClick = (optionValue: string) => {
      onChange(optionValue);
      setIsOpen(false);
    };

    return (
      <div className="relative" ref={dropdownRef} style={{ minWidth: 120 }}>
        <div
          className={`h-[38px] px-[12px] bg-[#EFF6FF] flex items-center justify-between cursor-pointer min-w-[100px] ${
            disabled
              ? "bg-[#EFF6FF] border border-[#D1D5DB] cursor-not-allowed"
              : isOpen
              ? "border border-[#0177FB] text-[#0177FB]"
              : "border border-[#D9E7FF] text-[#415170]"
          }`}
          onClick={() => !disabled && setIsOpen(!isOpen)}
        >
          <span className="text-[12px] font-['Montserrat']">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 12 12"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={`transform transition-transform ${
              isOpen ? "rotate-180" : "rotate-0"
            }`}
            style={{
              filter:
                "invert(29%) sepia(91%) saturate(1954%) hue-rotate(202deg) brightness(95%) contrast(98%)",
            }}
          >
            <path
              d="M3 4.5L6 7.5L9 4.5"
              stroke={!disabled ? "#0177FB" : "#C3C3C3"}
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {isOpen && !disabled && (
          <div className="absolute left-0 w-full bg-white rounded-b-[6px] z-10 max-h-[200px] overflow-y-auto border-l border-r border-b border-[#0177FB] custom-scrollbar">
            {options.map((option) => (
              <div
                key={option.value}
                className={`px-[12px] py-[8px] text-[12px] font-['Montserrat'] cursor-pointer hover:bg-[#EFF6FF] transition-colors ${
                  value === option.value
                    ? "bg-[#EFF6FF] text-[#0177FB]"
                    : "text-[#415170]"
                }`}
                onClick={() => handleOptionClick(option.value)}
              >
                {option.label}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Компонент множественного дропдауна
  const MultiSelectDropdown: React.FC<MultiSelectDropdownProps> = ({
    options,
    value,
    onChange,
    placeholder = "Выберите",
    disabled = false,
  }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [dropdownPosition, setDropdownPosition] = useState<{
      top: number;
      left: number;
      width: number;
    } | null>(null);
    const buttonRef = useRef<HTMLDivElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const calculateDropdownPosition = () => {
      if (buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        setDropdownPosition({
          top: rect.bottom + window.scrollY,
          left: rect.left + window.scrollX,
          width: rect.width,
        });
      }
    };

    // Парсим выбранные значения из JSON строки
    const getSelectedValues = (): string[] => {
      if (!value) return [];
      try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        // Если это не JSON, но есть значение, возможно это одиночное значение
        return value ? [value] : [];
      }
    };

    const selectedValues = getSelectedValues();

    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        const target = event.target as Node;
        if (
          buttonRef.current &&
          !buttonRef.current.contains(target) &&
          dropdownRef.current &&
          !dropdownRef.current.contains(target)
        ) {
          setIsOpen(false);
          setDropdownPosition(null);
        }
      };

      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }, []);

    // Обновляем selectedValues при изменении value, но не закрываем дропдаун
    useEffect(() => {
      // Принудительно пересчитываем selectedValues
      // Это нужно, чтобы дропдаун оставался открытым после обновления состояния
    }, [value]);

    const handleOptionClick = useCallback((optionValue: string) => {
      const currentSelected = getSelectedValues();
      let newSelected: string[];

      if (currentSelected.includes(optionValue)) {
        // Убираем значение если оно уже выбрано
        newSelected = currentSelected.filter((v) => v !== optionValue);
      } else {
        // Добавляем значение если оно не выбрано
        newSelected = [...currentSelected, optionValue];
      }

      // Преобразуем в JSON строку и передаем в onChange
      onChange(JSON.stringify(newSelected));
    }, [onChange]);

    const getDisplayText = (): string => {
      if (selectedValues.length === 0) return placeholder;
      if (selectedValues.length === 1) {
        const option = options.find((opt) => opt.value === selectedValues[0]);
        return option?.label || selectedValues[0];
      }
      return `Выбрано ${selectedValues.length}`;
    };

    const clearAll = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
      onChange(JSON.stringify([]));
    }, [onChange]);

    const handleButtonClick = () => {
      if (!disabled) {
        if (isOpen) {
          setIsOpen(false);
          setDropdownPosition(null);
        } else {
          calculateDropdownPosition();
          setIsOpen(true);
        }
      }
    };

    return (
      <div className="relative">
        <div
          ref={buttonRef}
          className={`h-[38px] rounded-tr-[6px] rounded-br-[6px] px-[12px] flex items-center min-w-[150px] justify-between cursor-pointer ${
            disabled
              ? "bg-[#F6F6F6] border border-[#D1D5DB] cursor-not-allowed"
              : isOpen
              ? "bg-white border border-[#0177FB] rounded-tr-[6px] rounded-br-[6px] text-[#0177FB]"
              : "bg-[#EFF6FF] border border-[#D9E7FF] text-[#415170]"
          }`}
          onClick={handleButtonClick}
        >
          <span className="text-[12px] font-['Montserrat'] flex-1 truncate">
            {getDisplayText()}
          </span>
          <div className="flex items-center gap-[4px]">
            {selectedValues.length > 0 && !disabled && (
              <button
                onClick={clearAll}
                className="w-[16px] h-[16px] flex items-center justify-center text-[#67758F] hover:text-[#415170] transition-colors"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path
                    d="M9 3L3 9M3 3L9 9"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            )}
            <svg
              width="16"
              height="16"
              viewBox="0 0 12 12"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className={`transform transition-transform ${
                isOpen ? "rotate-180" : "rotate-0"
              }`}
              style={{
                filter:
                  "invert(29%) sepia(91%) saturate(1954%) hue-rotate(202deg) brightness(95%) contrast(98%)",
              }}
            >
              <path
                d="M3 4.5L6 7.5L9 4.5"
                stroke={!disabled ? "#0177FB" : "#C3C3C3"}
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        {isOpen && !disabled && dropdownPosition && createPortal(
          <div 
            ref={dropdownRef}
            className="fixed bg-white border border-[#EBEDF1] rounded-[8px] shadow-lg z-[10000] max-h-[300px] overflow-y-auto custom-scrollbar"
            style={{
              top: dropdownPosition.top,
              left: dropdownPosition.left,
              width: dropdownPosition.width,
            }}
          >
            <style>
              {`
              .custom-scrollbar::-webkit-scrollbar {
                width: 4px;
                border-radius: 9999px;
              }
              .custom-scrollbar::-webkit-scrollbar-track {
                background: #EFF6FF;
                border-radius: 9999px;
              }
              .custom-scrollbar::-webkit-scrollbar-thumb {
                background-color: #0177FB;
                border-radius: 9999px;
              }
              `}
            </style>
            {options.map((option) => {
              const isSelected = selectedValues.includes(option.value);
              return (
                <div
                  key={option.value}
                  className={`px-[12px] py-[10px] cursor-pointer transition-colors flex items-center gap-[8px] ${
                    isSelected ? "bg-[#0177FB] text-white" : "text-[#415170] hover:bg-[#F8FBFF]"
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOptionClick(option.value);
                  }}
                >
                  <div
                    className={`w-[14px] h-[14px] border rounded-[3px] flex items-center justify-center ${
                      isSelected
                        ? "border-white bg-white"
                        : "border-[#D1D5DB] bg-white"
                    }`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {isSelected && (
                      <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                        <path
                          d="M1 4L3.5 6.5L9 1"
                          stroke="#0177FB"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </div>
                  <span className="text-[12px] font-medium">
                    {option.label}
                  </span>
                </div>
              );
            })}
          </div>,
          document.body
        )}
      </div>
    );
  };

  // Функция для создания параметра графика
  const createChartParameter = async (
    chartId: number,
    parameter: Parameter
  ): Promise<void> => {
    if (!parameter.selectedQuestionId) {
      throw new Error("Не выбран вопрос для параметра");
    }

    if (!parameter.selectedColor) {
      throw new Error("Не выбран цвет для параметра");
    }

    const question = getSelectedQuestion(parameter.selectedQuestionId);
    const isAnswerVariant = checkIsAnswerVariant(question);

    if (isAnswerVariant) {
      if (!parameter.multipleChoiceOperation) {
        throw new Error("Не выбрана операция для множественного выбора");
      }
      if (!parameter.selectedOptions || parameter.selectedOptions.length === 0) {
        throw new Error("Не выбраны опции для множественного выбора");
      }
    } else {
      if (!parameter.aggregationType) {
        throw new Error("Не выбран тип агрегации для параметра");
      }
    }

    const dataType = isAnswerVariant 
      ? "multiple_choice" 
      : (parameter.displayFormat === "percentage" ? "percent" : "integer");

    const metricOperation = isAnswerVariant 
      ? parameter.multipleChoiceOperation
      : parameter.aggregationType;

    const requestBody: any = {
      mode_question_id: parameter.selectedQuestionId,
      color: parameter.selectedColor,
      data_type: dataType,
      metric_operation: metricOperation,
      is_hidden: false,
    };

    if (isAnswerVariant && parameter.selectedOptions) {
      requestBody.metric_condition = JSON.stringify(parameter.selectedOptions);
    }

    await postToApi(`/charts/${chartId}/parameters`, requestBody);
  };

  // Функция для обновления параметра графика
  const updateChartParameter = async (
    chartId: number,
    parameterId: number,
    parameter: Parameter
  ): Promise<void> => {
    if (!parameter.selectedQuestionId) {
      throw new Error("Не выбран вопрос для параметра");
    }

    if (!parameter.selectedColor) {
      throw new Error("Не выбран цвет для параметра");
    }

    const question = getSelectedQuestion(parameter.selectedQuestionId);
    const isAnswerVariant = checkIsAnswerVariant(question);

    if (isAnswerVariant) {
      if (!parameter.multipleChoiceOperation) {
        throw new Error("Не выбрана операция для множественного выбора");
      }
      if (!parameter.selectedOptions || parameter.selectedOptions.length === 0) {
        throw new Error("Не выбраны опции для множественного выбора");
      }
    } else {
      if (!parameter.aggregationType) {
        throw new Error("Не выбран тип агрегации для параметра");
      }
    }

    const dataType = isAnswerVariant 
      ? "multiple_choice" 
      : (parameter.displayFormat === "percentage" ? "percent" : "integer");

    const metricOperation = isAnswerVariant 
      ? parameter.multipleChoiceOperation
      : parameter.aggregationType;

    const requestBody: any = {
      mode_question_id: parameter.selectedQuestionId, // Добавляем mode_question_id для обновления вопроса
      color: parameter.selectedColor,
      data_type: dataType,
      metric_operation: metricOperation,
    };

    // Добавляем metric_condition только если это нужно
    if (isAnswerVariant && parameter.selectedOptions) {
      requestBody.metric_condition = JSON.stringify(parameter.selectedOptions);
    } else {
      requestBody.metric_condition = null;
    }

    await patchToApi(`/charts/${chartId}/parameters/${parameterId}`, requestBody);
  };

  // Функция для удаления параметра графика
  const deleteChartParameter = async (
    chartId: number,
    parameterId: number
  ): Promise<void> => {
    await deleteFromApi(`/charts/${chartId}/parameters/${parameterId}`);
  };

  // Функция для создания фильтра графика
  const createChartFilter = async (
    chartId: number,
    filter: ChartFilter
  ): Promise<void> => {
    if (!filter.selectedQuestionId) {
      throw new Error("Не выбран вопрос для фильтра");
    }

    // Обрабатываем значение в зависимости от типа фильтра
    let filterValue = filter.value;

    // Для диапазона дат формируем специальный формат
    if (
      filter.filterType === "date" &&
      filter.operator === "range" &&
      filter.valueTo
    ) {
      filterValue = `${filter.value}-${filter.valueTo}`;
    }
    // Для multiple_choice фильтров проверяем, является ли значение JSON массивом
    else if (filter.selectedQuestionId) {
      const question = modeQuestions?.find(
        (q) => q.id === filter.selectedQuestionId
      );

      // Определяем multiple_choice по answer_type или по значению
      let isMultipleChoice =
        (question?.answer_type === "answer_variant" ||
          question?.answer_type === "multiple_choice") &&
        !!question?.answer_options;

      if (isMultipleChoice) {
        // Проверяем, является ли текущее значение JSON массивом
        try {
          const parsed = JSON.parse(filter.value);
          if (Array.isArray(parsed)) {
            // Оставляем как JSON строку для multiple_choice
            filterValue = filter.value;
          }
        } catch {
          // Если не JSON массив, оставляем как есть
        }
      }
    }

    const requestBody: BackendChartFilter = {
      mode_question_id: filter.selectedQuestionId,
      operation: filter.operator,
      value: filterValue,
    };

    await postToApi(`/charts/${chartId}/filters`, requestBody);
  };

  // Функция для обновления фильтра графика

  // Функция для удаления фильтра графика
  const deleteChartFilter = async (
    chartId: number,
    filterId: number
  ): Promise<void> => {
    await deleteFromApi(`/charts/${chartId}/filters/${filterId}`);
  };

  // Функция для загрузки фильтров графика
  const fetchChartFilters = async (chartId: number, questions: ModeQuestion[]): Promise<void> => {
    let loadedFilters: LoadedChartFilter[];
    try {
      loadedFilters = await getFromApi<LoadedChartFilter[]>(`/charts/${chartId}/filters`);
      if (!Array.isArray(loadedFilters)) {
        loadedFilters = [];
      }
    } catch {
      setChartFilters([]);
      setLoadedChartFilters([]);
      return;
    }
    setLoadedChartFilters(loadedFilters);

    // Преобразуем загруженные фильтры в локальный формат
    const transformedFilters: ChartFilter[] = loadedFilters.map(
      (loadedFilter, index) => {
        // Находим соответствующий вопрос для определения типа фильтра
        const question = questions?.find(
          (q) => q.id === loadedFilter.mode_question_id
        );

        let filterType: ChartFilter["filterType"] = "text";
        let valueTo: string | undefined;

        if (question) {
          // Определяем тип фильтра на основе answer_type или answer_format
          const answerType = question.answer_type || question.answer_format || "string";

          // Сначала проверяем date отдельно
          if (answerType === "date") {
            filterType = "date";
            // Проверяем, является ли это диапазоном дат
            if (
              loadedFilter.value.includes("-") &&
              loadedFilter.operation === "range"
            ) {
              const [, value2] = loadedFilter.value.split("-");
              valueTo = value2;
            }
          } else {
            switch (answerType) {
              case "percent":
              case "number":
              case "integer":
              case "число":
                filterType = "number";
                break;
              case "answer_variant":
              case "rating":
              case "numbered_list":
              case "unordered_list":
              case "multiple_choice":
                filterType = "list";
                break;
              case "text":
              case "string":
              default:
                filterType = "text";
                break;
            }

            // Проверяем, является ли это диапазоном дат (для обратной совместимости)
            if (
              loadedFilter.value.includes("-") &&
              loadedFilter.operation === "range"
            ) {
              filterType = "date";
              const [, value2] = loadedFilter.value.split("-");
              valueTo = value2;
            }
          }
        }

        // Обрабатываем значение в зависимости от типа фильтра
        let processedValue = loadedFilter.value;

        // Для фильтров типа "date" с диапазоном
        if (filterType === "date" && loadedFilter.value.includes("-")) {
          processedValue = loadedFilter.value.split("-")[0];
        }
        // Определяем тип фильтра по самому значению - если это JSON массив, то multiple choice
        else {
          // Проверяем, является ли значение JSON массивом
          let isJsonArray = false;
          try {
            const parsed = JSON.parse(loadedFilter.value);
            isJsonArray = Array.isArray(parsed);
          } catch {
            isJsonArray = false;
          }

          // Определяем multiple_choice по точным критериям
          const isMultipleChoiceType =
            ((question?.answer_type === "answer_variant" ||
              question?.answer_type === "multiple_choice") ||
             (question?.answer_format === "answer_variant")) &&
            !!question?.answer_options;

          if (isJsonArray || isMultipleChoiceType) {
            // Если это JSON массив или тип указывает на multiple_choice
            processedValue = loadedFilter.value; // Оставляем как есть - это уже JSON строка
            // Обновляем тип фильтра, так как это multiple choice
            filterType = "list";
          }
        }

        return {
          id: index + 1, // Локальный ID для UI
          name: question?.short_name || `Фильтр ${index + 1}`,
          isExpanded: true,
          filterType,
          operator: loadedFilter.operation,
          value: processedValue,
          valueTo,
          selectedQuestionId: loadedFilter.mode_question_id,
        };
      }
    );

    // Обновляем локальное состояние фильтров
    setChartFilters(transformedFilters);
  };

  // Функция для загрузки mode_questions для конкретного отчета
  const fetchModeQuestionsForReport = useCallback(async (reportId: number): Promise<ModeQuestion[]> => {
    setIsLoadingModeQuestions(true);
    setModeQuestionsError(null);

    try {
      const responseData = await getFromApi<{ items?: ModeQuestion[] }>(
        `/mode_questions?report_ids=${reportId}&limit=100&offset=0`
      );
      const questionsData: ModeQuestion[] = responseData.items || [];

      setModeQuestions(questionsData);
      setModeQuestionsError(null);
      return questionsData;
    } catch (err) {
      logger.error("Ошибка при загрузке mode_questions:", err);

      let errorMessage = "Произошла ошибка при получении mode_questions";
      if (err instanceof Error) {
        if (err.message.includes("Ошибка авторизации")) {
          errorMessage = err.message;
        } else if (err.message.includes("ошибка на сервере")) {
          errorMessage = err.message;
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

      setModeQuestionsError(errorMessage);
      setModeQuestions([]);
      return [];
    } finally {
      setIsLoadingModeQuestions(false);
    }
  }, []);

  // Функция для загрузки данных графика при редактировании
  const fetchChartData = useCallback(async (chartId: number) => {
    let loadedQuestions: ModeQuestion[] = [];
    try {
      const today = new Date().toISOString().split('T')[0];
      const responseData = await getFromApi<any>(
        `/charts/${chartId}/data?from_date=${today}&to_date=${today}`
      );

      // Устанавливаем название и отчет из chart
      if (responseData.chart) {
        setChartName(responseData.chart.name || "");
        setSelectedReportId(responseData.chart.report_id);

        // Загружаем mode_questions для этого отчета перед загрузкой фильтров
        loadedQuestions = await fetchModeQuestionsForReport(responseData.chart.report_id);
      }

      // Преобразуем параметры API в формат модалки
      if (responseData.parameters && responseData.parameters.length > 0) {
        const loadedParameters: Parameter[] = responseData.parameters.map((param: any, index: number) => {
          const baseParam: Parameter = {
            id: index + 1, // Локальный ID для UI
            apiId: param.id, // Сохраняем ID из API для редактирования
            name: "",
            isExpanded: true,
            selectedQuestionId: param.mode_question_id,
            selectedColor: param.color,
            displayFormat: param.data_type === "percent" ? "percentage" : "number",
          };

          // Для multiple_choice устанавливаем selectedOptions и multipleChoiceOperation
          if (param.data_type === "multiple_choice") {
            baseParam.selectedOptions = param.metric_condition ? JSON.parse(param.metric_condition) : [];
            baseParam.multipleChoiceOperation = param.metric_operation;
          } else {
            baseParam.aggregationType = param.metric_operation;
          }

          return baseParam;
        });

        setParameters(loadedParameters);
        
        // Сохраняем оригинальные ID параметров для отслеживания удалений
        const originalIds = responseData.parameters.map((param: any) => param.id);
        setOriginalParameterIds(originalIds);
      }

      // Загружаем фильтры для редактируемого графика после загрузки mode_questions
      try {
        await fetchChartFilters(chartId, loadedQuestions);
      } catch (filterError) {
        logger.error("Ошибка при загрузке фильтров графика:", filterError);
        // Не прерываем процесс редактирования, если фильтры не загрузились
        setChartFilters([]);
      }
    } catch (error) {
      logger.error("Ошибка при загрузке данных графика:", error);
      setCreateChartError(
        error instanceof Error ? error.message : "Ошибка загрузки данных графика"
      );
    }
  }, [fetchModeQuestionsForReport]);

  // Закрываем все дропдауны при закрытии модального окна
  useEffect(() => {
    if (!isOpen) {
      // Закрываем все дропдауны при закрытии модального окна
      dropdownState.closeAllDropdowns();
      // Также закрываем color picker если он открыт
      setIsColorPickerOpen(false);
      setCurrentColorParameter(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Загружаем данные графика при открытии в режиме редактирования
  useEffect(() => {
    if (isOpen && isEditMode && editingChartId) {
      // Сбрасываем ошибку при открытии редактирования
      setCreateChartError(null);
      fetchChartData(editingChartId).catch(error => {
        logger.error("[CreateChartModal useEffect] Ошибка при загрузке данных графика:", error);
      });
    } else if (isOpen && !isEditMode) {
      // Сбрасываем данные при открытии в режиме создания
      setChartName("");
      setParameters([
        {
          id: 1,
          name: "",
          isExpanded: true,
          displayFormat: "number",
          aggregationType: "average",
          selectedColor: chartColors[0], // Автоматически назначаем первый цвет
        },
      ]);
      setChartFilters([]);
      setCreateChartError(null);
      setOriginalParameterIds([]);
    }
  }, [isOpen, isEditMode, editingChartId, fetchChartData]);

  // Обновляем selectedReportId при изменении reportId из пропсов
  useEffect(() => {
    if (reportId && !isEditMode) {
      setSelectedReportId(reportId);
    }
  }, [reportId, isEditMode]);

  // Загружаем mode_questions при изменении selectedReportId
  useEffect(() => {
    if (selectedReportId) {
      fetchModeQuestionsForReport(selectedReportId);
    } else {
      // Если отчет не выбран, очищаем mode_questions
      setModeQuestions([]);
      setModeQuestionsError(null);
      setIsLoadingModeQuestions(false);
    }
  }, [selectedReportId, fetchModeQuestionsForReport]);

  // calculateReportDropdownPosition больше не нужна - хук сам вычисляет позицию

  // Обработчик выбора отчета
  const handleReportSelect = (reportId: number) => {
    setSelectedReportId(reportId);
    dropdownState.closeDropdown("report");
    
    // Очищаем параметры при смене отчета
    setParameters([
      {
        id: 1,
        name: "",
        isExpanded: true,
        displayFormat: "number",
        aggregationType: "average",
        selectedColor: chartColors[0], // Автоматически назначаем первый цвет
      },
    ]);
    
    // Очищаем фильтры при смене отчета
    setChartFilters([]);
  };

  // Функция для создания/обновления графика
  const handleCreateChart = async () => {
    if (!chartName.trim()) {
      setCreateChartError("Введите название графика");
      return;
    }

    if (!selectedReportId) {
      setCreateChartError("Выберите отчет для графика");
      return;
    }

    setIsCreatingChart(true);
    setCreateChartError(null);

    try {
      let chartId: number;

      if (isEditMode && editingChartId) {
        await patchToApi(`/charts/${editingChartId}`, { name: chartName.trim() });
        chartId = editingChartId;
      } else {
        const data = await postToApi<{ id: number }>("/charts", {
          name: chartName.trim(),
          report_id: selectedReportId,
          order: getNextOrder(),
        });
        chartId = data.id;
      }

      // Создаем/обновляем параметры для графика
      if (chartId) {
        try {
          // Проверяем, что ВСЕ параметры валидны
          if (!validateAllParameters(parameters, modeQuestions)) {
            throw new Error("Не все параметры заполнены. Заполните все поля для каждого параметра.");
          }

          if (parameters.length === 0) {
            throw new Error("Не выбрано ни одного параметра для графика");
          }

          if (isEditMode) {
            // Режим редактирования - обновляем/создаем/удаляем параметры

            // Получаем список текущих API ID параметров
            const currentParameterApiIds = parameters
              .filter(p => p.apiId)
              .map(p => p.apiId!);

            // Находим параметры, которые нужно удалить (были в оригинале, но удалены пользователем)
            const parametersToDelete = originalParameterIds.filter(
              apiId => !currentParameterApiIds.includes(apiId)
            );

            // Удаляем параметры
            for (const parameterId of parametersToDelete) {
              await deleteChartParameter(chartId, parameterId);
            }

            // Обновляем/создаем параметры
            for (const parameter of parameters) {
              if (parameter.apiId) {
                // Обновляем существующий параметр
                await updateChartParameter(chartId, parameter.apiId, parameter);
              } else {
                // Создаем новый параметр
                await createChartParameter(chartId, parameter);
              }
            }
          } else {
            // Режим создания - создаем параметры последовательно
            for (const parameter of parameters) {
              await createChartParameter(chartId, parameter);
            }
          }

          // Создаем/обновляем фильтры для графика
          try {
            if (chartId) {
              // Фильтруем только валидные фильтры
              const validFilters = chartFilters.filter((filter) =>
                filter.selectedQuestionId && filter.value
              );

              if (validFilters.length > 0) {
                if (isEditMode) {
                  // Режим редактирования - обновляем/создаем/удаляем фильтры
                  // Сначала удаляем все существующие фильтры
                  for (const loadedFilter of loadedChartFilters) {
                    await deleteChartFilter(chartId, loadedFilter.id);
                  }

                  // Затем создаем новые фильтры
                  for (const filter of validFilters) {
                    await createChartFilter(chartId, filter);
                  }
                } else {
                  // Режим создания - создаем фильтры последовательно
                  for (const filter of validFilters) {
                    await createChartFilter(chartId, filter);
                  }
                }
              }
            }
          } catch (filterError) {
            logger.error("Ошибка при работе с фильтрами:", filterError);
            setCreateChartError(
              `${isEditMode ? "График обновлен" : "График создан"}, но произошла ошибка при ${isEditMode ? "обновлении" : "создании"} фильтров: ${
                filterError instanceof Error
                  ? filterError.message
                  : "Неизвестная ошибка"
              }`
            );
            return; // Не закрываем модальное окно при ошибке
          }
        } catch (parameterError) {
          logger.error("Ошибка при работе с параметрами:", parameterError);
          setCreateChartError(
            `${isEditMode ? "График обновлен" : "График создан"}, но произошла ошибка при ${isEditMode ? "обновлении" : "создании"} параметров: ${
              parameterError instanceof Error
                ? parameterError.message
                : "Неизвестная ошибка"
            }`
          );
          return; // Не закрываем модальное окно при ошибке
        }
      }

      // Уведомляем родительский компонент о создании/обновлении графика
      onChartCreated?.(chartId, chartName.trim());

      // Закрываем модальное окно после успешного создания/обновления графика и параметров
      onClose();
    } catch (error) {
      logger.error(`Ошибка при ${isEditMode ? "обновлении" : "создании"} графика:`, error);
      setCreateChartError(
        error instanceof Error ? error.message : "Неизвестная ошибка"
      );
    } finally {
      setIsCreatingChart(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* CSS анимации для плавного появления */}
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        {/* Затемнение фона */}
        <div
          className="absolute inset-0 bg-black bg-opacity-50"
          onClick={onClose}
        />

      {/* Модальное окно */}
      <div className="relative w-[700px] max-h-[90vh] bg-white rounded-[8px] shadow-xl overflow-hidden flex flex-col">
        {/* Фиксированная шапка */}
        <div className="flex items-center justify-between p-[10px] bg-[#F3F7FF] sticky top-0 z-10">
          <div className="flex items-center gap-[4px]">
            <svg
              width="22"
              height="22"
              viewBox="0 0 22 22"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M3.66663 11C3.66663 7.54299 3.66663 5.81451 4.74057 4.74057C5.81451 3.66663 7.54299 3.66663 11 3.66663C14.4569 3.66663 16.1854 3.66663 17.2594 4.74057C18.3333 5.81451 18.3333 7.54299 18.3333 11C18.3333 14.4569 18.3333 16.1854 17.2594 17.2594C16.1854 18.3333 14.4569 18.3333 11 18.3333C7.54299 18.3333 5.81451 18.3333 4.74057 17.2594C3.66663 16.1854 3.66663 14.4569 3.66663 11Z"
                stroke="black"
                strokeWidth="1.5"
              />
              <path
                d="M7.33337 12.4667L9.01483 10.7852C9.30121 10.4988 9.76553 10.4988 10.0519 10.7852L11.2148 11.9481C11.5012 12.2345 11.9655 12.2345 12.2519 11.9481L14.6667 9.53333M14.6667 9.53333V11.3667M14.6667 9.53333H12.8334"
                stroke="black"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p className="text-[14px] font-semibold text-[#415170]">
              {isEditMode ? "Редактировать график" : "Создать график"}
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-[2px] hover:bg-[#EFF6FF] transition-colors"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M15 5L5 15M5 5L15 15"
                stroke="#7685A1"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {/* Содержимое модального окна с прокруткой */}
        <div className="flex-1 overflow-y-auto">
          <div className="">
            <div className="p-[20px]">
              {/* Строка с названием графика и выбором отчета */}
              <div className="flex gap-[10px]">
                {/* Поле названия графика */}
                <div className="flex-1">
                  <p className="text-[14px] font-regular text-[#415170] leading-[100%] mb-[4px] ml-[6px]">
                    Название графика
                  </p>
                  <input
                    type="text"
                    id="chartName"
                    value={chartName}
                    onChange={(e) => setChartName(e.target.value)}
                    className="bg-[#F6F6F6] w-full px-[10px] py-[11px] border border-[#F6F6F6] rounded-[8px] focus:outline-none focus:border-[#0177FB] text-[12px] font-regular text-[#415170] leading-[100%] placeholder:text-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%]"
                    placeholder="Введите название графика"
                  />
                </div>

                {/* Дропдаун выбора отчета */}
                <div className="w-[250px]">
                  <p className="text-[14px] font-regular text-[#415170] leading-[100%] mb-[4px] ml-[6px]">
                    Выберите отчет
                  </p>
                  <div className="relative">
                    <button
                      type="button"
                      ref={(el) => dropdownState.setButtonRef("report", el)}
                      disabled={isEditMode}
                      onClick={() => {
                        if (!isEditMode) {
                          toggleReportDropdown();
                        }
                      }}
                      className={`report-dropdown-button w-full px-[10px] py-[10px] rounded-[8px] text-[12px] font-regular flex items-center justify-between ${
                        isEditMode
                          ? "bg-[#F6F6F6] text-[#C3C3C3] cursor-not-allowed"
                          : "bg-[#EFF6FF] text-[#415170] cursor-pointer focus:outline-none focus:border-[#0177FB]"
                      }`}
                    >
                      <span className="truncate">
                        {selectedReportId
                          ? userReports.find((r) => r.id === selectedReportId)?.name || "Выберите отчет"
                          : "Выберите отчет"}
                      </span>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 12 12"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className={`transition-transform ${
                          isReportDropdownOpen() ? "rotate-180" : ""
                        }`}
                      >
                        <path
                          d="M3 4.5L6 7.5L9 4.5"
                          stroke={isEditMode ? "#C3C3C3" : "#0177FB"}
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>

                    {/* Выпадающий список отчетов */}
                    {isReportDropdownOpen() &&
                      getReportDropdownPosition() &&
                      createPortal(
                        <div
                          className="report-dropdown-content fixed bg-white border border-[#EBEDF1] rounded-[8px] shadow-lg z-50 max-h-[200px] overflow-y-auto"
                          style={{
                            top: getReportDropdownPosition()!.top,
                            left: getReportDropdownPosition()!.left,
                            width: getReportDropdownPosition()!.width,
                          }}
                        >
                          {userReports.length === 0 ? (
                            <div className="px-[12px] py-[10px] text-[12px] text-[#7685A1] italic">
                              Нет доступных отчетов
                            </div>
                          ) : (
                            userReports.map((report) => {
                              const isSelected = selectedReportId === report.id;
                              return (
                                <div
                                  key={report.id}
                                  onClick={() => handleReportSelect(report.id)}
                                  className={`px-[12px] py-[10px] cursor-pointer transition-colors ${
                                    isSelected
                                      ? "bg-[#0177FB] text-white"
                                      : "text-[#415170] hover:bg-[#F8FBFF]"
                                  } ${
                                    isSelected
                                      ? "rounded-[6px] mx-[4px] my-[2px]"
                                      : ""
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="text-[12px] font-medium truncate">
                                      {report.name}
                                    </span>
                                    {isSelected && (
                                      <svg
                                        width="16"
                                        height="16"
                                        viewBox="0 0 16 16"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                      >
                                        <path
                                          d="M13 4L6 11L3 8"
                                          stroke="white"
                                          strokeWidth="2"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                        />
                                      </svg>
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>,
                        document.body
                      )}
                  </div>
                </div>
                
              </div>
              
              {/* Тестовое отображение order */}
              {/* <div className="mt-[12px] p-[8px] bg-[#EFF6FF] rounded-[6px] border border-[#D9E7FF]">
                <div className="flex items-center gap-[8px]">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M8 1L10.5 5.5L15.5 6L12 9L13 14L8 11.5L3 14L4 9L0.5 6L5.5 5.5L8 1Z"
                      fill="#0177FB"
                    />
                  </svg>
                  <span className="text-[12px] font-medium text-[#0177FB]">
                    График будет создан с порядком: <span className="font-bold">{getNextOrder()}</span>
                  </span>
                </div>
                <p className="text-[10px] text-[#67758F] mt-[4px] ml-[24px]">
                  {existingCharts.length === 0 
                    ? "Это будет первый график в отчете" 
                    : `Максимальный текущий порядок: ${Math.max(...existingCharts.map(chart => chart.order))}`
                  }
                </p>
              </div> */}
            </div>

            {/* Секция параметров - показываем только после выбора отчета */}
            {selectedReportId && (
              <div 
                className="mb-[20px]"
                style={{
                  animation: 'fadeInUp 0.4s ease-out',
                }}
              >
              {/* Список параметров */}
              <div>
                {parameters.map((parameter, index) => {
                  return (
                    <div key={parameter.id} className="">
                      {/* Шапка параметра */}
                      <ParameterHeader
                        parameterId={parameter.id}
                        index={index}
                        isExpanded={parameter.isExpanded}
                        onToggle={() => {
                          // Переключаем состояние параметра (дропдауны закрываются внутри toggleParameter)
                          toggleParameter(parameter.id);
                        }}
                        selectedQuestionText={
                                parameter.selectedQuestionId
                            ? getSelectedQuestionText(parameter.selectedQuestionId)
                            : null
                        }
                        selectedColor={parameter.selectedColor}
                        isLast={index === parameters.length - 1}
                      />

                      {/* Содержимое параметра (скрыто/раскрыто) */}
                      {parameter.isExpanded && (
                        <div className="p-[20px] bg-white border-b border-[#eff6ff]">
                          {/*
                           */}
                          <div className="">
                              {(() => {
  const question = getSelectedQuestion(parameter.selectedQuestionId);
  const isAnswerVariant =
    question?.answer_type === "answer_variant" ||
    question?.answer_format === "answer_variant";

  if (isAnswerVariant) {
    // Для answer_variant: структура согласно Figma
    return (
      <div className="flex items-end gap-[6px]">
        <div className="flex flex-[1_0_0] gap-[6px] items-center">
          {/* Контейнер для лейбла + 3 дропдауна */}
          <div className="flex flex-[1_0_0] flex-col gap-[4px] items-start">
            {/* Лейбл */}
            <div className="flex items-center justify-center px-[6px]">
              <p className="text-[14px] font-normal text-[#415170] leading-normal">
                Выбор параметра (столбец)
              </p>
            </div>

            {/* 3 дропдауна */}
            <div className="flex items-end pr-px w-full">
              {/* Дропдаун 1: Выбор параметра */}
              <div className="flex-[2_0_0] mr-[-1px]">
                {isLoadingModeQuestions ? (
                  <div className="bg-[#F6F6F6] w-full h-[38px] px-[10px] flex items-center rounded-l-[8px] text-[12px] text-[#7685A1]">
                    Загрузка параметров...
                  </div>
                ) : modeQuestionsError ? (
                  <div className="bg-[#FFF0F0] w-full h-[38px] px-[10px] flex items-center rounded-l-[8px] text-[12px] text-[#FF4B55] border border-[#FF4B55]">
                    Ошибка загрузки: {modeQuestionsError}
                  </div>
                ) : (
                  <div className="relative">
                    <button
                      type="button"
                      ref={(el) =>
                        dropdownState.setButtonRef(getDropdownKey("param", parameter.id), el)
                      }
                      disabled={!selectedReportId || modeQuestions.length === 0}
                      onClick={() => {
                        if (selectedReportId && modeQuestions.length > 0) {
                          toggleParamDropdown(parameter.id);
                        }
                      }}
                      className={`dropdown-button w-full h-[38px] px-[10px] border border-[#D9E7FF] text-[12px] font-medium flex items-center justify-between rounded-l-[8px] ${
                        !selectedReportId || modeQuestions.length === 0
                          ? "bg-[#F6F6F6] text-[#C3C3C3] cursor-not-allowed"
                          : "bg-[#EFF6FF] text-[#415170] cursor-pointer focus:outline-none focus:border-[#0177FB]"
                      }`}
                    >
                      <span className="truncate">
                        {!selectedReportId
                          ? "Сначала выберите отчет"
                          : modeQuestions.length === 0
                          ? "Нет доступных параметров"
                          : getSelectedQuestionText(
                              parameter.selectedQuestionId
                            ) || "Выберите параметр"}
                      </span>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 12 12"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className={`transition-transform ${
                          isParamDropdownOpen(parameter.id)
                            ? "rotate-180"
                            : ""
                        }`}
                      >
                        <path
                          d="M3 4.5L6 7.5L9 4.5"
                          stroke={!selectedReportId || modeQuestions.length === 0 ? "#C3C3C3" : "#0177FB"}
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>

                    {/* Выпадающий список параметров */}
                    {isParamDropdownOpen(parameter.id) &&
                      getParamDropdownPosition(parameter.id) &&
                      createPortal(
                        <div
                          className="dropdown-content fixed bg-white border border-[#EBEDF1] rounded-[8px] shadow-lg z-50 max-h-[200px] overflow-y-auto"
                          style={{
                            top: getParamDropdownPosition(parameter.id)!.top,
                            left: getParamDropdownPosition(parameter.id)!.left,
                            width: getParamDropdownPosition(parameter.id)!.width,
                          }}
                        >
                          {getAvailableQuestions(parameter.id).map((question) => {
                            const isSelected =
                              parameter.selectedQuestionId ===
                              question.id;
                            return (
                              <div
                                key={question.id}
                                onClick={() =>
                                  handleQuestionSelect(
                                    parameter.id,
                                    question.id
                                  )
                                }
                                className={`px-[12px] py-[10px] cursor-pointer transition-colors ${
                                  isSelected
                                    ? "bg-[#0177FB] text-white"
                                    : "text-[#415170] hover:bg-[#F8FBFF]"
                                } ${
                                  isSelected
                                    ? "rounded-[6px] mx-[4px] my-[2px]"
                                    : ""
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-[12px] font-medium truncate">
                                    {question.short_name ||
                                      question.question_text}
                                  </span>
                                  {isSelected && (
                                    <svg
                                      width="16"
                                      height="16"
                                      viewBox="0 0 16 16"
                                      fill="none"
                                      xmlns="http://www.w3.org/2000/svg"
                                    >
                                      <path
                                        d="M13 4L6 11L3 8"
                                        stroke="white"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      />
                                    </svg>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>,
                        document.body
                      )}
                  </div>
                )}
              </div>

              {/* Дропдаун 2: Статичный текст "Содержит" */}
              <div className="flex-[1_0_0] mr-[-1px]">
                <div className="w-full h-[38px] px-[10px] bg-[#eff6ff] border border-[#d9e7ff] text-[12px] font-medium text-[#415170] flex items-center">
                  <span>Содержит</span>
                </div>
              </div>

              {/* Дропдаун 3: Выбор вариантов ответов */}
              <div className="w-[170px] mr-[-1px]">
                <div className="relative">
                  <button
                    type="button"
                    ref={(el) =>
                      dropdownState.setButtonRef(getDropdownKey("format", `${parameter.id}-options`), el)
                    }
                    onClick={() => {
                      toggleFormatDropdown(`${parameter.id}-options`);
                    }}
                    className="format-dropdown-button w-full h-[38px] px-[10px] bg-[#EFF6FF] border border-[#D9E7FF] text-[12px] font-medium text-[#415170] cursor-pointer flex items-center justify-between rounded-r-[8px]"
                  >
                    <span className="truncate">
                      {(() => {
                        if (!parameter.selectedOptions || parameter.selectedOptions.length === 0) {
                          return "Выберите варианты";
                        }
                        return parameter.selectedOptions.join(", ");
                      })()}
                    </span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 12 12"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className={`transition-transform ${
                        isFormatDropdownOpen(`${parameter.id}-options`)
                          ? "rotate-180"
                          : ""
                      }`}
                    >
                      <path
                        d="M3 4.5L6 7.5L9 4.5"
                        stroke="#0177FB"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>

                  {/* Выпадающий список с мультивыбором */}
                  {isFormatDropdownOpen(`${parameter.id}-options`) &&
                    getFormatDropdownPosition(`${parameter.id}-options`) &&
                    question?.answer_options &&
                    createPortal(
                      <div
                        className="format-dropdown-content fixed bg-white border border-[#EBEDF1] rounded-[8px] shadow-lg z-50 max-h-[200px] overflow-y-auto"
                        style={{
                          top: getFormatDropdownPosition(`${parameter.id}-options`)!.top,
                          left: getFormatDropdownPosition(`${parameter.id}-options`)!.left,
                          width: getFormatDropdownPosition(`${parameter.id}-options`)!.width,
                        }}
                      >
                        {(() => {
                          if (!question.answer_options) {
                            return (
                              <div className="px-[12px] py-[10px] text-[12px] text-[#7685A1] italic">
                                Нет доступных вариантов ответов
                              </div>
                            );
                          }

                          try {
                            const options = JSON.parse(question.answer_options);
                            return options.map((option: string, index: number) => {
                              const isSelected = parameter.selectedOptions?.includes(option) || false;
                              return (
                                <div
                                  key={index}
                                  onClick={() => handleOptionToggle(parameter.id, option)}
                                  className="px-[12px] py-[10px] cursor-pointer transition-colors text-[#415170] hover:bg-[#F8FBFF] flex items-center gap-[8px]"
                                >
                                  <div className="relative">
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onChange={() => handleOptionToggle(parameter.id, option)}
                                      className="sr-only"
                                    />
                                    <div
                                      className={`w-[16px] h-[16px] rounded-[4px] border-[1px] transition-all duration-200 ${
                                        isSelected
                                          ? "border-[#0177FB] bg-[#0177FB]"
                                          : "border-[#D1D5DB] bg-[#FFFFFF]"
                                      }`}
                                    >
                                      {isSelected && (
                                        <svg
                                          width="12"
                                          height="12"
                                          viewBox="0 0 12 12"
                                          fill="none"
                                          xmlns="http://www.w3.org/2000/svg"
                                          className="absolute top-[2px] left-[2px]"
                                        >
                                          <path
                                            d="M10 3L4.5 8.5L2 6"
                                            stroke="white"
                                            strokeWidth="1.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                          />
                                        </svg>
                                      )}
                                    </div>
                                  </div>
                                  <span className="text-[12px] font-medium">
                                    {option}
                                  </span>
                                </div>
                              );
                            });
                          } catch {
                            const isSelected = parameter.selectedOptions?.includes(question.answer_options || "") || false;
                            return (
                              <div
                                onClick={() => handleOptionToggle(parameter.id, question.answer_options || "")}
                                className="px-[12px] py-[10px] cursor-pointer transition-colors text-[#415170] hover:bg-[#F8FBFF] flex items-center gap-[8px]"
                              >
                                <div className="relative">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => handleOptionToggle(parameter.id, question.answer_options || "")}
                                    className="sr-only"
                                  />
                                  <div
                                    className={`w-[16px] h-[16px] rounded-[4px] border-[1px] transition-all duration-200 ${
                                      isSelected
                                        ? "border-[#0177FB] bg-[#0177FB]"
                                        : "border-[#D1D5DB] bg-[#FFFFFF]"
                                    }`}
                                  >
                                    {isSelected && (
                                      <svg
                                        width="12"
                                        height="12"
                                        viewBox="0 0 12 12"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                        className="absolute top-[2px] left-[2px]"
                                      >
                                        <path
                                          d="M10 3L4.5 8.5L2 6"
                                          stroke="white"
                                          strokeWidth="1.5"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                        />
                                      </svg>
                                    )}
                                  </div>
                                </div>
                                <span className="text-[12px] font-medium">
                                  {question.answer_options || ""}
                                </span>
                              </div>
                            );
                          }
                        })()}
                      </div>,
                      document.body
                    )}
                </div>
              </div>
            </div>
          </div>

          {/* Цвет графика */}
          <div className="w-[130px] flex flex-col gap-[4px] items-start">
            {/* Лейбл */}
            <div className="flex items-center justify-center px-[6px]">
              <p className="text-[14px] font-normal text-[#415170] leading-normal">
                Цвет графика
              </p>
            </div>
            <div className="relative w-full">
              <button
                type="button"
                ref={(el) =>
                  dropdownState.setButtonRef(getDropdownKey("color", parameter.id), el)
                }
                onClick={() => {
                  toggleColorDropdown(parameter.id);
                }}
                className="color-dropdown-button bg-[#EFF6FF] w-full h-[38px] px-[10px] border border-[#D9E7FF] text-[12px] font-medium text-[#415170] cursor-pointer flex items-center justify-between rounded-[8px]"
              >
                <div className="flex items-center gap-[8px]">
                  {parameter.selectedColor ? (
                    <div
                      className="w-[16px] h-[16px] rounded-full border border-[#FFFFFF]"
                      style={{
                        backgroundColor:
                          parameter.selectedColor,
                      }}
                    />
                  ) : (
                    <span className="text-[12px] font-medium text-[#7685A1]">
                      Цвет
                    </span>
                  )}
                </div>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 12 12"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className={`transition-transform ${
                    isColorDropdownOpen(parameter.id)
                      ? "rotate-180"
                      : ""
                  }`}
                >
                  <path
                    d="M3 4.5L6 7.5L9 4.5"
                    stroke="#0177FB"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {/* Выпадающий список цветов */}
              {isColorDropdownOpen(parameter.id) &&
                getColorDropdownPosition(parameter.id) &&
                createPortal(
                  <div
                    className="color-dropdown-content fixed bg-white border border-[#FFFFFF] rounded-[8px] shadow-lg z-50 max-h-[200px] overflow-y-auto w-[200px]"
                    style={{
                      top: getColorDropdownPosition(parameter.id)!.top,
                      left: getColorDropdownPosition(parameter.id)!.left,
                    }}
                  >
                    {getAvailableColors(parameter.id).map(
                      (color: string) => (
                        <div
                          key={color}
                          onClick={() =>
                            handleColorSelect(
                              parameter.id,
                              color
                            )
                          }
                          className="px-[12px] py-[10px] cursor-pointer transition-colors text-[#415170] hover:bg-[#F8FBFF]"
                        >
                          <div className="flex items-center gap-[8px]">
                            <div
                              className="w-[16px] h-[16px] rounded-full border border-[#FFFFFF]"
                              style={{
                                backgroundColor: color,
                              }}
                            />
                            <span className="text-[12px] font-medium">
                              {color}
                            </span>
                          </div>
                        </div>
                      )
                    )}

                    {/* Кастомный цвет picker */}
                    <div className="border-t border-[#E9ECEF] mt-[4px] pt-[8px]">
                      <div className="px-[12px] py-[8px]">
                        <button
                          onClick={(e) => openColorPicker(parameter.id, e)}
                          className="w-full px-[12px] py-[8px] bg-[#EFF6FF] hover:bg-[#F8FBFF] rounded-[6px] text-[12px] font-medium text-[#0177FB] transition-colors flex items-center justify-center gap-[8px]"
                        >
                          <span>Свой цвет</span>
                        </button>
                      </div>
                    </div>
                  </div>,
                  document.body
                )}
            </div>
          </div>
        </div>

        <DeleteButton
          onClick={() => removeParameter(parameter.id)}
          disabled={parameters.length === 1}
          variant="icon"
          className="bg-[#EFF6FF] hover:bg-[#FFF0F0]"
        />
      </div>
    );
  } else {
    // Для обычных параметров: раздельные лейблы
    return (
      <div className="flex items-end gap-[6px]">
        <div className="flex-1 flex gap-[6px] items-center">
          {/* Дропдаун выбора параметра */}
          <div className="flex-1 flex flex-col gap-[4px] items-start">
            {/* Лейбл */}
            <div className="flex items-center justify-center px-[6px]">
              <p className="text-[14px] font-normal text-[#415170] leading-normal">
                Выбор параметра (столбец)
              </p>
            </div>

            {isLoadingModeQuestions ? (
              <div className="bg-[#F6F6F6] w-full px-[10px] py-[11px] rounded-[8px] text-[12px] text-[#7685A1]">
                Загрузка параметров...
              </div>
            ) : modeQuestionsError ? (
              <div className="bg-[#FFF0F0] w-full px-[10px] py-[11px] rounded-[8px] text-[12px] text-[#FF4B55] border border-[#FF4B55]">
                Ошибка загрузки: {modeQuestionsError}
              </div>
            ) : (
              <div className="relative w-full">
                <button
                  type="button"
                  ref={(el) =>
                    dropdownState.setButtonRef(getDropdownKey("param", parameter.id), el)
                  }
                  disabled={!selectedReportId || modeQuestions.length === 0}
                  onClick={() => {
                    if (selectedReportId && modeQuestions.length > 0) {
                      toggleParamDropdown(parameter.id);
                    }
                  }}
                  className={`dropdown-button w-full h-[38px] px-[10px] border border-[#D9E7FF] text-[12px] font-medium flex items-center justify-between ${
                    !selectedReportId || modeQuestions.length === 0
                      ? "bg-[#F6F6F6] text-[#C3C3C3] cursor-not-allowed"
                      : "bg-[#EFF6FF] text-[#415170] cursor-pointer focus:outline-none focus:border-[#0177FB] rounded-[8px]"
                  }`}
                >
                  <span className="truncate">
                    {!selectedReportId
                      ? "Сначала выберите отчет"
                      : modeQuestions.length === 0
                      ? "Нет доступных параметров"
                      : getSelectedQuestionText(
                          parameter.selectedQuestionId
                        ) || "Выберите параметр"}
                  </span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 12 12"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className={`transition-transform ${
                      isParamDropdownOpen(parameter.id)
                        ? "rotate-180"
                        : ""
                    }`}
                  >
                    <path
                      d="M3 4.5L6 7.5L9 4.5"
                      stroke={!selectedReportId || modeQuestions.length === 0 ? "#C3C3C3" : "#0177FB"}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>

                {/* Выпадающий список параметров */}
                {isParamDropdownOpen(parameter.id) &&
                  getParamDropdownPosition(parameter.id) &&
                  createPortal(
                    <div
                      className="dropdown-content fixed bg-white border border-[#EBEDF1] rounded-[8px] shadow-lg z-50 max-h-[200px] overflow-y-auto"
                      style={{
                        top: getParamDropdownPosition(parameter.id)!.top,
                        left: getParamDropdownPosition(parameter.id)!.left,
                        width: getParamDropdownPosition(parameter.id)!.width,
                      }}
                    >
                      {getAvailableQuestions(parameter.id).map((question) => {
                        const isSelected =
                          parameter.selectedQuestionId ===
                          question.id;
                        return (
                          <div
                            key={question.id}
                            onClick={() =>
                              handleQuestionSelect(
                                parameter.id,
                                question.id
                              )
                            }
                            className={`px-[12px] py-[10px] cursor-pointer transition-colors ${
                              isSelected
                                ? "bg-[#0177FB] text-white"
                                : "text-[#415170] hover:bg-[#F8FBFF]"
                            } ${
                              isSelected
                                ? "rounded-[6px] mx-[4px] my-[2px]"
                                : ""
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[12px] font-medium truncate">
                                {question.short_name ||
                                  question.question_text}
                              </span>
                              {isSelected && (
                                <svg
                                  width="16"
                                  height="16"
                                  viewBox="0 0 16 16"
                                  fill="none"
                                  xmlns="http://www.w3.org/2000/svg"
                                >
                                  <path
                                    d="M13 4L6 11L3 8"
                                    stroke="white"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>,
                    document.body
                  )}
              </div>
            )}
          </div>

          {/* Цвет графика */}
          <div className="w-[116px] flex flex-col gap-[4px] items-start">
            {/* Лейбл */}
            <div className="flex items-center justify-center px-[6px]">
              <p className="text-[14px] font-normal text-[#415170] leading-normal">
                Цвет графика
              </p>
            </div>
            <div className="relative w-full">
              <button
                type="button"
                ref={(el) =>
                  dropdownState.setButtonRef(getDropdownKey("color", parameter.id), el)
                }
                onClick={() => {
                  toggleColorDropdown(parameter.id);
                }}
                className="color-dropdown-button bg-[#EFF6FF] w-full h-[38px] px-[10px] border border-[#D9E7FF] rounded-[8px] focus:outline-none focus:border-[#0177FB] text-[12px] font-medium text-[#415170] cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-[8px]">
                  {parameter.selectedColor ? (
                    <div
                      className="w-[16px] h-[16px] rounded-full border border-[#FFFFFF]"
                      style={{
                        backgroundColor:
                          parameter.selectedColor,
                      }}
                    />
                  ) : (
                    <span className="text-[12px] font-medium text-[#7685A1]">
                      Цвет
                    </span>
                  )}
                </div>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 12 12"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className={`transition-transform ${
                    isColorDropdownOpen(parameter.id)
                      ? "rotate-180"
                      : ""
                  }`}
                >
                  <path
                    d="M3 4.5L6 7.5L9 4.5"
                    stroke="#0177FB"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {/* Выпадающий список цветов */}
              {isColorDropdownOpen(parameter.id) &&
                getColorDropdownPosition(parameter.id) &&
                createPortal(
                  <div
                    className="color-dropdown-content fixed bg-white border border-[#FFFFFF] rounded-[8px] shadow-lg z-50 max-h-[200px] overflow-y-auto w-[200px]"
                    style={{
                      top: getColorDropdownPosition(parameter.id)!.top,
                      left: getColorDropdownPosition(parameter.id)!.left,
                    }}
                  >
                    {getAvailableColors(parameter.id).map(
                      (color: string) => (
                        <div
                          key={color}
                          onClick={() =>
                            handleColorSelect(
                              parameter.id,
                              color
                            )
                          }
                          className="px-[12px] py-[10px] cursor-pointer transition-colors text-[#415170] hover:bg-[#F8FBFF]"
                        >
                          <div className="flex items-center gap-[8px]">
                            <div
                              className="w-[16px] h-[16px] rounded-full border border-[#FFFFFF]"
                              style={{
                                backgroundColor: color,
                              }}
                            />
                            <span className="text-[12px] font-medium">
                              {color}
                            </span>
                          </div>
                        </div>
                      )
                    )}

                    {/* Кастомный цвет picker */}
                    <div className="border-t border-[#E9ECEF] mt-[4px] pt-[8px]">
                      <div className="px-[12px] py-[8px]">
                        <button
                          onClick={(e) => openColorPicker(parameter.id, e)}
                          className="w-full px-[12px] py-[8px] bg-[#EFF6FF] hover:bg-[#F8FBFF] rounded-[6px] text-[12px] font-medium text-[#0177FB] transition-colors flex items-center justify-center gap-[8px]"
                        >
                          <span>Свой цвет</span>
                        </button>
                      </div>
                    </div>
                  </div>,
                  document.body
                )}
            </div>
          </div>
        </div>

        <DeleteButton
          onClick={() => removeParameter(parameter.id)}
          disabled={parameters.length === 1}
          variant="icon"
          className="bg-[#EFF6FF] hover:bg-[#FFF0F0]"
        />
      </div>
    );
  }
})()}

                              {/* Радиокнопки и дропдаун формата для остальных типов (не multiple choice) */}
                              {(() => {
                                const question = getSelectedQuestion(parameter.selectedQuestionId);
                                const isAnswerVariant =
                                  question?.answer_type === "answer_variant" ||
                                  question?.answer_format === "answer_variant";
                                const isNumberOrPercent =
                                  question?.answer_type === "number" ||
                                  question?.answer_type === "число" ||
                                  question?.answer_type === "integer" ||
                                  question?.answer_type === "percent" ||
                                  question?.answer_format === "number" ||
                                  question?.answer_format === "число" ||
                                  question?.answer_format === "integer" ||
                                  question?.answer_format === "percentage";

                                if (isAnswerVariant) {
                                  // Показываем радио-баттоны для выбора метрики агрегации
                                  return (
                                    <div className="mt-[12px]">
                                      <div className="flex items-center gap-[6px]">
                                        {(() => {
                                          const options = metricsOptions.multiple_choice;

                                          if (isLoadingMetricsOptions) {
                                            return (
                                              <div className="text-[12px] text-[#7685A1]">
                                                Загрузка опций метрик...
                                              </div>
                                            );
                                          }

                                          if (metricsOptionsError) {
                                            return (
                                              <div className="text-[12px] text-[#FF4B55]">
                                                Ошибка загрузки опций:{" "}
                                                {metricsOptionsError}
                                              </div>
                                            );
                                          }

                                          return options.map((option) => (
                                            <RadioButton
                                              key={option.operation}
                                              parameterId={parameter.id}
                                              value={option.operation}
                                              label={option.display_name}
                                              checked={
                                                parameter.multipleChoiceOperation ===
                                                option.operation
                                              }
                                              onChange={(value) =>
                                                handleMultipleChoiceOperationChange(
                                                  parameter.id,
                                                  value
                                                )
                                              }
                                            />
                                          ));
                                        })()}
                                      </div>
                                    </div>
                                  );
                                } else if (isNumberOrPercent) {
                                  // Для number/percent показываем только радиокнопки
                                  return (
                                    <div className="mt-[12px]">
                                      <div className="flex items-center gap-[6px]">
                                        {(() => {
                                          const options =
                                            parameter.displayFormat ===
                                            "percentage"
                                              ? metricsOptions.percent
                                              : metricsOptions.integer;

                                          if (isLoadingMetricsOptions) {
                                            return (
                                              <div className="text-[12px] text-[#7685A1]">
                                                Загрузка опций метрик...
                                              </div>
                                            );
                                          }

                                          if (metricsOptionsError) {
                                            return (
                                              <div className="text-[12px] text-[#FF4B55]">
                                                Ошибка загрузки опций:{" "}
                                                {metricsOptionsError}
                                              </div>
                                            );
                                          }

                                          return options.map((option) => (
                                            <RadioButton
                                              key={option.operation}
                                              parameterId={parameter.id}
                                              value={option.operation}
                                              label={option.display_name}
                                              checked={
                                                parameter.aggregationType ===
                                                option.operation
                                              }
                                              onChange={(value) =>
                                                handleAggregationTypeChange(
                                                  parameter.id,
                                                  value
                                                )
                                              }
                                            />
                                          ));
                                        })()}
                                      </div>
                                    </div>
                                  );
                                } else {
                                  // Для остальных типов показываем дропдаун формата и радиокнопки
                                  return (
                                    <div className="mt-[12px]">
                                      {/* Секция радиокнопок */}
                                      <div className="flex items-center gap-[6px]">
                                        {(() => {
                                            const options =
                                              parameter.displayFormat ===
                                              "percentage"
                                                ? metricsOptions.percent
                                                : metricsOptions.integer;

                                            if (isLoadingMetricsOptions) {
                                              return (
                                                <div className="text-[12px] text-[#7685A1]">
                                                  Загрузка опций метрик...
                                                </div>
                                              );
                                            }

                                            if (metricsOptionsError) {
                                              return (
                                                <div className="text-[12px] text-[#FF4B55]">
                                                  Ошибка загрузки опций:{" "}
                                                  {metricsOptionsError}
                                                </div>
                                              );
                                            }

                                            return options.map((option) => (
                                              <RadioButton
                                                key={option.operation}
                                                parameterId={parameter.id}
                                                value={option.operation}
                                                label={option.display_name}
                                                checked={
                                                  parameter.aggregationType ===
                                                  option.operation
                                                }
                                                onChange={(value) =>
                                                  handleAggregationTypeChange(
                                                    parameter.id,
                                                    value
                                                  )
                                                }
                                              />
                                            ));
                                        })()}
                                      </div>
                                    </div>
                                  );
                                }
                              })()}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Кнопка добавления параметра */}
              <div className="p-[20px] border-t-[2px] border-[#EFF6FF] mt-[10px]">
                <button
                  onClick={addParameter}
                  className="w-full h-[30px] bg-[#F6F6F6] hover:bg-[#EFF6FF] rounded-[8px] text-[14px] font-medium text-[#0177FB] transition-colors flex items-center justify-center gap-[4px]"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M8 3V13M3 8H13"
                      stroke="#0177FB"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Добавить параметр
                </button>
              </div>
              </div>
            )}

            {/* Секция фильтров - показываем только после выбора отчета */}
            {selectedReportId && (
              <div 
                className=""
                style={{
                  animation: 'fadeInUp 0.4s ease-out 0.1s both',
                }}
              >
                {/* Шапка секции фильтров */}
                <div
                  className="h-[40px] flex items-center justify-between p-[12px] bg-[#F3F7FF] cursor-pointer hover:bg-[#EFF6FF] transition-colors"
                  onClick={() => {
                    // Закрываем все дропдауны при переключении секции фильтров
                    dropdownState.closeAllDropdowns();
                    setIsFiltersExpanded(!isFiltersExpanded);
                  }}
                  style={{
                    boxShadow: "0px -1px 4px 0px #0177FB33",
                  }}
                >
                  <div className="flex items-center gap-[4px]">
                    <span className="text-[14px] font-medium text-[#415170]">
                      Фильтры
                    </span>
                  </div>
                  <svg
                    width="23"
                    height="22"
                    viewBox="0 0 23 22"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    style={{
                      transform: isFiltersExpanded ? "rotate(90deg)" : "rotate(270deg)",
                      transition: "transform 0.2s ease-in-out",
                    }}
                  >
                    <path
                      d="M14.9043 5L8.9043 11L14.9043 17"
                      stroke="#415170"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                {/* Содержимое секции фильтров (скрыто/раскрыто) */}
                {isFiltersExpanded && (
                  <div className="pt-[10px] pb-[20px] bg-white">
                    {/* Список фильтров */}
                    <div className="space-y-[10px]">
                      {chartFilters.map((filter) => {
                        return (
                          <div key={filter.id} className="pb-[10px] border-b border-[#EFF6FF]">
                            {/* Строка настройки фильтра */}
                            {filter.selectedQuestionId ? (
                              renderChartFilterRow(filter)
                            ) : (
                              <div className="text-[12px] text-[#7685A1] italic">
                                Нет доступных параметров для фильтра
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Кнопка добавления фильтра */}
                    <div className={`mt-[10px] ${chartFilters.length > 0 ? 'pt-[10px]' : ''}`}>
                      <button
                        onClick={addChartFilter}
                        className="w-full h-[30px] mx-[20px] bg-[#F6F6F6] hover:bg-[#EFF6FF] rounded-[8px] text-[14px] font-medium text-[#0177FB] transition-colors flex items-center justify-center gap-[4px]"
                        style={{
                          width: "calc(100% - 40px)",
                        }}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M8 3V13M3 8H13"
                            stroke="#0177FB"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        Добавить фильтр
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Фиксированная секция с кнопкой создания графика */}
        <div className="bg-white p-[10px] sticky bottom-0">
          {/* Показываем ошибку если есть */}
          {createChartError && (
            <div className="mb-[12px] bg-[#FFF0F0] border border-[#FF4B55] rounded-[8px] p-[12px]">
              <p className="text-[#FF4B55] text-[12px] font-medium">
                {createChartError}
              </p>
            </div>
          )}

 

          {/* Кнопка создания/сохранения графика */}
          <button
            onClick={handleCreateChart}
            disabled={
              isCreatingChart ||
              !chartName.trim() ||
              !validateAllParameters(parameters, modeQuestions) ||
              !validateAllFilters(chartFilters)
            }
            className="w-full h-[38px] bg-[#0177FB] hover:bg-[#0056CC] disabled:bg-[#C3C3C3] disabled:cursor-not-allowed rounded-[8px] text-[12px] font-semibold text-white transition-colors flex items-center justify-center gap-[8px]"
          >
            {isCreatingChart ? (
              <>
                <svg
                  className="animate-spin h-5 w-5 text-white"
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
                {isEditMode ? "Сохранение..." : "Создание..."}
              </>
            ) : (
              <>{isEditMode ? "Сохранить изменения" : "Создать график"}</>
            )}
          </button>
        </div>
      </div>

      {/* Color Picker - рендерим через портал чтобы был поверх dropdown */}
      {isColorPickerOpen && currentColorParameter !== null && createPortal(
        <ColorPicker
          value={customColorInput[currentColorParameter] || "#FF0000"}
          onApply={handleColorPickerApply}
          onCancel={cancelColorPicker}
          position={colorPickerPosition}
          title="Цвет параметра"
        />,
        document.body
      )}
      </div>
    </>
  );
};

export default CreateChartModal;