import React, { useEffect, useState, useRef, useCallback } from "react";
import { Report } from "./types";
import { getFromApi } from "../../../services/apiClient";
import { logger } from "../../../utils/logger";
import arrowIcon from "../../../assets/icons/arrow.svg";
import filterIcon from "../../../assets/icons/filters/filter.svg";
import warningIcon from "../../../assets/icons/warning.svg";

// Интерфейс для вопроса режима (из modeQuestions)
export interface ModeQuestion {
  id: number;
  mode_id: number;
  question: string;
  short_name: string;
  answer_type: string;
  answer_format: string | null;
  answer_options: string | null;
  editable: boolean;
  order_index: number;
}

// Интерфейс для фильтра
export interface FilterItem {
  id: string;
  name: string;
  filterType: "date" | "number" | "text" | "list" | "question";
  operator: string;
  value: string;
  valueTo?: string; // для диапазона дат
  questionId?: number; // ID вопроса из modeQuestions
  isDeleted?: boolean; // Флаг для колонок, которые были удалены из отчета
}

// Интерфейс для операции фильтра
interface FilterOperation {
  operation: string;
  display_name: string;
}

// Интерфейс для опции дропдауна
interface DropdownOption {
  label: string;
  value: string;
}

// Интерфейс для кастомного дропдауна
interface CustomDropdownProps {
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  width?: number;
  disabled?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  isFirst?: boolean;
  isLast?: boolean;
}

// Интерфейс для множественного дропдауна
interface MultiSelectDropdownProps {
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  width?: number;
  disabled?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  isFirst?: boolean;
  isLast?: boolean;
}

interface Step3FilterSelectionProps {
  selectedReport: Report | null;
  filters: FilterItem[];
  onFiltersChange: (filters: FilterItem[]) => void;
  onModeQuestionsLoad?: (modeQuestions: ModeQuestion[]) => void;
}

// Кастомный дропдаун
const CustomDropdown: React.FC<CustomDropdownProps> = ({
  options,
  value,
  onChange,
  placeholder = "Выберите",
  width,
  disabled = false,
  onOpenChange,
  isFirst = false,
  isLast = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && dropdownRef.current) {
      const rect = dropdownRef.current.getBoundingClientRect();
      const menuHeight = 200;
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setOpenUpward(spaceBelow < menuHeight && spaceAbove > spaceBelow);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const onOpenChangeRef = useRef(onOpenChange);
  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  }, [onOpenChange]);

  useEffect(() => {
    onOpenChangeRef.current?.(isOpen);
  }, [isOpen]);

  const selectedOption = options.find((option) => option.value === value);

  const handleOptionClick = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  const getBorderRadius = () => {
    if (!isFirst) {
      return "rounded-[0px]";
    }
    
    if (isOpen) {
      return isLast
        ? "rounded-tl-[8px] rounded-tr-[6px] rounded-bl-[0px] rounded-br-[0px]"
        : "rounded-tl-[8px] rounded-tr-[0px] rounded-bl-[0px] rounded-br-[0px]";
    } else {
      return isLast
        ? "rounded-tl-[8px] rounded-bl-[8px] rounded-tr-[6px] rounded-br-[6px]"
        : "rounded-tl-[8px] rounded-bl-[8px] rounded-tr-[0px] rounded-br-[0px]";
    }
  };
  
  const getDropdownMenuBorderRadius = (upward: boolean) => {
    if (upward) {
      return isLast ? "rounded-tl-[6px] rounded-tr-[6px]" : "rounded-tl-[6px]";
    } else {
      return isLast ? "rounded-br-[6px]" : "rounded-[0px]";
    }
  };

  const getBorderClasses = () => {
    if (isFirst) {
      return "border-l border-t border-b border-r";
    } else if (isLast) {
      return "border-t border-b";
    } else {
      return "border-l border-t border-b";
    }
  };

  return (
    <div className="relative" ref={dropdownRef} style={{ minWidth: width }}>
      <div
        className={`h-[38px] ${getBorderRadius()} ${getBorderClasses()} px-[12px] flex items-center justify-between cursor-pointer min-w-[100px] ${
          disabled
            ? "bg-[#F6F6F6] border-[#D1D5DB] cursor-not-allowed"
            : isOpen
            ? "bg-white border-[#0177FB] text-[#0177FB]"
            : "bg-[#EFF6FF] border-[#D9E7FF] text-[#415170]"
        }`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span className={`text-[12px] font-['Montserrat'] ${isFirst ? 'line-clamp-2 flex-1 min-w-0' : 'flex-1'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <img
          src={arrowIcon}
          alt="Развернуть"
          className={`w-[16px] h-[16px] transform transition-transform ${
            isOpen ? "rotate-90" : "-rotate-90"
          }`}
          style={{
            filter:
              "invert(29%) sepia(91%) saturate(1954%) hue-rotate(202deg) brightness(95%) contrast(98%)",
          }}
        />
      </div>

      {isOpen && !disabled && (
        <div 
          className={`absolute left-0 right-0 bg-white z-[9999] max-h-[200px] overflow-y-auto border-[#0177FB] custom-scrollbar shadow-lg ${getDropdownMenuBorderRadius(openUpward)} ${
            openUpward 
              ? 'bottom-full border-t border-b-0 border-l border-r mb-[1px]' 
              : 'top-full border-b border-t-0 border-l border-r mt-[1px]'
          }`}
          style={{
            pointerEvents: 'auto',
          }}
        >
          {options.map((option) => (
            <div
              key={option.value}
              className={`px-[12px] py-[8px] text-[12px] font-['Montserrat'] cursor-pointer hover:bg-[#EFF6FF] transition-colors ${
                value === option.value
                  ? "bg-[#EFF6FF] text-[#0177FB]"
                  : "text-[#415170]"
              }`}
              onClick={(e) => {
                e.stopPropagation();
                handleOptionClick(option.value);
              }}
            >
              {option.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Множественный дропдаун
const MultiSelectDropdown: React.FC<MultiSelectDropdownProps> = ({
  options,
  value,
  onChange,
  placeholder = "Выберите",
  width,
  disabled = false,
  onOpenChange,
  isFirst = false,
  isLast = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const getSelectedValues = (): string[] => {
    if (!value) return [];
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  useEffect(() => {
    if (isOpen && dropdownRef.current) {
      const rect = dropdownRef.current.getBoundingClientRect();
      const menuHeight = 200;
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setOpenUpward(spaceBelow < menuHeight && spaceAbove > spaceBelow);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const onOpenChangeRef = useRef(onOpenChange);
  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  }, [onOpenChange]);

  useEffect(() => {
    onOpenChangeRef.current?.(isOpen);
  }, [isOpen]);

  const handleOptionClick = (optionValue: string) => {
    const selected = getSelectedValues();
    const newSelected = selected.includes(optionValue)
      ? selected.filter((v) => v !== optionValue)
      : [...selected, optionValue];
    onChange(JSON.stringify(newSelected));
  };

  const getDisplayText = (): string => {
    const selected = getSelectedValues();
    if (selected.length === 0) return placeholder;
    if (selected.length === 1) {
      return options.find(opt => opt.value === selected[0])?.label || selected[0];
    }
    return `Выбрано: ${selected.length}`;
  };

  const clearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(JSON.stringify([]));
  };

  const getBorderRadius = () => {
    if (!isFirst) {
      return "rounded-[0px]";
    }
    
    if (isOpen) {
      return isLast
        ? "rounded-tl-[8px] rounded-tr-[6px] rounded-bl-[0px] rounded-br-[0px]"
        : "rounded-tl-[8px] rounded-tr-[0px] rounded-bl-[0px] rounded-br-[0px]";
    } else {
      return isLast
        ? "rounded-tl-[8px] rounded-bl-[8px] rounded-tr-[6px] rounded-br-[6px]"
        : "rounded-tl-[8px] rounded-bl-[8px] rounded-tr-[0px] rounded-br-[0px]";
    }
  };
  
  const getDropdownMenuBorderRadius = (upward: boolean) => {
    if (upward) {
      return isLast ? "rounded-tl-[6px] rounded-tr-[6px]" : "rounded-tl-[6px]";
    } else {
      return isLast ? "rounded-br-[6px]" : "rounded-[0px]";
    }
  };

  const getBorderClasses = () => {
    if (isFirst) {
      return "border-l border-t border-b border-r";
    } else if (isLast) {
      return "border-t border-b";
    } else {
      return "border-l border-t border-b";
    }
  };

  const selected = getSelectedValues();

  return (
    <div className="relative flex-1" ref={dropdownRef} style={{ minWidth: width }}>
      <div
        className={`h-[38px] ${getBorderRadius()} ${getBorderClasses()} px-[12px] flex items-center justify-between cursor-pointer min-w-[100px] ${
          disabled
            ? "bg-[#F6F6F6] border-[#D1D5DB] cursor-not-allowed"
            : isOpen
            ? "bg-white border-[#0177FB] text-[#0177FB]"
            : "bg-[#EFF6FF] border-[#D9E7FF] text-[#415170]"
        }`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span className="text-[12px] font-['Montserrat'] flex-1 truncate">
          {getDisplayText()}
        </span>
        <div className="flex items-center gap-[4px]">
          {selected.length > 0 && (
            <button
              onClick={clearAll}
              className="text-[#FF3B30] hover:text-[#FF1A1A] text-[10px]"
              type="button"
            >
              ✕
            </button>
          )}
          <img
            src={arrowIcon}
            alt="Развернуть"
            className={`w-[16px] h-[16px] transform transition-transform ${
              isOpen ? "rotate-90" : "-rotate-90"
            }`}
            style={{
              filter:
                "invert(29%) sepia(91%) saturate(1954%) hue-rotate(202deg) brightness(95%) contrast(98%)",
            }}
          />
        </div>
      </div>

      {isOpen && !disabled && (
        <div 
          className={`absolute left-0 right-0 bg-white z-[9999] max-h-[200px] overflow-y-auto border-[#0177FB] custom-scrollbar shadow-lg ${getDropdownMenuBorderRadius(openUpward)} ${
            openUpward 
              ? 'bottom-full border-t border-b-0 border-l border-r mb-[1px]' 
              : 'top-full border-b border-t-0 border-l border-r mt-[1px]'
          }`}
          style={{
            pointerEvents: 'auto',
          }}
        >
          {options.map((option) => {
            const isSelected = selected.includes(option.value);
            return (
              <div
                key={option.value}
                className={`px-[12px] py-[8px] text-[12px] font-['Montserrat'] cursor-pointer hover:bg-[#EFF6FF] transition-colors flex items-center gap-[8px] ${
                  isSelected
                    ? "bg-[#EFF6FF] text-[#0177FB]"
                    : "text-[#415170]"
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleOptionClick(option.value);
                }}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  readOnly
                  className="pointer-events-none"
                />
                {option.label}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// Утилитарные функции для работы с датами
const toIsoFromDots = (dotsDate: string): string => {
  if (!dotsDate) return "";
  const parts = dotsDate.split(".");
  if (parts.length !== 3) return dotsDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
};

const toDotsFromIso = (isoDate: string): string => {
  if (!isoDate) return "";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
};

// Парсинг вариантов ответов
const parseAnswerOptions = (answerOptions: string | null): string[] => {
  if (!answerOptions) return [];
  try {
    const parsed = JSON.parse(answerOptions);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

// Функция для получения типов фильтров
const getFilterTypes = (modeQuestions?: ModeQuestion[]): DropdownOption[] => {
  if (!modeQuestions || modeQuestions.length === 0) {
    return [];
  }

  // Генерируем типы фильтров на основе modeQuestions
  const filterTypes: DropdownOption[] = [];

  modeQuestions.forEach((question) => {
    let label: string;

    // Определяем тип фильтра на основе answer_format и answer_options
    switch (question.answer_format) {
      case "percentage":
      case "number":
      case "число":
        label = question.short_name;
        break;
      case "text":
        label = question.short_name;
        break;
      case "answer_variant":
      case "rating":
      case "numbered_list":
      case "unordered_list":
        // Проверяем, есть ли варианты ответов
        if (question.answer_options) {
          try {
            const options = JSON.parse(question.answer_options);
            if (Array.isArray(options) && options.length > 0) {
              label = question.short_name;
            } else {
              label = question.short_name;
            }
          } catch (error) {
            label = question.short_name;
          }
        } else {
          label = question.short_name;
        }
        break;
      default:
        label = question.short_name;
        break;
    }

    filterTypes.push({
      label,
      value: `question-${question.id}`,
    });
  });

  return filterTypes;
};

const Step3FilterSelection: React.FC<Step3FilterSelectionProps> = ({
  selectedReport,
  filters,
  onFiltersChange,
  onModeQuestionsLoad,
}) => {
  const [modeQuestions, setModeQuestions] = useState<ModeQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [availableFilterOperations, setAvailableFilterOperations] = useState<
    Record<string, FilterOperation[]>
  >({});
  const [openDropdownsCount, setOpenDropdownsCount] = useState(0);
  const filtersCheckedRef = useRef(false);

  // Загрузка modeQuestions при выборе отчета
  useEffect(() => {
    const loadModeQuestions = async () => {
      if (!selectedReport) return;

      try {
        setLoading(true);
        setError(null);
        const response = await getFromApi<{ 
          items?: ModeQuestion[];
          mode_questions?: ModeQuestion[];
          total_count?: number;
        }>(
          `/mode_questions?report_ids=${selectedReport.id}&limit=100`
        );
        
        // API может вернуть данные в items или mode_questions
        const questions = response.items || response.mode_questions || [];
        
        if (questions.length === 0) {
          setError("Для данного отчета не настроены колонки. Невозможно создать фильтры.");
          setModeQuestions([]);
          onModeQuestionsLoad?.([]);
        } else {
          setModeQuestions(questions);
          onModeQuestionsLoad?.(questions);
        }
      } catch (error) {
        logger.error("Ошибка загрузки вопросов режима:", error);
        setError("Не удалось загрузить колонки отчета. Попробуйте обновить страницу.");
        setModeQuestions([]);
      } finally {
        setLoading(false);
      }
    };

    loadModeQuestions();
  }, [selectedReport]);

  // Загрузка операций фильтров
  useEffect(() => {
    const fetchFilterOperations = async () => {
      try {
        const response = await getFromApi<{
          result: Record<string, FilterOperation[]>;
        }>("/filter_operations");
        setAvailableFilterOperations(response.result || {});
      } catch (error) {
        logger.error("Ошибка загрузки операций фильтров:", error);
      }
    };

    fetchFilterOperations();
  }, []);

  // Проверка фильтров на существование колонок после загрузки modeQuestions
  useEffect(() => {
    if (modeQuestions.length > 0 && filters.length > 0 && !filtersCheckedRef.current && Object.keys(availableFilterOperations).length > 0) {
      const updatedFilters = filters.map((filter) => {
        // Проверяем только фильтры типа "question"
        if (filter.filterType === "question") {
          let updatedFilter = { ...filter };
          
          // Если questionId не указан, пытаемся найти его по имени (старый формат)
          if (!updatedFilter.questionId && updatedFilter.name) {
            const question = modeQuestions.find((q) => q.short_name === updatedFilter.name);
            if (question) {
              updatedFilter.questionId = question.id;
              updatedFilter.isDeleted = false;
            } else {
              updatedFilter.isDeleted = true;
              return updatedFilter;
            }
          }
          
          // Если questionId указан, проверяем его существование и валидность operator
          if (updatedFilter.questionId) {
            const question = modeQuestions.find((q) => q.id === updatedFilter.questionId);

            if (!question) {
              updatedFilter.isDeleted = true;
              return updatedFilter;
            }

            // Получаем доступные операции для этого типа вопроса
            const answerType = question.answer_type;
            const operations = availableFilterOperations[answerType as keyof typeof availableFilterOperations];

            // Проверяем, есть ли operator и валиден ли он
            if (!updatedFilter.operator || !operations?.some(op => op.operation === updatedFilter.operator)) {
              // Устанавливаем operator по умолчанию
              const defaultOperator = operations && operations.length > 0 ? operations[0].operation : "contains";
              updatedFilter.operator = defaultOperator;
            }
          }
          
          return updatedFilter;
        }
        return filter;
      });

      // Обновляем фильтры только если что-то изменилось
      const hasChanges = JSON.stringify(updatedFilters) !== JSON.stringify(filters);

      if (hasChanges) {
        onFiltersChange(updatedFilters);
      }
      
      filtersCheckedRef.current = true;
    }
  }, [modeQuestions, filters, onFiltersChange, availableFilterOperations]);

  // Сброс флага при изменении отчета
  useEffect(() => {
    filtersCheckedRef.current = false;
  }, [selectedReport]);

  const handleAddFilter = () => {
    const newFilter: FilterItem = {
      id: `filter-${Date.now()}`,
      name: "Новый фильтр",
      filterType: "text",
      operator: "contains",
      value: "",
    };
    onFiltersChange([...filters, newFilter]);
  };

  const handleRemoveFilter = (filterId: string) => {
    onFiltersChange(filters.filter((f) => f.id !== filterId));
  };

  const handleFilterTypeChange = (filterId: string, newType: string) => {
    const filterTypes = getFilterTypes(modeQuestions);
    const selectedType = filterTypes.find((t) => t.value === newType);

    // Определяем answer_type для выбранного вопроса
    let answerType = "string"; // По умолчанию
    let isMultipleChoice = false;
    if (selectedType && newType.startsWith("question-")) {
      const questionId = parseInt(newType.replace("question-", ""));
      const question = modeQuestions?.find((q) => q.id === questionId);
      answerType = question?.answer_type || "string";

      // Проверяем, является ли это multiple_choice
      isMultipleChoice =
        question?.answer_type === "multiple_choice" ||
        (question?.answer_format === "answer_variant" &&
          !!question?.answer_options);
    }

    // Определяем оператор по умолчанию на основе answer_type
    let defaultOperator = "contains";
    if (availableFilterOperations && answerType in availableFilterOperations) {
      const operations =
        availableFilterOperations[
          answerType as keyof typeof availableFilterOperations
        ];
      if (operations && operations.length > 0) {
        defaultOperator = operations[0].operation;
      }
    }

    // Определяем начальное значение для multiple_choice
    let initialValue = "";
    if (isMultipleChoice) {
      initialValue = JSON.stringify([]); // Пустой массив для multiple_choice
    }

    const updatedFilters = filters.map((f) =>
      f.id === filterId
        ? {
            ...f,
            name: selectedType?.label || "",
            filterType: newType.startsWith("question")
              ? "question"
              : (newType as FilterItem["filterType"]),
            operator: defaultOperator,
            value: initialValue,
            valueTo: undefined,
            questionId: newType.startsWith("question-")
              ? parseInt(newType.replace("question-", ""))
              : undefined,
          }
        : f
    );
    onFiltersChange(updatedFilters);
  };

  const handleOperatorChange = (filterId: string, newOperator: string) => {
    const updatedFilters = filters.map((f) =>
      f.id === filterId ? { ...f, operator: newOperator, value: "", valueTo: undefined } : f
    );
    onFiltersChange(updatedFilters);
  };

  const handleFilterValueChange = (filterId: string, newValue: string) => {
    const updatedFilters = filters.map((f) =>
      f.id === filterId ? { ...f, value: newValue } : f
    );
    onFiltersChange(updatedFilters);
  };

  const handleFilterValueToChange = (filterId: string, newValue: string) => {
    const updatedFilters = filters.map((f) =>
      f.id === filterId ? { ...f, valueTo: newValue } : f
    );
    onFiltersChange(updatedFilters);
  };

  const getAnswerOptionsForQuestion = (questionId: number): DropdownOption[] => {
    const question = modeQuestions?.find((q) => q.id === questionId);
    if (!question) return [];

    const options = parseAnswerOptions(question.answer_options);
    return options.map((opt) => ({ label: opt, value: opt }));
  };

  const createDropdownOpenHandler = useCallback((_dropdownId: string) => {
    return (isOpen: boolean) => {
      setOpenDropdownsCount((prev) => (isOpen ? prev + 1 : Math.max(0, prev - 1)));
    };
  }, []);

  const renderFilterRow = (filter: FilterItem) => {
    const filterTypes = getFilterTypes(modeQuestions);
    const handleDropdownOpenChange = createDropdownOpenHandler(filter.id.toString());

    let answerType = "string";
    if (filter.questionId) {
      const question = modeQuestions?.find((q) => q.id === filter.questionId);
      answerType = question?.answer_type || "string";
    }

    let availableOperations: FilterOperation[] = [];
    if (availableFilterOperations && answerType in availableFilterOperations) {
      availableOperations =
        availableFilterOperations[
          answerType as keyof typeof availableFilterOperations
        ];
    }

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

    switch (filter.filterType) {
      case "date":
        return (
          <div className="flex items-center w-full gap-[8px]">
            <div className="flex-1 flex items-center">
              <div style={{ minWidth: 140, flex: 1 }}>
                <CustomDropdown
                  options={filterTypes}
                  value={
                    filter.questionId
                      ? `question-${filter.questionId}`
                      : filter.filterType
                  }
                  onChange={(value) => handleFilterTypeChange(filter.id, value)}
                  onOpenChange={handleDropdownOpenChange}
                  isFirst={true}
                  isLast={false}
                />
              </div>
              <div style={{ minWidth: 120 }}>
                <CustomDropdown
                  options={availableOperations.map((op) => ({
                    label: op.display_name,
                    value: op.operation,
                  }))}
                  value={filter.operator}
                  onChange={(value) => handleOperatorChange(filter.id, value)}
                  onOpenChange={handleDropdownOpenChange}
                  isFirst={false}
                  isLast={filter.operator !== "range"}
                />
              </div>
              {filter.operator === "range" ? (
                <>
                  <input
                    type="date"
                    value={toIsoFromDots(filter.value)}
                    onChange={(e) =>
                      handleFilterValueChange(filter.id, toDotsFromIso(e.target.value))
                    }
                    className="flex-1 h-[38px] px-[12px] bg-white border-t border-b border-r border-[#D1D5DB] font-['Montserrat'] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[120px] rounded-[0px]"
                  />
                  <input
                    type="date"
                    value={toIsoFromDots(filter.valueTo || "")}
                    onChange={(e) =>
                      handleFilterValueToChange(filter.id, toDotsFromIso(e.target.value))
                    }
                    className="flex-1 h-[38px] px-[12px] bg-white border border-[#D1D5DB] font-['Montserrat'] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[120px] rounded-tr-[6px] rounded-br-[6px]"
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
                  className="flex-1 h-[38px] px-[12px] bg-white border border-[#D1D5DB] font-['Montserrat'] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[120px] rounded-tr-[6px] rounded-br-[6px]"
                />
              ) : (
                <input
                  type="date"
                  value={toIsoFromDots(filter.value)}
                  onChange={(e) =>
                    handleFilterValueChange(filter.id, toDotsFromIso(e.target.value))
                  }
                  className="flex-1 h-[38px] px-[12px] bg-white border border-[#D1D5DB] font-['Montserrat'] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[120px] rounded-tr-[6px] rounded-br-[6px]"
                />
              )}
            </div>
            <button
              onClick={() => handleRemoveFilter(filter.id)}
              className="flex items-center justify-center w-[24px] h-[24px] rounded-[6px] text-[#67758F] hover:bg-[#FFE5E5] hover:text-[#FF3B30] transition-colors flex-shrink-0"
              type="button"
              aria-label="Удалить фильтр"
            >
              <svg
                width="14"
                height="14"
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
        );
      case "number":
        return (
          <div className="flex items-center w-full gap-[8px]">
            <div className="flex-1 flex items-center">
              <div style={{ minWidth: 140, flex: 1 }}>
                <CustomDropdown
                  options={filterTypes}
                  value={
                    filter.questionId
                      ? `question-${filter.questionId}`
                      : filter.filterType
                  }
                  onChange={(value) => handleFilterTypeChange(filter.id, value)}
                  onOpenChange={handleDropdownOpenChange}
                  isFirst={true}
                  isLast={false}
                />
              </div>
              <div style={{ minWidth: 120 }}>
                <CustomDropdown
                  options={availableOperations.map((op) => ({
                    label: op.display_name,
                    value: op.operation,
                  }))}
                  value={filter.operator}
                  onChange={(value) => handleOperatorChange(filter.id, value)}
                  onOpenChange={handleDropdownOpenChange}
                  isFirst={false}
                  isLast={false}
                />
              </div>
              <input
                type="number"
                value={filter.value}
                onChange={(e) =>
                  handleFilterValueChange(filter.id, e.target.value)
                }
                className="flex-1 h-[38px] px-[12px] bg-white border border-[#D1D5DB] font-['Montserrat'] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px] rounded-tr-[6px] rounded-br-[6px]"
              />
            </div>
            <button
              onClick={() => handleRemoveFilter(filter.id)}
              className="flex items-center justify-center w-[24px] h-[24px] rounded-[6px] text-[#67758F] hover:bg-[#FFE5E5] hover:text-[#FF3B30] transition-colors flex-shrink-0"
              type="button"
              aria-label="Удалить фильтр"
            >
              <svg
                width="14"
                height="14"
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
        );
      case "text":
        return (
          <div className="flex items-center w-full gap-[8px]">
            <div className="flex-1 flex items-center">
              <div style={{ minWidth: 140, flex: 1 }}>
                <CustomDropdown
                  options={filterTypes}
                  value={
                    filter.questionId
                      ? `question-${filter.questionId}`
                      : filter.filterType
                  }
                  onChange={(value) => handleFilterTypeChange(filter.id, value)}
                  onOpenChange={handleDropdownOpenChange}
                  isFirst={true}
                  isLast={false}
                />
              </div>
              <div style={{ minWidth: 120 }}>
                <CustomDropdown
                  options={availableOperations.map((op) => ({
                    label: op.display_name,
                    value: op.operation,
                  }))}
                  value={filter.operator}
                  onChange={(value) => handleOperatorChange(filter.id, value)}
                  onOpenChange={handleDropdownOpenChange}
                  isFirst={false}
                  isLast={false}
                />
              </div>
              <input
                type="text"
                value={filter.value}
                onChange={(e) =>
                  handleFilterValueChange(filter.id, e.target.value)
                }
                className="flex-1 h-[38px] px-[12px] bg-white border border-[#D1D5DB] font-['Montserrat'] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px] rounded-tr-[6px] rounded-br-[6px]"
              />
            </div>
            <button
              onClick={() => handleRemoveFilter(filter.id)}
              className="flex items-center justify-center w-[24px] h-[24px] rounded-[6px] text-[#67758F] hover:bg-[#FFE5E5] hover:text-[#FF3B30] transition-colors flex-shrink-0"
              type="button"
              aria-label="Удалить фильтр"
            >
              <svg
                width="14"
                height="14"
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
        );
      case "list":
        const listQuestion = modeQuestions?.find(
          (q) => q.id === filter.questionId
        );
        let isListMultipleChoice = false;

        if (listQuestion) {
          isListMultipleChoice =
            listQuestion.answer_type === "multiple_choice" ||
            (listQuestion.answer_format === "answer_variant" &&
              !!listQuestion.answer_options);

          if (!isListMultipleChoice && filter.value) {
            try {
              const parsed = JSON.parse(filter.value);
              isListMultipleChoice = Array.isArray(parsed);
            } catch {
              // Not JSON array
            }
          }
        }
        return (
          <div className="flex items-center w-full gap-[8px]">
            <div className="flex-1 flex items-center">
              <div style={{ minWidth: 140, flex: 1 }}>
                <CustomDropdown
                  options={filterTypes}
                  value={
                    filter.questionId
                      ? `question-${filter.questionId}`
                      : filter.filterType
                  }
                  onChange={(value) => handleFilterTypeChange(filter.id, value)}
                  onOpenChange={handleDropdownOpenChange}
                  isFirst={true}
                  isLast={false}
                />
              </div>
              <div style={{ minWidth: 120 }}>
                <CustomDropdown
                  options={availableOperations.map((op) => ({
                    label: op.display_name,
                    value: op.operation,
                  }))}
                  value={filter.operator}
                  onChange={(value) => handleOperatorChange(filter.id, value)}
                  onOpenChange={handleDropdownOpenChange}
                  isFirst={false}
                  isLast={false}
                />
              </div>
              {isListMultipleChoice ? (
                <MultiSelectDropdown
                  options={getAnswerOptionsForQuestion(
                    filter.questionId || 0
                  ).filter((opt) => opt.value !== "")}
                  value={filter.value}
                  onChange={(value) => handleFilterValueChange(filter.id, value)}
                  placeholder="Выберите варианты"
                  onOpenChange={handleDropdownOpenChange}
                  isFirst={false}
                  isLast={true}
                />
              ) : (
                <CustomDropdown
                  options={getAnswerOptionsForQuestion(filter.questionId || 0)}
                  value={filter.value}
                  onChange={(value) => handleFilterValueChange(filter.id, value)}
                  placeholder="Выберите"
                  onOpenChange={handleDropdownOpenChange}
                  isFirst={false}
                  isLast={true}
                />
              )}
            </div>
            <button
              onClick={() => handleRemoveFilter(filter.id)}
              className="flex items-center justify-center w-[24px] h-[24px] rounded-[6px] text-[#67758F] hover:bg-[#FFE5E5] hover:text-[#FF3B30] transition-colors flex-shrink-0"
              type="button"
              aria-label="Удалить фильтр"
            >
              <svg
                width="14"
                height="14"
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
        );
      case "question":
        // Рендерим фильтр для вопроса на основе его типа
        const question = modeQuestions?.find((q) => q.id === filter.questionId);
        if (!question) return null;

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

        // Обработка вопросов с типом даты
        if (question.answer_type === 'date' || (question as any).answer_format === 'date') {
          return (
            <div className="flex items-center w-full gap-[8px]">
              <div className="flex-1 flex items-center">
                <div style={{ minWidth: 140, flex: 1 }}>
                  <CustomDropdown
                    options={filterTypes}
                    value={`question-${filter.questionId}`}
                    onChange={(value) => handleFilterTypeChange(filter.id, value)}
                    onOpenChange={handleDropdownOpenChange}
                    isFirst={true}
                    isLast={false}
                  />
                </div>
                <div style={{ minWidth: 120 }}>
                  <CustomDropdown
                    options={availableOperations.map((op) => ({
                      label: op.display_name,
                      value: op.operation,
                    }))}
                    value={filter.operator}
                    onChange={(value) => handleOperatorChange(filter.id, value)}
                    onOpenChange={handleDropdownOpenChange}
                    isFirst={false}
                    isLast={filter.operator !== "range"}
                  />
                </div>
                {filter.operator === "range" ? (
                  <>
                    <input
                      type="date"
                      value={toIsoFromDots(filter.value)}
                      onChange={(e) =>
                        handleFilterValueChange(filter.id, toDotsFromIso(e.target.value))
                      }
                      className="flex-1 h-[38px] px-[12px] bg-white border-t border-b border-r border-[#D1D5DB] font-['Montserrat'] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[120px] rounded-[0px]"
                    />
                    <input
                      type="date"
                      value={toIsoFromDots(filter.valueTo || "")}
                      onChange={(e) =>
                        handleFilterValueToChange(filter.id, toDotsFromIso(e.target.value))
                      }
                      className="flex-1 h-[38px] px-[12px] bg-white border border-[#D1D5DB] font-['Montserrat'] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[120px] rounded-tr-[6px] rounded-br-[6px]"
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
                    className="flex-1 h-[38px] px-[12px] bg-white border border-[#D1D5DB] font-['Montserrat'] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[120px] rounded-tr-[6px] rounded-br-[6px]"
                  />
                ) : (
                  <input
                    type="date"
                    value={toIsoFromDots(filter.value)}
                    onChange={(e) =>
                      handleFilterValueChange(filter.id, toDotsFromIso(e.target.value))
                    }
                    className="flex-1 h-[38px] px-[12px] bg-white border border-[#D1D5DB] font-['Montserrat'] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[120px] rounded-tr-[6px] rounded-br-[6px]"
                  />
                )}
              </div>
              <button
                onClick={() => handleRemoveFilter(filter.id)}
                className="flex items-center justify-center w-[24px] h-[24px] rounded-[6px] text-[#67758F] hover:bg-[#FFE5E5] hover:text-[#FF3B30] transition-colors flex-shrink-0"
                type="button"
                aria-label="Удалить фильтр"
              >
                <svg
                  width="14"
                  height="14"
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
          );
        }

        // Обработка вопросов с числовым типом
        if (question.answer_type === 'integer' || question.answer_type === 'percent') {
          return (
            <div className="flex items-center w-full gap-[8px]">
              <div className="flex-1 flex items-center">
                <div style={{ minWidth: 140, flex: 1 }}>
                  <CustomDropdown
                    options={filterTypes}
                    value={`question-${filter.questionId}`}
                    onChange={(value) => handleFilterTypeChange(filter.id, value)}
                    onOpenChange={handleDropdownOpenChange}
                    isFirst={true}
                    isLast={false}
                  />
                </div>
                <div style={{ minWidth: 120 }}>
                  <CustomDropdown
                    options={availableOperations.map((op) => ({
                      label: op.display_name,
                      value: op.operation,
                    }))}
                    value={filter.operator}
                    onChange={(value) => handleOperatorChange(filter.id, value)}
                    onOpenChange={handleDropdownOpenChange}
                    isFirst={false}
                    isLast={false}
                  />
                </div>
                <input
                  type="number"
                  value={filter.value}
                  onChange={(e) =>
                    handleFilterValueChange(filter.id, e.target.value)
                  }
                  className="flex-1 h-[38px] px-[12px] bg-white border border-[#D1D5DB] font-['Montserrat'] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px] rounded-tr-[6px] rounded-br-[6px]"
                />
              </div>
              <button
                onClick={() => handleRemoveFilter(filter.id)}
                className="flex items-center justify-center w-[24px] h-[24px] rounded-[6px] text-[#67758F] hover:bg-[#FFE5E5] hover:text-[#FF3B30] transition-colors flex-shrink-0"
                type="button"
                aria-label="Удалить фильтр"
              >
                <svg
                  width="14"
                  height="14"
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
          );
        }

        // Обработка вопросов с вариантами ответов (multiple_choice или list_of_values)
        if (question.answer_type === 'multiple_choice' || question.answer_type === 'list_of_values' || hasAnswerOptions) {
          const isMultipleChoice =
            question.answer_type === "multiple_choice" ||
            (question.answer_format === "answer_variant" &&
              !!question.answer_options);

          return (
            <div className="flex items-center w-full gap-[8px]">
              <div className="flex-1 flex items-center">
                <div style={{ minWidth: 140, flex: 1 }}>
                  <CustomDropdown
                    options={filterTypes}
                    value={`question-${filter.questionId}`}
                    onChange={(value) => handleFilterTypeChange(filter.id, value)}
                    onOpenChange={handleDropdownOpenChange}
                    isFirst={true}
                    isLast={false}
                  />
                </div>
                <div style={{ minWidth: 120 }}>
                  <CustomDropdown
                    options={availableOperations.map((op) => ({
                      label: op.display_name,
                      value: op.operation,
                    }))}
                    value={filter.operator}
                    onChange={(value) => handleOperatorChange(filter.id, value)}
                    onOpenChange={handleDropdownOpenChange}
                    isFirst={false}
                    isLast={false}
                  />
                </div>
                {isMultipleChoice ? (
                  <MultiSelectDropdown
                    options={getAnswerOptionsForQuestion(
                      filter.questionId || 0
                    ).filter((opt) => opt.value !== "")}
                    value={filter.value}
                    onChange={(value) => handleFilterValueChange(filter.id, value)}
                    placeholder="Выберите варианты"
                    onOpenChange={handleDropdownOpenChange}
                    isFirst={false}
                    isLast={true}
                  />
                ) : (
                  <CustomDropdown
                    options={getAnswerOptionsForQuestion(filter.questionId || 0)}
                    value={filter.value}
                    onChange={(value) => handleFilterValueChange(filter.id, value)}
                    placeholder="Выберите"
                    onOpenChange={handleDropdownOpenChange}
                    isFirst={false}
                    isLast={true}
                  />
                )}
              </div>
              <button
                onClick={() => handleRemoveFilter(filter.id)}
                className="flex items-center justify-center w-[24px] h-[24px] rounded-[6px] text-[#67758F] hover:bg-[#FFE5E5] hover:text-[#FF3B30] transition-colors flex-shrink-0"
                type="button"
                aria-label="Удалить фильтр"
              >
                <svg
                  width="14"
                  height="14"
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
          );
        }

        // Обработка текстовых вопросов (по умолчанию)
        return (
          <div className="flex items-center w-full gap-[8px]">
            <div className="flex-1 flex items-center">
              <div style={{ minWidth: 140, flex: 1 }}>
                <CustomDropdown
                  options={filterTypes}
                  value={`question-${filter.questionId}`}
                  onChange={(value) => handleFilterTypeChange(filter.id, value)}
                  onOpenChange={handleDropdownOpenChange}
                  isFirst={true}
                  isLast={false}
                />
              </div>
              <div style={{ minWidth: 120 }}>
                <CustomDropdown
                  options={availableOperations.map((op) => ({
                    label: op.display_name,
                    value: op.operation,
                  }))}
                  value={filter.operator}
                  onChange={(value) => handleOperatorChange(filter.id, value)}
                  onOpenChange={handleDropdownOpenChange}
                  isFirst={false}
                  isLast={false}
                />
              </div>
              <input
                type="text"
                value={filter.value}
                onChange={(e) =>
                  handleFilterValueChange(filter.id, e.target.value)
                }
                className="flex-1 h-[38px] px-[12px] bg-white border border-[#D1D5DB] font-['Montserrat'] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none min-w-[100px] rounded-tr-[6px] rounded-br-[6px]"
              />
            </div>
            <button
              onClick={() => handleRemoveFilter(filter.id)}
              className="flex items-center justify-center w-[24px] h-[24px] rounded-[6px] text-[#67758F] hover:bg-[#FFE5E5] hover:text-[#FF3B30] transition-colors flex-shrink-0"
              type="button"
              aria-label="Удалить фильтр"
            >
              <svg
                width="14"
                height="14"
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
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#F6F6F6] rounded-[8px] p-[10px]">
      {/* Белый контейнер с заголовком и списком фильтров */}
      <div className="flex flex-col bg-white rounded-[8px] flex-1 min-h-0">
        {/* Заголовок "Фильтры" с иконкой */}
        <div className="flex items-center gap-[8px] p-[10px] flex-shrink-0 border-b-2 border-[#EFF6FF]">
          <img src={filterIcon} alt="Фильтры" className="w-[22px] h-[22px]" />
          <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
            Фильтры
          </h3>
        </div>

        {/* Список фильтров */}
        <div 
          className={`flex-1 p-[10px] ${openDropdownsCount > 0 ? 'overflow-visible' : 'overflow-y-auto custom-scroll'} min-h-0`}
        >
          {loading ? (
            <div className="flex items-center justify-center py-[40px]">
              <svg
                className="animate-spin h-8 w-8 text-[#0177FB]"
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
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-[40px] bg-[#FEF2F2] border border-[#FEE2E2] rounded-[8px]">
              <svg
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="mb-[12px]"
              >
                <circle cx="12" cy="12" r="10" stroke="#EF4444" strokeWidth="2" />
                <path
                  d="M12 8V12M12 16H12.01"
                  stroke="#EF4444"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <p className="font-['Montserrat'] text-[14px] font-medium text-[#DC2626] mb-[4px]">
                Ошибка загрузки колонок
              </p>
              <p className="font-['Montserrat'] text-[12px] text-[#991B1B] text-center max-w-[400px]">
                {error}
              </p>
            </div>
          ) : filters.length === 0 ? (
            <div className="flex items-center justify-center py-[40px]">
              <p className="font-['Montserrat'] text-[12px] text-[#94A3B8]">
                Фильтры не добавлены. Нажмите "Добавить фильтр" для создания
              </p>
            </div>
          ) : (
            <div className="flex flex-col">
              {filters.map((filter) => (
                <div key={filter.id} className="p-[8px]">
                  {filter.isDeleted ? (
                    <div className="flex items-center gap-[8px] bg-[#FEF2F2] border border-[#FEE2E2] rounded-[8px] p-[8px]">
                      <div className="flex-shrink-0 w-[20px] h-[20px] bg-[#DC2626] rounded-full flex items-center justify-center">
                        <img src={warningIcon} alt="Предупреждение" className="w-[16px] h-[16px]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-['Montserrat'] text-[12px] font-medium text-[#DC2626]">
                          Колонка "{filter.name}" была удалена из отчета
                        </p>
                        <p className="font-['Montserrat'] text-[11px] text-[#991B1B] mt-[2px]">
                          Этот фильтр не будет применен при создании саммаризации
                        </p>
                      </div>
                      <button
                        onClick={() => handleRemoveFilter(filter.id)}
                        className="flex-shrink-0 flex items-center justify-center w-[24px] h-[24px] rounded-[6px] text-[#DC2626] hover:bg-[#FEE2E2] transition-colors"
                        type="button"
                        aria-label="Удалить фильтр"
                      >
                        <svg
                          width="14"
                          height="14"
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
                  ) : (
                    renderFilterRow(filter)
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sticky кнопка "Добавить фильтр" */}
        <div className="sticky bottom-0 bg-white border-t border-[#EFF6FF] p-[10px] flex-shrink-0">
          <button
            onClick={handleAddFilter}
            disabled={!selectedReport || loading || error !== null || modeQuestions.length === 0}
            className="flex items-center justify-center gap-[6px] h-[36px] rounded-[8px] px-[10px] font-['Montserrat'] text-[12px] font-semibold text-[#0177FB] transition-colors disabled:bg-[#C5D5F5] disabled:cursor-not-allowed"
            type="button"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M8 3.33325V12.6666M3.33337 7.99992H12.6667"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Добавить фильтр
          </button>
        </div>
      </div>
    </div>
  );
};

export default Step3FilterSelection;
