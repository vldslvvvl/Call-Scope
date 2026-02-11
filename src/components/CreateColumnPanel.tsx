import React, { useState, useRef, useEffect } from "react";
import closeIcon from "../assets/icons/close.svg";
import plusIcon from "../assets/icons/plus-prime.svg";
import deleteIcon from "../assets/icons/delete.svg";
import slidersIcon from "../assets/icons/sliders.svg";
import arrowIcon from "../assets/icons/arrow.svg";
import { getFromApi } from "../services/apiClient";
import { limits } from "../config/limits";
import { useAuth } from "../utils/AuthContext";
import WarningBanner from "./ui/WarningBanner";
import { ColorPicker } from "./ui/ColorPicker";
import { logger } from "../utils/logger";

// Интерфейс для колонки (mode_question)
interface ModeQuestion {
  id: number;
  report_id: number;
  short_name: string;
  question_text: string;
  answer_type?: string;
  answer_format?: string | null;
  calc_type?: string | null;
  column_index: number;
}

interface CreateColumnPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: {
    name: string;
    index: number;
    reportId?: number;
    question: string | null;
    context: string | null;
    answer_format: string;
    answer_type: string;
    answer_options?: string[] | null;
    variant_colors?: Record<string, string> | null;
    calc_type?: string;
    is_active?: boolean;
    data: {
      frontend: {
        css: {
          width: number;
          fixed: boolean;
          filled: boolean;
          inversion: boolean;
        };
      };
    };
  }) => void;
  existingIndexes: number[]; // Убираем опциональность
  editingData?: {
    name: string;
    index: number;
    question: string;
    context?: string;
    answer_format?: string | null;
    answer_type?: string;
    answer_options?: string[];
    coloring_enabled?: boolean;
    variant_colors?: Record<string, string>;
    range_min?: number;
    range_max?: number;
    calc_type?: string | null; // Добавляем поле calc_type
    data?: {
      frontend?: {
        css?: {
          width?: number;
          fixed?: boolean;
          filled?: boolean;
          inversion?: boolean;
        };
      };
    };
  } | null; // Добавляем обратно поддержку редактирования (поля range остаются для обратной совместимости)
  reportId?: number; // Добавляем reportId для API запросов
  creationContext?: {
    targetColumnId: string | null;
    direction: "left" | "right" | null;
    targetIndex: number | null;
  }; // Добавляем контекст создания
  existingColumns?: ModeQuestion[]; // Уже загруженные колонки для валидации (опционально)
}

const CreateColumnPanel: React.FC<CreateColumnPanelProps> = ({
  isOpen,
  onClose,
  onConfirm,
  existingIndexes,
  editingData,
  creationContext,
  reportId,
  existingColumns,
}) => {
  const { userData } = useAuth();
  const isAdmin = userData?.is_admin === true;

  const [columnName, setColumnName] = useState<string>("");
  const [question, setQuestion] = useState<string>("");
  const [context, setContext] = useState<string>("");
  const [selectedAnswerFormat, setSelectedAnswerFormat] = useState<string>("");
  const [manualAnswerFormat, setManualAnswerFormat] = useState<string>("");

  // Состояния для диапазона чисел
  const [rangeMin, setRangeMin] = useState<number | undefined>(undefined);
  const [rangeMax, setRangeMax] = useState<number | undefined>(undefined);

  // Состояния для вариантов ответов
  const [answerVariants, setAnswerVariants] = useState<string[]>(["Да", "Нет"]);
  const [editingVariantIndex, setEditingVariantIndex] = useState<number | null>(null);
  const [editingVariantValue, setEditingVariantValue] = useState<string>("");

  // Состояния для раскраски по условию
  const [variantColors, setVariantColors] = useState<Record<string, string>>({
    Да: "#C1DC5B",
    Нет: "#DC6A5B",
  });

  // Состояния для CSS параметров
  const [, setCssWidth] = useState<number>(220);
  const [cssFixed, setCssFixed] = useState<boolean>(false);
  const [cssFilled, setCssFilled] = useState<boolean>(false);
  const [cssInversion, setCssInversion] = useState<boolean>(false);

  // Состояние для типа списка (добавлено для списков)
  const [listType, setListType] = useState<"numbered_list" | "unordered_list">(
    "numbered_list"
  );

  // Состояния для кастомного color picker
  const [isColorPickerOpen, setIsColorPickerOpen] = useState<boolean>(false);
  const [colorPickerPosition, setColorPickerPosition] = useState<{
    x: number;
    y: number;
  }>({ x: 0, y: 0 });
  const [currentColorVariant, setCurrentColorVariant] = useState<string>("");

  // Состояние для дропдауна формата ответа
  const [isAnswerFormatDropdownOpen, setIsAnswerFormatDropdownOpen] =
    useState<boolean>(false);
  const answerFormatDropdownRef = useRef<HTMLDivElement>(null);

  // Состояние для определения типа колонки (AI или системная)
  const [isSystemColumn, setIsSystemColumn] = useState<boolean>(false);

  // Состояния для формулы
  const [formula, setFormula] = useState<string>("");
  const [availableColumns, setAvailableColumns] = useState<ModeQuestion[]>([]);
  const [isLoadingColumns, setIsLoadingColumns] = useState<boolean>(false);
  
  // Состояние для всех колонок отчета (для валидации названия)
  const [allReportColumns, setAllReportColumns] = useState<ModeQuestion[]>([]);
  
  // Состояние для ошибки валидации названия столбца
  const [columnNameError, setColumnNameError] = useState<string>("");
  const [showAutocomplete, setShowAutocomplete] = useState<boolean>(false);
  const [cursorPosition, setCursorPosition] = useState<number>(0);
  const [autocompleteFilter, setAutocompleteFilter] = useState<string>("");
  const [selectedAutocompleteIndex, setSelectedAutocompleteIndex] = useState<number>(0);
  const [formulaType, setFormulaType] = useState<"integer" | "percent" | null>(null);
  const [formulaErrors, setFormulaErrors] = useState<string[]>([]);
  const [showFormulaTest, setShowFormulaTest] = useState<boolean>(false);
  const [testValues, setTestValues] = useState<Record<string, number>>({});

  const modalRef = useRef<HTMLDivElement>(null);
  const formulaTextareaRef = useRef<HTMLTextAreaElement>(null);
  const questionTextareaRef = useRef<HTMLTextAreaElement>(null);
  const autocompleteItemRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Опции для дропдауна формата ответа
  const answerFormatOptions = [
    { label: "Текст", value: "text" },
    { label: "Процент", value: "percentage" },
    { label: "Варианты ответа", value: "answer_variant" },
    { label: "Число", value: "number" },
    { label: "Список", value: "list" },
    { label: "Формула", value: "formula" },
    { label: "Задать самому", value: "set_manually" },
  ];

  // Функция для маппинга формата ответа в answer_type
  const getAnswerType = (format: string): string => {
    switch (format) {
      case "text":
        return "string";
      case "percentage":
        return "percent";
      case "number":
        return "integer";
      case "list":
        return "list_of_values";
      case "answer_variant":
        return "multiple_choice";
      case "formula":
        // Для формулы answer_type определяется отдельно на основе типов колонок в формуле
        // Здесь возвращаем дефолтное значение, но это не должно использоваться для формулы
        return "integer";
      case "set_manually":
        return "string";
      default:
        return "string"; // дефолтное значение
    }
  };

  // Функция для определения ширины колонки на основе типа ответа
  const getColumnWidth = (answerType: string): number => {
    if (answerType === "percent" || answerType === "integer" || answerType === "date") {
      return 120;
    }
    return 220;
  };

  // Обработчик изменения формулы с автокомплитом
  const handleFormulaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    const cursorPos = e.target.selectionStart;
    
    setFormula(newValue);
    setCursorPosition(cursorPos);

    // Валидируем формулу
    validateFormula(newValue);

    // Проверяем, нужно ли показать автокомплит
    // Ищем последнюю открывающую скобку перед курсором без закрывающей
    const textBeforeCursor = newValue.substring(0, cursorPos);
    const lastOpenBracket = textBeforeCursor.lastIndexOf('[');
    const lastCloseBracket = textBeforeCursor.lastIndexOf(']');

    if (lastOpenBracket > lastCloseBracket && lastOpenBracket !== -1) {
      // Есть открытая скобка без закрытия - показываем автокомплит
      // Извлекаем текст после [ для фильтрации
      const filterText = textBeforeCursor.substring(lastOpenBracket + 1);
      setAutocompleteFilter(filterText);
      setShowAutocomplete(true);
      setSelectedAutocompleteIndex(0); // Сбрасываем выбранный индекс
    } else {
      setShowAutocomplete(false);
      setAutocompleteFilter("");
      setSelectedAutocompleteIndex(0);
    }
  };

  // Функция извлечения колонок из формулы
  const extractColumnsFromFormula = (formulaText: string): string[] => {
    const columnRegex = /\[([^\]]+)\]/g;
    const matches = [];
    let match;
    
    while ((match = columnRegex.exec(formulaText)) !== null) {
      matches.push(match[1]);
    }
    
    return matches;
  };

  // Функция преобразования формулы: заменяет [short_name] на {{id}}
  const convertFormulaToQuestionText = (formulaText: string): string => {
    let result = formulaText;
    
    // Извлекаем все названия колонок из формулы
    const columnNames = extractColumnsFromFormula(formulaText);
    
    // Заменяем каждое [short_name] на {{id}}
    columnNames.forEach(columnName => {
      const column = availableColumns.find(col => col.short_name === columnName);
      if (column) {
        // Экранируем специальные символы в названии колонки для регулярного выражения
        const escapedName = columnName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // Заменяем [short_name] на {{id}}
        result = result.replace(
          new RegExp(`\\[${escapedName}\\]`, 'g'),
          `{{${column.id}}}`
        );
      }
    });
    
    return result;
  };

  // Функция обратного преобразования формулы: заменяет {{id}} на [short_name]
  const convertQuestionTextToFormula = (questionText: string): string => {
    let result = questionText;
    
    // Используем allReportColumns для поиска колонок по ID, так как нам нужны все колонки,
    // а не только с типами integer и percent (для преобразования question_text в формулу)
    const columnsToSearch = allReportColumns.length > 0 ? allReportColumns : availableColumns;
    
    // Извлекаем все ID колонок из формулы в формате {{id}} (приоритетный формат)
    const doubleBraceRegex = /\{\{(\d+)\}\}/g;
    const matches: Array<{ id: number; isDoubleBrace: boolean }> = [];
    let match;
    
    // Сначала ищем {{id}}
    while ((match = doubleBraceRegex.exec(questionText)) !== null) {
      const id = parseInt(match[1], 10);
      matches.push({ id, isDoubleBrace: true });
    }
    
    // Если не найдено {{id}}, ищем {id} для обратной совместимости
    if (matches.length === 0) {
      const singleBraceRegex = /\{(\d+)\}/g;
      while ((match = singleBraceRegex.exec(questionText)) !== null) {
        const id = parseInt(match[1], 10);
        matches.push({ id, isDoubleBrace: false });
      }
    }
    
    // Заменяем каждое {{id}} или {id} на [short_name]
    matches.forEach(({ id, isDoubleBrace }) => {
      const column = columnsToSearch.find(col => col.id === id);
      if (column) {
        // Заменяем {{id}} или {id} на [short_name]
        if (isDoubleBrace) {
          result = result.replace(new RegExp(`\\{\\{${id}\\}\\}`, 'g'), `[${column.short_name}]`);
        } else {
          result = result.replace(new RegExp(`\\{${id}\\}`, 'g'), `[${column.short_name}]`);
        }
      } else {
        // Если колонка не найдена, заменяем на ошибку
        if (isDoubleBrace) {
          result = result.replace(new RegExp(`\\{\\{${id}\\}\\}`, 'g'), `[Колонка не найдена]`);
        } else {
          result = result.replace(new RegExp(`\\{${id}\\}`, 'g'), `[Колонка не найдена]`);
        }
      }
    });
    
    return result;
  };

  // Функция валидации формулы
  const validateFormula = (formulaText: string) => {
    const errors: string[] = [];
    
    if (!formulaText.trim()) {
      // Сбрасываем тип формулы, если формула пустая
      setFormulaType(null);
      setFormulaErrors(errors);
      return errors;
    }

    // Извлекаем все колонки из формулы
    const columnNames = extractColumnsFromFormula(formulaText);
    
    if (columnNames.length === 0) {
      // Сбрасываем тип формулы, если нет колонок
      setFormulaType(null);
      errors.push("Формула должна содержать хотя бы одну колонку в формате [Название]");
      setFormulaErrors(errors);
      return errors;
    }

    // Проверяем существование колонок
    const existingColumnNames = availableColumns.map(col => col.short_name);
    const nonExistentColumns = columnNames.filter(name => 
      name !== "Колонка не найдена" && !existingColumnNames.includes(name)
    );
    
    // Проверяем наличие "Колонка не найдена" в формуле
    const hasNotFoundColumns = columnNames.includes("Колонка не найдена");
    
    if (hasNotFoundColumns) {
      errors.push("В формуле есть колонки, которые не найдены");
    }
    
    if (nonExistentColumns.length > 0) {
      errors.push(`Колонки не найдены: ${nonExistentColumns.join(", ")}`);
    }

    // Проверяем типы колонок
    const usedColumns = availableColumns.filter(col => columnNames.includes(col.short_name));
    const types = [...new Set(usedColumns.map(col => col.answer_type))];
    
    if (types.length > 1) {
      // Сбрасываем тип формулы, если типы не совпадают
      setFormulaType(null);
      errors.push("Все колонки в формуле должны быть одного типа (только числа или только проценты)");
    } else if (types.length === 1) {
      // Устанавливаем тип только если найден один тип
      setFormulaType(types[0] as "integer" | "percent");
    } else {
      // Сбрасываем тип формулы, если не найдено ни одной колонки с типом
      setFormulaType(null);
    }

    // Проверка синтаксиса скобок
    let openBrackets = 0;
    let openSquareBrackets = 0;
    
    for (const char of formulaText) {
      if (char === '(') openBrackets++;
      if (char === ')') openBrackets--;
      if (char === '[') openSquareBrackets++;
      if (char === ']') openSquareBrackets--;
      
      if (openBrackets < 0 || openSquareBrackets < 0) {
        errors.push("Несоответствие скобок в формуле");
        break;
      }
    }
    
    if (openBrackets !== 0) {
      errors.push("Не закрыты круглые скобки ()");
    }
    if (openSquareBrackets !== 0) {
      errors.push("Не закрыты квадратные скобки []");
    }

    setFormulaErrors(errors);
    return errors;
  };

  // Функция фильтрации колонок для автокомплита (с учетом типа формулы)
  const getFilteredColumns = () => {
    let columns = availableColumns;
    
    // Фильтруем по типу формулы если он уже определен
    if (formulaType) {
      columns = columns.filter(col => col.answer_type === formulaType);
    }
    
    // Фильтруем по введенному тексту
    if (!autocompleteFilter) {
      return columns;
    }
    
    const filterLower = autocompleteFilter.toLowerCase();
    return columns.filter(column => 
      column.short_name.toLowerCase().includes(filterLower)
    );
  };

  // Функция вставки колонки из автокомплита
  const insertColumnFromAutocomplete = (columnName: string) => {
    if (!formulaTextareaRef.current) return;

    const textarea = formulaTextareaRef.current;
    const cursorPos = cursorPosition;
    const textBeforeCursor = formula.substring(0, cursorPos);
    const textAfterCursor = formula.substring(cursorPos);
    
    // Находим последнюю открывающую скобку
    const lastOpenBracket = textBeforeCursor.lastIndexOf('[');
    
    if (lastOpenBracket !== -1) {
      // Заменяем текст от [ до курсора на [columnName]
      const newFormula = 
        formula.substring(0, lastOpenBracket) + 
        `[${columnName}]` + 
        textAfterCursor;
      
      setFormula(newFormula);
      setShowAutocomplete(false);
      setAutocompleteFilter("");
      setSelectedAutocompleteIndex(0);
      
      // Валидируем новую формулу сразу
      validateFormula(newFormula);
      
      // Устанавливаем курсор после вставленного текста
      setTimeout(() => {
        const newCursorPos = lastOpenBracket + columnName.length + 2;
        textarea.focus();
        textarea.setSelectionRange(newCursorPos, newCursorPos);
      }, 0);
    }
  };

  // Обработчик клавиш для автокомплита
  const handleFormulaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showAutocomplete) return;

    const filteredColumns = getFilteredColumns();
    if (filteredColumns.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedAutocompleteIndex(prev => 
          prev < filteredColumns.length - 1 ? prev + 1 : 0
        );
        break;
      
      case 'ArrowUp':
        e.preventDefault();
        setSelectedAutocompleteIndex(prev => 
          prev > 0 ? prev - 1 : filteredColumns.length - 1
        );
        break;
      
      case 'Enter':
      case 'Tab':
        e.preventDefault();
        if (filteredColumns[selectedAutocompleteIndex]) {
          insertColumnFromAutocomplete(filteredColumns[selectedAutocompleteIndex].short_name);
        }
        break;
      
      case 'Escape':
        e.preventDefault();
        setShowAutocomplete(false);
        setAutocompleteFilter("");
        setSelectedAutocompleteIndex(0);
        break;
    }
  };

  // Функция для загрузки всех колонок отчета (для валидации названия)
  const fetchAllReportColumns = async (reportIdParam: number) => {
    try {
      const data = await getFromApi<{ items?: ModeQuestion[] }>(
        `/mode_questions?report_ids=${reportIdParam}&is_active=true&limit=1000&offset=0`
      );
      const columns: ModeQuestion[] = data.items || [];
      setAllReportColumns(columns);
    } catch (error) {
      logger.error("[CreateColumnPanel] Ошибка при загрузке всех колонок:", error);
    }
  };

  // Функция для загрузки колонок отчета
  const fetchReportColumns = async (reportIdParam: number) => {
    setIsLoadingColumns(true);
    try {
      const data = await getFromApi<{ items?: ModeQuestion[] }>(
        `/mode_questions?report_ids=${reportIdParam}&answer_types=integer,percent&is_active=true&limit=100&offset=0`
      );
      const columns: ModeQuestion[] = data.items || [];

      // Фильтруем колонки - оставляем только с integer и percent
      const filteredColumns = columns.filter(
        (col) => col.answer_type === "integer" || col.answer_type === "percent"
      );

      setAvailableColumns(filteredColumns);
    } catch (error) {
      logger.error("[ColumnCreationModal] Ошибка при загрузке колонок:", error);
    } finally {
      setIsLoadingColumns(false);
    }
  };

  // Функция для подсветки синтаксиса формулы
  const highlightFormula = (formulaText: string) => {
    if (!formulaText) return null;

    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    const columnRegex = /\[([^\]]+)\]/g;
    let match;

    while ((match = columnRegex.exec(formulaText)) !== null) {
      const columnName = match[1];
      const matchStart = match.index;
      const matchEnd = match.index + match[0].length;

      // Добавляем текст до колонки
      if (matchStart > lastIndex) {
        const textBefore = formulaText.substring(lastIndex, matchStart);
        parts.push(
          <span key={`text-${lastIndex}`} className="text-[#415170]">
            {textBefore}
          </span>
        );
      }

      // Проверяем существование колонки
      const isNotFoundPlaceholder = columnName === "Колонка не найдена";
      const column = availableColumns.find(col => col.short_name === columnName);
      const isValid = !!column && !isNotFoundPlaceholder;
      const isWrongType = column && formulaType && column.answer_type !== formulaType;

      // Подсвечиваем колонку
      parts.push(
        <span
          key={`column-${matchStart}`}
          className={`font-medium ${
            isNotFoundPlaceholder || isWrongType
              ? 'text-[#FF4B55] bg-[#FFE5E5]'
              : isValid
              ? 'text-[#0177FB] bg-[#EFF6FF]'
              : 'text-[#FF4B55] bg-[#FFE5E5] line-through'
          } px-[2px] rounded-[2px]`}
          title={
            isNotFoundPlaceholder
              ? 'Колонка не найдена'
              : isWrongType
              ? `Несовместимый тип: ожидается ${formulaType === 'integer' ? 'число' : 'процент'}`
              : !isValid
              ? 'Колонка не найдена'
              : column.answer_type === 'integer' ? 'Число' : 'Процент'
          }
        >
          [{columnName}]
        </span>
      );

      lastIndex = matchEnd;
    }

    // Добавляем оставшийся текст
    if (lastIndex < formulaText.length) {
      parts.push(
        <span key={`text-${lastIndex}`} className="text-[#415170]">
          {formulaText.substring(lastIndex)}
        </span>
      );
    }

    return <>{parts}</>;
  };

  // Функция для тестирования формулы
  const testFormula = (): string => {
    try {
      let testFormula = formula;
      
      // Заменяем все колонки на их тестовые значения
      const columnNames = extractColumnsFromFormula(formula);
      
      for (const columnName of columnNames) {
        const value = testValues[columnName];
        if (value === undefined || value === null) {
          return "Не все значения заданы";
        }
        
        // Экранируем специальные символы в названии колонки для регулярного выражения
        const escapedName = columnName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        testFormula = testFormula.replace(
          new RegExp(`\\[${escapedName}\\]`, 'g'),
          value.toString()
        );
      }
      
      // Вычисляем результат
      // eslint-disable-next-line no-eval
      const result = eval(testFormula);
      
      if (isNaN(result) || !isFinite(result)) {
        return "Ошибка в вычислениях";
      }
      
      // Форматируем результат в зависимости от типа
      if (formulaType === "percent") {
        return `${result.toFixed(2)}%`;
      } else {
        return result.toFixed(2);
      }
    } catch (error) {
      return `Ошибка: ${error instanceof Error ? error.message : 'Неизвестная ошибка'}`;
    }
  };

  // Функция инициализации тестовых значений
  const initializeTestValues = () => {
    const columnNames = extractColumnsFromFormula(formula);
    const newTestValues: Record<string, number> = {};
    
    columnNames.forEach(name => {
      if (testValues[name] === undefined) {
        newTestValues[name] = 0;
      } else {
        newTestValues[name] = testValues[name];
      }
    });
    
    setTestValues(newTestValues);
  };

  // Функция для генерации следующего доступного индекса
  const getNextAvailableIndex = () => {
    // Если есть контекст создания, используем его
    if (
      creationContext &&
      creationContext.targetIndex !== null &&
      creationContext.direction
    ) {
      if (creationContext.direction === "left") {
        // При создании слева используем индекс целевой колонки
        return creationContext.targetIndex;
      } else if (creationContext.direction === "right") {
        // При создании справа используем индекс после целевой колонки
        return creationContext.targetIndex + 1;
      }
    }

    // Иначе используем стандартную логику
    if (existingIndexes.length === 0) return 1;
    return Math.max(...existingIndexes) + 1;
  };

  // Закрытие модального окна при клике вне его области
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        modalRef.current &&
        !modalRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  // Закрытие дропдауна формата ответа при клике вне его области
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Проверяем, что клик не по кнопке дропдауна и не по самому дропдауну
      const target = event.target as Node;
      const isDropdownButton =
        answerFormatDropdownRef.current?.contains(target);
      const isDropdownContent = document
        .querySelector("[data-answer-format-dropdown]")
        ?.contains(target);

      if (!isDropdownButton && !isDropdownContent) {
        setIsAnswerFormatDropdownOpen(false);
      }
    };

    if (isAnswerFormatDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isAnswerFormatDropdownOpen]);

  // Загрузка режима из localStorage при открытии модалки (только для админов)
  useEffect(() => {
    if (isOpen) {
    }
  }, [isOpen]);

  // Загрузка всех колонок для валидации названия при открытии панели
  // Используем переданные existingColumns, если они есть, иначе загружаем
  useEffect(() => {
    if (isOpen) {
      if (existingColumns && existingColumns.length > 0) {
        // Используем переданные колонки
        setAllReportColumns(existingColumns);
      } else if (reportId) {
        // Загружаем колонки только если они не переданы
        fetchAllReportColumns(reportId);
      }
    }
  }, [isOpen, reportId, existingColumns]);

  // Перепроверка валидации при изменении колонок или названия
  useEffect(() => {
    if (columnName.trim() && allReportColumns.length > 0) {
      const trimmedValue = columnName.trim();
      const existingColumn = allReportColumns.find(
        (col) => col.short_name === trimmedValue
      );
      
      if (existingColumn) {
        // Исключаем текущую редактируемую колонку из проверки
        if (!editingData || editingData.name !== trimmedValue) {
          setColumnNameError("Столбец с таким названием уже существует");
        } else {
          setColumnNameError("");
        }
      } else {
        setColumnNameError("");
      }
    } else {
      setColumnNameError("");
    }
  }, [allReportColumns, columnName, editingData]);

  // Загрузка колонок при открытии модалки и выборе формата "Формула"
  useEffect(() => {
    if (isOpen && reportId && selectedAnswerFormat === "formula") {
      fetchReportColumns(reportId);
    }
  }, [isOpen, reportId, selectedAnswerFormat]);

  // Преобразование формулы из question_text в формат с названиями после загрузки колонок
  useEffect(() => {
    if (
      isOpen &&
      editingData &&
      selectedAnswerFormat === "formula" &&
      availableColumns.length > 0 &&
      editingData.question &&
      editingData.answer_format === "formula"
    ) {
      // Если колонки загружены и есть question_text - делаем обратный маппинг
      // Проверяем, что формула еще не была преобразована (не содержит [Колонка не найдена] или названия колонок)
      const currentFormula = formula || "";
      const questionText = editingData.question;
      
      // Если в текущей формуле нет названий колонок, значит нужно преобразовать
      const hasColumnNames = /\[([^\]]+)\]/g.test(currentFormula);
      
      if (!hasColumnNames && questionText) {
        const formulaWithNames = convertQuestionTextToFormula(questionText);
        setFormula(formulaWithNames);
        // Валидируем формулу после загрузки
        validateFormula(formulaWithNames);
      }
    }
  }, [isOpen, editingData, selectedAnswerFormat, availableColumns.length]);

  // Закрытие автокомплита при клике вне его или потере фокуса
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        formulaTextareaRef.current &&
        !formulaTextareaRef.current.contains(event.target as Node)
      ) {
        setShowAutocomplete(false);
      }
    };

    if (showAutocomplete) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showAutocomplete]);

  // Автоскроллинг к выбранному элементу в автокомплите
  useEffect(() => {
    if (showAutocomplete && selectedAutocompleteIndex >= 0) {
      const selectedElement = autocompleteItemRefs.current[selectedAutocompleteIndex];
      if (selectedElement) {
        selectedElement.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }
    }
  }, [selectedAutocompleteIndex, showAutocomplete]);

  // Автоматическое изменение высоты textarea для "Вопрос к ИИ"
  useEffect(() => {
    if (questionTextareaRef.current && !isSystemColumn) {
      const textarea = questionTextareaRef.current;
      // Сбрасываем высоту для корректного расчета
      textarea.style.height = 'auto';
      
      // Вычисляем высоту для 2 строк (минимальная)
      const lineHeight = 12; // text-[12px] с leading-[100%]
      const padding = 30; // py-[15px] = 15px сверху + 15px снизу
      const minHeight = lineHeight * 2 + padding;
      const maxHeight = lineHeight * 3 + padding; // Максимум 3 строки
      
      // Устанавливаем высоту в зависимости от содержимого
      const scrollHeight = textarea.scrollHeight;
      if (scrollHeight <= minHeight) {
        textarea.style.height = `${minHeight}px`;
      } else if (scrollHeight <= maxHeight) {
        textarea.style.height = `${scrollHeight}px`;
      } else {
        textarea.style.height = `${maxHeight}px`;
      }
    }
  }, [question, isSystemColumn, isOpen]);

  // Инициализация формы при редактировании
  useEffect(() => {
    if (isOpen && editingData) {
      setColumnName(editingData.name || "");
      setColumnNameError("");
      setQuestion(editingData.question || "");
      setContext(editingData.context || "");

      // Определяем тип колонки на основе calc_type
      const calcType = editingData.calc_type;
      
      // Специальная обработка для формулы - проверяем calc_type в первую очередь
      if (calcType === "formula") {
        // Колонка с формулой не является системной
        setIsSystemColumn(false);
        setSelectedAnswerFormat("formula");
        // Устанавливаем formulaType из answer_type при редактировании
        if (editingData.answer_type === "integer" || editingData.answer_type === "percent") {
          setFormulaType(editingData.answer_type as "integer" | "percent");
        }
        // Формула будет преобразована после загрузки колонок в отдельном useEffect
      } else {
        // Для остальных колонок определяем системность
        setIsSystemColumn(calcType !== null && calcType !== "ai");
        
        // Парсим answer_format для извлечения диапазона чисел
        const answerFormat = editingData.answer_format || "";
        
        // Проверяем answer_format для обратной совместимости
        if (answerFormat === "formula") {
          setIsSystemColumn(false);
          setSelectedAnswerFormat("formula");
          // Устанавливаем formulaType из answer_type при редактировании
          if (editingData.answer_type === "integer" || editingData.answer_type === "percent") {
            setFormulaType(editingData.answer_type as "integer" | "percent");
          }
          // Формула будет преобразована после загрузки колонок в отдельном useEffect
        } else {
          // Улучшенный regex для парсинга числового диапазона
          // Поддерживает как целые числа, так и десятичные числа (включая отрицательные)
          const numberRangeMatch = answerFormat.match(
          /^number from (-?\d+(?:\.\d+)?) to (-?\d+(?:\.\d+)?)$/
        );

        if (numberRangeMatch) {
          setSelectedAnswerFormat("number");
          setRangeMin(Number(numberRangeMatch[1]));
          setRangeMax(Number(numberRangeMatch[2]));
        } else {
          // Проверяем, если формат списка - устанавливаем соответствующий тип
          if (
            answerFormat === "numbered_list" ||
            answerFormat === "unordered_list"
          ) {
            setSelectedAnswerFormat("list");
            setListType(answerFormat as "numbered_list" | "unordered_list");
          } else {
            setSelectedAnswerFormat(answerFormat);
          }
          // Используем существующие поля range_min и range_max для обратной совместимости
          setRangeMin(editingData.range_min);
          setRangeMax(editingData.range_max);
        }

        // Устанавливаем selectedAnswerFormat на основе answer_type для корректного отображения в UI
        if (editingData.answer_type) {
          // Если answer_type задан, определяем соответствующий формат для UI
          switch (editingData.answer_type) {
            case "string":
              setSelectedAnswerFormat("text");
              break;
            case "percent":
              setSelectedAnswerFormat("percentage");
              break;
            case "integer":
            case "number":
              setSelectedAnswerFormat("number");
              break;
            case "list_of_values":
              setSelectedAnswerFormat("list");
              break;
            case "multiple_choice":
              setSelectedAnswerFormat("answer_variant");
              break;
            default:
              // Не устанавливаем "formula" здесь, так как он уже обработан выше
              if (answerFormat !== "formula") {
                setSelectedAnswerFormat("text");
              }
          }
        } else {
          // Если answer_type не задан, определяем его на основе answer_format
          if (numberRangeMatch) {
            setSelectedAnswerFormat("number");
          } else if (
            answerFormat === "numbered_list" ||
            answerFormat === "unordered_list"
          ) {
            setSelectedAnswerFormat("list");
          } else if (answerFormat === "percentage") {
            setSelectedAnswerFormat("percentage");
          } else if (answerFormat === "answer_variant") {
            setSelectedAnswerFormat("answer_variant");
          } else if (answerFormat === "text") {
            setSelectedAnswerFormat("text");
          } else if (answerFormat && answerFormat !== "set_manually") {
            // Если answer_format не является стандартным форматом, это "Задать самому"
            setSelectedAnswerFormat("set_manually");
            setManualAnswerFormat(answerFormat);
          }
        }
        }
      }

      // Загружаем формулу из question_text если она есть
      // Формула будет преобразована после загрузки колонок в отдельном useEffect

      if (editingData.answer_options && editingData.answer_options.length > 0) {
        setAnswerVariants(editingData.answer_options);
      } else {
        setAnswerVariants(["Да", "Нет"]);
      }

      
      if (
        editingData.variant_colors &&
        Object.keys(editingData.variant_colors).length > 0
      ) {
        setVariantColors(editingData.variant_colors);
      } else {
        setVariantColors({ Да: "#C1DC5B", Нет: "#DC6A5B" });
      }

      // Инициализация CSS параметров при редактировании
      if (editingData.data?.frontend?.css) {
        setCssWidth(editingData.data.frontend.css.width || 220);
        setCssFixed(editingData.data.frontend.css.fixed || false);
        setCssFilled(editingData.data.frontend.css.filled || false);
        setCssInversion(editingData.data.frontend.css.inversion || false);
    } else {
      // Дефолтные значения
      setCssWidth(220);
      setCssFixed(false);
      setCssFilled(false);
      setCssInversion(false);
    }

    } else if (!editingData) {
      // Сброс формы при создании новой колонки
      setColumnName("");
      setColumnNameError("");
      setQuestion("");
      setContext("");
      setSelectedAnswerFormat(""); // Temporarily removed default "character_count"
      setRangeMin(undefined);
      setRangeMax(undefined);
      setAnswerVariants(["Да", "Нет"]);
      setVariantColors({ Да: "#C1DC5B", Нет: "#DC6A5B" });

      // Сброс CSS параметров
      setCssWidth(220);
      setCssFixed(false);
      setCssFilled(false);
      setCssInversion(false);

      // Сброс типа списка
      setListType("numbered_list");

      // Сброс типа колонки (новые колонки всегда AI)
      setIsSystemColumn(false);

      // Сброс формулы
      setFormula("");
      setShowAutocomplete(false);
      setAutocompleteFilter("");
      setSelectedAutocompleteIndex(0);
      setFormulaType(null);
      setFormulaErrors([]);
      setShowFormulaTest(false);
      setTestValues({});

      // Сброс формата "Задать самому"
      setManualAnswerFormat("");
    }
  }, [isOpen, editingData]);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    // Для системных колонок проверяем только название
    if (isSystemColumn) {
      if (!columnName.trim()) {
        return;
      }
    } else {
      // Для AI колонок проверяем название
      if (!columnName.trim()) {
        return;
      }

      // Для всех AI колонок кроме формулы проверяем вопрос
      if (selectedAnswerFormat !== "formula" && !question.trim()) {
        return;
      }

      // Валидация для числового формата
      if (selectedAnswerFormat === "number") {
        const hasMin = rangeMin !== undefined && rangeMin !== null;
        const hasMax = rangeMax !== undefined && rangeMax !== null;

        // Проверяем, что либо оба поля заполнены, либо оба пустые
        if (hasMin !== hasMax) {
          // Можно добавить toast уведомление об ошибке
          logger.error(
            "Для числового формата нужно заполнить либо оба поля диапазона, либо оставить оба пустыми"
          );
          return;
        }
      }

      // Валидация для формата "Задать самому"
      if (selectedAnswerFormat === "set_manually") {
        if (!manualAnswerFormat.trim()) {
          logger.error("Для формата 'Задать самому' нужно указать формат ответа");
          return;
        }
      }
    }

    let finalAnswerFormat = selectedAnswerFormat;

    // Если выбран числовой формат и заданы границы диапазона
    if (
      selectedAnswerFormat === "number" &&
      rangeMin !== undefined &&
      rangeMax !== undefined
    ) {
      finalAnswerFormat = `number from ${rangeMin} to ${rangeMax}`;
    }

    // Если выбран формат списка - используем конкретный тип
    if (selectedAnswerFormat === "list") {
      finalAnswerFormat = listType;
    }

    // Если выбран формат "Задать самому" - используем значение из инпута
    if (selectedAnswerFormat === "set_manually") {
      finalAnswerFormat = manualAnswerFormat.trim();
    }

    // Используем finalAnswerFormat для отправки (он уже правильно сформирован выше)
    const finalAnswerFormatForSubmit = finalAnswerFormat;

    // Специальная обработка для формулы
    if (!isSystemColumn && selectedAnswerFormat === "formula") {
      // Для формулы используем тип из formulaType (должен быть установлен после валидации)
      const formulaAnswerType = formulaType || "integer"; // Дефолтное значение на случай ошибки
      
      // Преобразуем формулу: заменяем [short_name] на {{id}}
      const questionTextWithIds = convertFormulaToQuestionText(formula.trim());
      
      const submitData = {
        name: columnName.trim(),
        index: editingData ? editingData.index : getNextAvailableIndex(),
        reportId: reportId,
        question: questionTextWithIds, // Преобразованная формула с ID колонок
        context: "",
        answer_format: "formula",
        answer_type: formulaAnswerType,
        answer_options: null,
        variant_colors: null,
        calc_type: "formula",
        is_active: true,
        data: {
          frontend: {
            css: {
              width: getColumnWidth(formulaAnswerType),
              fixed: cssFixed,
              filled: cssFilled,
              inversion: cssInversion,
            },
          },
        },
      };

      try {
        onConfirm(submitData);

        // Сброс формы только если это не редактирование
        if (!editingData) {
          setColumnName("");
          setColumnNameError("");
          setQuestion("");
          setContext("");
          setSelectedAnswerFormat("");
          setRangeMin(undefined);
          setRangeMax(undefined);
          setAnswerVariants(["Да", "Нет"]);
              setVariantColors({ Да: "#C1DC5B", Нет: "#DC6A5B" });

          // Сброс CSS параметров
          setCssWidth(220);
          setCssFixed(false);
          setCssFilled(false);
          setCssInversion(false);

          // Сброс типа списка
          setListType("numbered_list");

          // Сброс формулы
          setFormula("");
          setShowAutocomplete(false);
          setAutocompleteFilter("");
          setSelectedAutocompleteIndex(0);
          setFormulaType(null);
          setFormulaErrors([]);
          setShowFormulaTest(false);
          setTestValues({});

          // Сброс формата "Задать самому"
          setManualAnswerFormat("");
        }
      } catch (error) {
        logger.error("Ошибка при создании формулы:", error);
      }
      return;
    }

    // Определяем answer_type для вычисления ширины (для остальных форматов)
    const answerType = isSystemColumn
      ? (editingData?.answer_type || "string")
      : getAnswerType(selectedAnswerFormat);

    const submitData = {
      name: columnName.trim(),
      index: editingData ? editingData.index : getNextAvailableIndex(),
      reportId: reportId, // Добавляем reportId для передачи в родительский компонент
      // Для системных колонок не обновляем question и context
      ...(isSystemColumn
        ? {
            question: editingData?.question || "", // Используем оригинальные значения
            context: editingData?.context || "",
            answer_format: finalAnswerFormatForSubmit, // Используем обновленный формат
            answer_type: answerType,
            calc_type: editingData?.calc_type || undefined, // Сохраняем calc_type для системных колонок
          }
        : {
            question: question.trim(),
            context: context.trim(),
            answer_format: finalAnswerFormatForSubmit, // Используем обновленный формат
            answer_type: answerType,
            calc_type: undefined, // Для AI колонок (не формул) calc_type = undefined
          }),
      data: {
        frontend: {
          css: {
            width: getColumnWidth(answerType),
            fixed: cssFixed,
            filled: cssFilled,
            inversion: cssInversion,
          },
        },
      },
    };

    // Добавляем варианты ответов только если выбран соответствующий формат и это не системная колонка
    if (!isSystemColumn && selectedAnswerFormat === "answer_variant") {
      // Фильтруем пустые варианты
      const filteredVariants = answerVariants.filter(v => v.trim());
      (submitData as any).answer_options = filteredVariants;

      // Добавляем цвета вариантов если они заданы (только для непустых вариантов)
      if (variantColors && Object.keys(variantColors).length > 0) {
        const filteredColors: Record<string, string> = {};
        filteredVariants.forEach(v => {
          if (variantColors[v]) {
            filteredColors[v] = variantColors[v];
          }
        });
        (submitData as any).variant_colors = filteredColors;
      }
    }

    try {
      // Вызываем onConfirm для обработки данных в родительском компоненте
      onConfirm(submitData);

      // Сброс формы только если это не редактирование
      if (!editingData) {
        setColumnName("");
        setColumnNameError("");
        setQuestion("");
        setContext("");
        setSelectedAnswerFormat(""); // Temporarily removed default "character_count"
        setRangeMin(undefined);
        setRangeMax(undefined);
        setAnswerVariants(["Да", "Нет"]);
          setVariantColors({ Да: "#C1DC5B", Нет: "#DC6A5B" });

        // Сброс CSS параметров
        setCssWidth(220);
        setCssFixed(false);
        setCssFilled(false);
        setCssInversion(false);

        // Сброс типа списка
        setListType("numbered_list");

        // Сброс формулы
        setFormula("");
        setShowAutocomplete(false);
        setAutocompleteFilter("");
        setSelectedAutocompleteIndex(0);
        setFormulaType(null);
        setFormulaErrors([]);
        setShowFormulaTest(false);
        setTestValues({});

        // Сброс формата "Задать самому"
        setManualAnswerFormat("");
      }
    } catch (error) {
      logger.error("Ошибка при создании вопроса:", error);
      // Здесь можно добавить показ ошибки пользователю
      // Например, через toast уведомление
    }
  };

  const handleCancel = () => {
    // Сброс формы при отмене
    setColumnName("");
    setColumnNameError("");
    setQuestion("");
    setContext("");
    setSelectedAnswerFormat(""); // Temporarily removed default "character_count"
    setRangeMin(undefined);
    setRangeMax(undefined);
    setAnswerVariants(["Да", "Нет"]);
    setVariantColors({ Да: "#C1DC5B", Нет: "#DC6A5B" });

    // Сброс CSS параметров
    setCssWidth(220);
    setCssFixed(false);
    setCssFilled(false);
    setCssInversion(false);

    // Сброс типа списка
    setListType("numbered_list");

    // Сброс формулы
    setFormula("");
    setShowAutocomplete(false);
    setAutocompleteFilter("");
    setSelectedAutocompleteIndex(0);
    setFormulaType(null);
    setFormulaErrors([]);
    setShowFormulaTest(false);
    setTestValues({});

    // Сброс формата "Задать самому"
    setManualAnswerFormat("");

    onClose();
  };

  // Функция для получения цвета варианта
  const getVariantColor = (variant: string): string => {
    if (variantColors[variant]) {
      return variantColors[variant];
    }
    // Дефолтный цвет для новых вариантов
    return "#B3C4E4";
  };

  // Функция для изменения цвета варианта
  const handleColorChange = (variant: string, color: string) => {
    setVariantColors((prev) => ({
      ...prev,
      [variant]: color,
    }));
  };

  const handleAddVariant = () => {
    // Добавляем пустой вариант и сразу активируем редактирование
    const newIndex = answerVariants.length;
    setAnswerVariants([...answerVariants, ""]);
    setEditingVariantIndex(newIndex);
    setEditingVariantValue("");
  };

  const handleRemoveVariant = (index: number) => {
    const variantToRemove = answerVariants[index];
    setAnswerVariants(answerVariants.filter((_, i) => i !== index));
    // Удаляем цвет для удаленного варианта
    setVariantColors((prev) => {
      const newColors = { ...prev };
      delete newColors[variantToRemove];
      return newColors;
    });
  };

  const handleStartEditVariant = (index: number, value: string) => {
    setEditingVariantIndex(index);
    setEditingVariantValue(value);
  };

  const handleSaveVariant = (index: number) => {
    const trimmedValue = editingVariantValue.trim();
    const oldVariant = answerVariants[index];

    const newVariants = [...answerVariants];
    newVariants[index] = trimmedValue;
    setAnswerVariants(newVariants);

    // Переносим цвет на новое название варианта (только если новое значение не пустое)
    if (trimmedValue && oldVariant !== trimmedValue && oldVariant && variantColors[oldVariant]) {
      setVariantColors((prev) => {
        const newColors = { ...prev };
        newColors[trimmedValue] = newColors[oldVariant];
        delete newColors[oldVariant];
        return newColors;
      });
    }

    setEditingVariantIndex(null);
    setEditingVariantValue("");
  };

  const isFormValid = () => {
    // Проверяем ошибку валидации названия столбца
    if (columnNameError) {
      return false;
    }

    // Для системных колонок проверяем только название
    if (isSystemColumn) {
      return columnName.trim().length > 0;
    }

    // Для AI колонок проверяем название
    if (!columnName.trim()) {
      return false;
    }

    // Специальная валидация для формулы
    if (selectedAnswerFormat === "formula") {
      // Для формулы проверяем только название и саму формулу
      if (!formula.trim()) {
        return false;
      }
      // Проверяем наличие ошибок валидации
      if (formulaErrors.length > 0) {
        return false;
      }
      // Для формулы больше ничего не требуется
      return true;
    }

    // Для всех остальных AI колонок проверяем вопрос
    if (!question.trim()) {
      return false;
    }

    // Проверяем лимит символов для вопроса (только для не-админов)
    if (!isAdmin && question.length > limits.questionText) {
      return false;
    }

    // Проверяем лимит символов для контекста (только для не-админов)
    if (!isAdmin && context.length > limits.context) {
      return false;
    }

    // Проверяем лимит символов для вариантов ответов (только для не-админов)
    if (!isAdmin && (selectedAnswerFormat === "answer_variant" || selectedAnswerFormat === "answer_variant2")) {
      const hasExceededLimit = answerVariants.some(variant => variant.length > limits.answerOption);
      if (hasExceededLimit) {
        return false;
      }
    }

    // Дополнительная валидация для числового формата
    if (selectedAnswerFormat === "number") {
      const hasMin = rangeMin !== undefined && rangeMin !== null;
      const hasMax = rangeMax !== undefined && rangeMax !== null;

      // Проверяем, что либо оба поля заполнены, либо оба пустые
      if (hasMin !== hasMax) {
        return false;
      }
    }

    // Дополнительная валидация для формата "Задать самому"
    if (selectedAnswerFormat === "set_manually") {
      if (!manualAnswerFormat.trim()) {
        return false;
      }
    }

    return true;
  };

  // Проверяем, нужно ли показывать варианты ответов
  const shouldShowAnswerVariants =
    selectedAnswerFormat === "answer_variant" ||
    selectedAnswerFormat === "answer_variant2";

  // Функция для открытия color picker
  const openColorPicker = (variant: string, event: React.MouseEvent) => {
    const rect = (event.target as HTMLElement).getBoundingClientRect();
    const pickerWidth = 280;
    const pickerHeight = 450; // Увеличиваем предполагаемую высота picker'а

    // Вычисляем позицию X (справа от кружка, но не выходим за экран)
    let x = rect.right + 10;
    if (x + pickerWidth > window.innerWidth) {
      x = rect.left - pickerWidth - 10; // Показываем слева от кружка
    }

    // Вычисляем позицию Y (не выходим за экран) - поднимаем выше
    let y = rect.top - 50; // Поднимаем на 50px выше
    if (y + pickerHeight > window.innerHeight) {
      y = window.innerHeight - pickerHeight - 20; // Больше отступ снизу
    }
    if (y < 20) {
      y = 20; // Больше отступ сверху
    }

    setColorPickerPosition({ x, y });
    setCurrentColorVariant(variant);
    setIsColorPickerOpen(true);
  };

  // Функция для применения выбранного цвета (callback для ColorPicker)
  const handleColorPickerApply = (color: string) => {
    if (currentColorVariant) {
      handleColorChange(currentColorVariant, color);
    }
    setIsColorPickerOpen(false);
    setCurrentColorVariant("");
  };

  // Функция для отмены выбора цвета (callback для ColorPicker)
  const handleColorPickerCancel = () => {
    setIsColorPickerOpen(false);
    setCurrentColorVariant("");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0"
    style={{
      zIndex: 999999999,
    }}
    >
      {/* Overlay */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50"
        onClick={handleCancel}
      />
      {/* Панель справа */}
      <div
        ref={modalRef}
        className="fixed right-0 top-0 h-full w-[600px] bg-white shadow-2xl flex flex-col z-50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Заголовок */}
        <div className="gap-[4px] flex items-center px-[10px] py-[10px] bg-[#F3F7FF] border-b border-[#EBEDF1] flex-shrink-0">
        <button
              onClick={handleCancel}
              className="w-[20px] h-[20px] flex items-center justify-center hover:opacity-70 transition-opacity"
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
          <p className="font-['Montserrat'] font-semibold text-[14px] leading-[100%] text-[#415170]">
            {editingData
              ? isSystemColumn
                ? "Редактирование системного столбца"
                : "Редактирование столбца"
              : creationContext && creationContext.direction
              ? `Новый столбец (${
                  creationContext.direction === "left" ? "слева" : "справа"
                })`
              : "Новый столбец"}
          </p>
        </div>

        {/* Содержимое - прокручиваемая область */}
        <div className="flex-1 overflow-y-auto px-[10px] pt-[20px] pb-[20px]">
          {/* Название столбца */}
          <div className="">
            <label className="block font-['Montserrat'] font-regular text-[14px] leading-[100%] text-[#415170] ml-[6px] mb-[4px] font-light">
              Название столбца <span className="text-[#FF4B55]">*</span>
            </label>
            <input
              type="text"
              value={columnName}
              onChange={(e) => {
                const newValue = e.target.value;
                setColumnName(newValue);
                
                // Валидация: проверяем совпадение с существующими колонками
                if (newValue.trim()) {
                  const trimmedValue = newValue.trim();
                  const existingColumn = allReportColumns.find(
                    (col) => col.short_name === trimmedValue
                  );
                  
                  if (existingColumn) {
                    // Исключаем текущую редактируемую колонку из проверки
                    if (!editingData || editingData.name !== trimmedValue) {
                      setColumnNameError("Столбец с таким названием уже существует");
                    } else {
                      setColumnNameError("");
                    }
                  } else {
                    setColumnNameError("");
                  }
                } else {
                  setColumnNameError("");
                }
              }}
              placeholder="Введите название"
              className={`w-full px-[10px] h-[38px] rounded-[8px] bg-[#F6F6F6] text-[#415170] placeholder-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%] font-['Montserrat'] text-[12px] leading-[100%] focus:outline-none transition-colors ${
                columnNameError ? "border border-[#FF4B55]" : "border border-transparent focus:border-[#0177FB]"
              }`}
            />
            {columnNameError && (
              <div className="mt-[4px] text-[12px] text-[#FF4B55] font-['Montserrat']">
                {columnNameError}
              </div>
            )}
          </div>

          {!isSystemColumn && selectedAnswerFormat !== "formula" && (
            <div className="mb-[20px] mt-[20px] h-[1px] bg-[#EBEDF1] w-full"></div>
          )}

          {/* Вопрос - скрываем для системных колонок и для формулы */}
          {!isSystemColumn && selectedAnswerFormat !== "formula" && (
            <div className="mb-[20px]">
              <div className="flex items-center justify-between mb-[4px]">
                <label className="block font-['Montserrat'] font-regular text-[14px] leading-[100%] text-[#415170] ml-[6px] font-light">
                  Вопрос к ИИ <span className="text-[#FF4B55]">*</span>
                </label>
                <span className="text-[11px] font-['Montserrat'] text-[#67758F]">
                  <span className={
                    question.length > limits.questionText 
                      ? (isAdmin ? 'text-[#0177FB]' : 'text-[#FF4B55]')
                      : ''
                  }>
                    {question.length}
                  </span>
                  /{limits.questionText}
                </span>
              </div>
              <textarea
                ref={questionTextareaRef}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Задайте промт"
                rows={2}
                className={`w-full px-[10px] py-[15px] rounded-[8px] bg-[#F6F6F6] text-[#415170] placeholder-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%] font-['Montserrat'] text-[12px] leading-[100%] focus:outline-none transition-colors resize-none overflow-y-auto border ${
                  question.length > limits.questionText 
                    ? (isAdmin 
                        ? 'border-[#FFCD60] focus:border-[#FFCD60]' 
                        : 'border-[#FF4B55] focus:border-[#FF4B55]')
                    : 'border-transparent focus:border-[#0177FB]'
                }`}
              />
              {/* Предупреждение при приближении к лимиту (80%+) или превышении */}
              <WarningBanner
                show={question.length >= limits.questionText * 0.8}
                message={
                  question.length > limits.questionText
                    ? "Превышен лимит символов"
                    : "Приближаетесь к лимиту символов"
                }
                variant={
                  question.length > limits.questionText
                    ? "criticalWarn"
                    : "warn"
                }
              />
            </div>
          )}

          {/* Контекст вопроса - скрываем для системных колонок и для формулы */}
          {!isSystemColumn && selectedAnswerFormat !== "formula" && (
            <div className="">
              <div className="flex items-center justify-between mb-[4px]">
                <label className="block font-['Montserrat'] font-regular text-[14px] leading-[100%] text-[#415170] ml-[6px] font-light">
                  Контекст вопроса
                </label>
                <span className="text-[11px] font-['Montserrat'] text-[#67758F]">
                  <span className={
                    context.length > limits.context 
                      ? (isAdmin ? 'text-[#0177FB]' : 'text-[#FF4B55]')
                      : ''
                  }>
                    {context.length}
                  </span>
                  /{limits.context}
                </span>
              </div>
              <textarea
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="Задайте промт"
                rows={8}
                className={`w-full px-[10px] py-[15px] rounded-[8px] bg-[#F6F6F6] text-[#415170] placeholder-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%] font-['Montserrat'] text-[12px] leading-[100%] focus:outline-none transition-colors resize-y border ${
                  context.length > limits.context 
                    ? (isAdmin 
                        ? 'border-[#FFCD60] focus:border-[#FFCD60]' 
                        : 'border-[#FF4B55] focus:border-[#FF4B55]')
                    : 'border-transparent focus:border-[#0177FB]'
                }`}
              />
              {/* Предупреждение при приближении к лимиту (80%+) или превышении */}
              <WarningBanner
                show={context.length >= limits.context * 0.8}
                message={
                  context.length > limits.context
                    ? "Превышен лимит символов"
                    : "Приближаетесь к лимиту символов"
                }
                variant={
                  context.length > limits.context
                    ? "criticalWarn"
                    : "warn"
                }
              />
            </div>
          )}

          {!isSystemColumn && selectedAnswerFormat !== "formula" && (
            <div className="mt-[20px] h-[1px] bg-[#EBEDF1] w-full"></div>
          )}

          {/* Формат ответа - Dropdown - скрываем для системных колонок */}
          {!isSystemColumn && (
            <div className="mb-[10px] mt-[20px]">
              <label className="block font-['Montserrat'] font-regular text-[14px] leading-[100%] text-[#415170] ml-[6px] mb-[4px] font-light">
                Формат ответа
              </label>
              <div className="relative" ref={answerFormatDropdownRef}>
                <div
                  className={`h-[38px] rounded-[8px] px-[10px] flex items-center justify-between ${
                    editingData 
                      ? "bg-[#F6F6F6] border border-[#EBEDF1] text-[#67758F] cursor-not-allowed" 
                      : `cursor-pointer ${
                          isAnswerFormatDropdownOpen
                            ? "bg-white border border-[#0177FB] rounded-t-[8px] rounded-b-[0px] text-[#0177FB]"
                            : "bg-[#EFF6FF] border border-[#EFF6FF] text-[#415170]"
                        }`
                  }`}
                  onClick={() => {
                    if (!editingData) {
                      setIsAnswerFormatDropdownOpen(!isAnswerFormatDropdownOpen);
                    }
                  }}
                >
                  <span className="text-[12px] font-['Montserrat']">
                    {selectedAnswerFormat
                      ? answerFormatOptions.find(
                          (option) => option.value === selectedAnswerFormat
                        )?.label || selectedAnswerFormat
                      : "Выберите формат"}
                  </span>
                  {!editingData && (
                    <img
                      src={arrowIcon}
                      alt="Развернуть"
                      className={`w-[22px] h-[22px] transform transition-transform ${
                        isAnswerFormatDropdownOpen ? "rotate-90" : "-rotate-90"
                      }`}
                      style={{
                        filter:
                          "invert(29%) sepia(91%) saturate(1954%) hue-rotate(202deg) brightness(95%) contrast(98%)",
                      }}
                    />
                  )}
                </div>

                {!editingData && isAnswerFormatDropdownOpen && (
                  <div
                    data-answer-format-dropdown
                    className="absolute top-full left-0 right-0 bg-white rounded-b-[8px] z-[99999] max-h-[200px] overflow-y-auto border-l border-r border-b border-[#0177FB] custom-scrollbar shadow-lg"
                  >
                    {answerFormatOptions.map((option) => (
                      <div
                        key={option.value}
                        className={`px-[12px] py-[8px] text-[12px] font-['Montserrat'] cursor-pointer hover:bg-[#EFF6FF] transition-colors ${
                          selectedAnswerFormat === option.value
                            ? "bg-[#EFF6FF] text-[#0177FB]"
                            : "text-[#415170]"
                        }`}
                        onClick={() => {
                          setSelectedAnswerFormat(option.value);
                          // Для числового и процентного форматов автоматически включаем заливку
                          if (option.value === "number" || option.value === "percentage") {
                            setCssFilled(true);
                          }
                          setIsAnswerFormatDropdownOpen(false);
                        }}
                      >
                        {option.label}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Инпут для формата "Задать самому" */}
          {!isSystemColumn && selectedAnswerFormat === "set_manually" && (
            <div className="mb-[20px]">  
              <input
                type="text"
                value={manualAnswerFormat}
                onChange={(e) => setManualAnswerFormat(e.target.value)}
                placeholder="Введите формат ответа"
                className="w-full px-[10px] h-[38px] rounded-[8px] bg-[#F6F6F6] text-[#415170] placeholder-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] placeholder:leading-[100%] font-['Montserrat'] text-[12px] leading-[100%] focus:border-[#0177FB] focus:outline-none transition-colors"
              />
            </div>
          )}

          {/* Выбор типа списка - показывается только для "Список" и не для системных колонок */}
          {!isSystemColumn && selectedAnswerFormat === "list" && (
            <div className="mb-[20px]">
              <label className="block font-['Montserrat'] font-medium text-[14px] leading-[100%] text-[#415170] ml-[6px] mb-[8px] font-light">
                Тип списка
              </label>
              <div className="flex gap-[16px]">
                <label className="flex items-center gap-[8px] cursor-pointer">
                  <div className="relative">
                    <input
                      type="radio"
                      value="numbered_list"
                      checked={listType === "numbered_list"}
                      onChange={(e) =>
                        setListType(
                          e.target.value as "numbered_list" | "unordered_list"
                        )
                      }
                      className="sr-only"
                    />
                    <div
                      className={`w-[20px] h-[20px] rounded-full border-2 transition-colors ${
                        listType === "numbered_list"
                          ? "border-[#0177FB] bg-[#0177FB]"
                          : "border-[#EBEDF1] bg-white"
                      }`}
                    >
                      {listType === "numbered_list" && (
                        <div className="w-[8px] h-[8px] bg-white rounded-full absolute top-[50%] left-[50%] transform translate-x-[-50%] translate-y-[-50%]" />
                      )}
                    </div>
                  </div>
                  <span className="text-[12px] font-['Montserrat'] text-[#415170]">
                    Нумерованный
                  </span>
                </label>
                <label className="flex items-center gap-[8px] cursor-pointer">
                  <div className="relative">
                    <input
                      type="radio"
                      value="unordered_list"
                      checked={listType === "unordered_list"}
                      onChange={(e) =>
                        setListType(
                          e.target.value as "numbered_list" | "unordered_list"
                        )
                      }
                      className="sr-only"
                    />
                    <div
                      className={`w-[20px] h-[20px] rounded-full border-2 transition-colors ${
                        listType === "unordered_list"
                          ? "border-[#0177FB] bg-[#0177FB]"
                          : "border-[#EBEDF1] bg-white"
                      }`}
                    >
                      {listType === "unordered_list" && (
                        <div className="w-[8px] h-[8px] bg-white rounded-full absolute top-[50%] left-[50%] transform translate-x-[-50%] translate-y-[-50%]" />
                      )}
                    </div>
                  </div>
                  <span className="text-[12px] font-['Montserrat'] text-[#415170]">
                    Ненумерованный
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* Формула - показывается только для "Формула" и не для системных колонок */}
          {!isSystemColumn && selectedAnswerFormat === "formula" && (
            <div className="mb-[20px]">
              <div className="flex items-center justify-between mb-[4px]">
                <label className="block font-['Montserrat'] font-medium text-[14px] leading-[120%] text-[#415170] ml-[6px] font-light">
                  Формула
                  {formulaType && (
                    <span className="ml-[8px] text-[10px] px-[6px] py-[2px] bg-[#EFF6FF] text-[#0177FB] rounded-[4px]">
                      {formulaType === "integer" ? "Числа" : "Проценты"}
                    </span>
                  )}
                </label>
                {formula && formulaErrors.length === 0 && (
                  <button
                    onClick={() => {
                      initializeTestValues();
                      setShowFormulaTest(!showFormulaTest);
                    }}
                    className="text-[11px] font-['Montserrat'] font-medium text-[#0177FB] hover:text-[#0159C7] transition-colors"
                  >
                    {showFormulaTest ? "Скрыть тест" : "Протестировать"}
                  </button>
                )}
              </div>
              <div className="relative">
                <textarea
                  ref={formulaTextareaRef}
                  value={formula}
                  onChange={handleFormulaChange}
                  onKeyDown={handleFormulaKeyDown}
                  placeholder='Например: ([Вероятность продажи %] + [Установление контакта %])/2'
                  rows={6}
                  className={`w-full px-[10px] py-[15px] rounded-[8px] bg-[#F6F6F6] text-[#415170] placeholder-[#C3C3C3] font-['Montserrat'] text-[12px] leading-[140%] focus:outline-none transition-colors resize-none border ${
                    formulaErrors.length > 0 
                      ? 'border-[#FF4B55] focus:border-[#FF4B55]' 
                      : 'border-[#EBEDF1] focus:border-[#0177FB]'
                  }`}
                  style={{ 
                    fontFamily: "monospace",
                  }}
                />
                
                {/* Подсветка формулы под textarea */}
                {formula && (
                  <div className="mt-[8px] p-[10px] bg-white rounded-[8px] border border-[#EBEDF1]">
                    <div className="text-[11px] font-['Montserrat'] text-[#67758F] mb-[6px]">
                      Предпросмотр:
                    </div>
                    <div 
                      className="text-[12px] leading-[140%] font-['Montserrat'] break-words"
                      style={{ 
                        fontFamily: "monospace",
                      }}
                    >
                      {highlightFormula(formula)}
                    </div>
                  </div>
                )}
                
                {/* Автокомплит дропдаун */}
                {showAutocomplete && (() => {
                  const filteredColumns = getFilteredColumns();
                  // Очищаем refs при каждом рендере
                  autocompleteItemRefs.current = [];
                  
                  return filteredColumns.length > 0 ? (
                    <div 
                      className="absolute z-[9999] bg-white rounded-[8px] shadow-lg border border-[#0177FB] max-h-[200px] overflow-y-auto w-full mt-[4px] custom-scrollbar"
                      style={{
                        top: '100%',
                        left: 0,
                      }}
                    >
                      {filteredColumns.map((column, index) => (
                        <div
                          key={column.id}
                          ref={(el) => {
                            if (el) autocompleteItemRefs.current[index] = el;
                          }}
                          onClick={() => insertColumnFromAutocomplete(column.short_name)}
                          onMouseEnter={() => setSelectedAutocompleteIndex(index)}
                          className={`px-[12px] py-[8px] cursor-pointer transition-colors flex items-center justify-between ${
                            index === selectedAutocompleteIndex 
                              ? 'bg-[#EFF6FF] text-[#0177FB]' 
                              : 'hover:bg-[#F6F6F6] text-[#415170]'
                          }`}
                        >
                          <span className={`text-[12px] font-['Montserrat'] font-medium ${
                            index === selectedAutocompleteIndex ? 'text-[#0177FB]' : 'text-[#415170]'
                          }`}>
                            {column.short_name}
                          </span>
                          <span className="text-[10px] font-['Montserrat'] text-[#67758F]">
                            {column.answer_type === "integer" ? "число" : "%"}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    autocompleteFilter.length > 0 ? (
                      <div 
                        className="absolute z-[9999] bg-white rounded-[8px] shadow-lg border border-[#EBEDF1] w-full mt-[4px] px-[12px] py-[8px]"
                        style={{
                          top: '100%',
                          left: 0,
                        }}
                      >
                        <p className="text-[11px] font-['Montserrat'] text-[#67758F] text-center">
                          Колонка "{autocompleteFilter}" не найдена
                        </p>
                      </div>
                    ) : null
                  );
                })()}
              </div>
              <div className="mt-[4px] ml-[6px] space-y-[2px]">
                <p className="text-[10px] text-[#67758F] font-['Montserrat']">
                  Используйте [ ] для вставки названий колонок. Формула работает только с колонками одного типа (число или процент).
                </p>
                {showAutocomplete && (
                  <p className="text-[10px] text-[#0177FB] font-['Montserrat'] font-medium">
                    ↑↓ для навигации, Enter/Tab для выбора, Esc для закрытия
                  </p>
                )}
                
                {/* Ошибки валидации */}
                {formulaErrors.length > 0 && (
                  <div className="mt-[8px] p-[8px] bg-[#FFE5E5] border border-[#FF4B55] rounded-[6px] space-y-[4px]">
                    {formulaErrors.map((error, index) => (
                      <div key={index} className="flex items-start gap-[6px]">
                        <span className="text-[#FF4B55] text-[12px] mt-[1px]">⚠</span>
                        <p className="text-[10px] text-[#FF4B55] font-['Montserrat'] flex-1">
                          {error}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Секция тестирования */}
              {showFormulaTest && formulaErrors.length === 0 && (
                <div className="mt-[16px] p-[12px] bg-[#F6F6F6] rounded-[8px] border border-[#EBEDF1]">
                  <div className="flex items-center justify-between mb-[12px]">
                    <h4 className="font-['Montserrat'] font-semibold text-[12px] text-[#415170]">
                      Тестирование формулы
                    </h4>
                  </div>
                  
                  {/* Инпуты для значений колонок */}
                  <div className="space-y-[8px] mb-[12px]">
                    {extractColumnsFromFormula(formula).map((columnName) => (
                      <div key={columnName} className="flex items-center gap-[8px]">
                        <label className="text-[11px] font-['Montserrat'] text-[#415170] min-w-[120px]">
                          [{columnName}]:
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={testValues[columnName] || 0}
                          onChange={(e) => {
                            setTestValues({
                              ...testValues,
                              [columnName]: parseFloat(e.target.value) || 0,
                            });
                          }}
                          className="flex-1 px-[8px] py-[6px] rounded-[6px] bg-white border border-[#EBEDF1] text-[#415170] text-[11px] font-['Montserrat'] focus:border-[#0177FB] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                  
                  {/* Результат */}
                  <div className="p-[10px] bg-white rounded-[6px] border border-[#EBEDF1]">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-['Montserrat'] text-[#67758F]">
                        Результат:
                      </span>
                      <span className="text-[14px] font-['Montserrat'] font-semibold text-[#0177FB]">
                        {testFormula()}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Список доступных колонок */}
              <div className="mt-[16px]">
                <label className="block font-['Montserrat'] font-medium text-[12px] leading-[120%] text-[#415170] ml-[6px] mb-[8px]">
                  Доступные колонки {isLoadingColumns && <span className="text-[#67758F] text-[10px]">(загрузка...)</span>}
                </label>
                <div className="bg-[#F6F6F6] rounded-[8px] p-[12px] max-h-[200px] overflow-y-auto custom-scrollbar">
                  {isLoadingColumns ? (
                    <div className="text-center py-[20px]">
                      <p className="text-[12px] text-[#67758F] font-['Montserrat']">
                        Загрузка колонок...
                      </p>
                    </div>
                  ) : availableColumns.length > 0 ? (
                    <div className="flex flex-wrap gap-[8px]">
                      {availableColumns.map((column) => {
                        // Проверяем совместимость типа колонки с текущей формулой
                        const isCompatible = !formulaType || column.answer_type === formulaType;
                        const isDisabled = !isCompatible;
                        
                        return (
                          <button
                            key={column.id}
                            disabled={isDisabled}
                            onClick={(e) => {
                              if (isDisabled) return;
                              
                              e.preventDefault();
                              e.stopPropagation();
                              
                              // Вставка названия колонки в формулу в позицию курсора
                              if (formulaTextareaRef.current) {
                                const textarea = formulaTextareaRef.current;
                                
                                // Если textarea не в фокусе, устанавливаем курсор в конец
                                if (document.activeElement !== textarea) {
                                  textarea.focus();
                                }
                                
                                const start = textarea.selectionStart || formula.length;
                                const end = textarea.selectionEnd || formula.length;
                                const text = formula;
                                const before = text.substring(0, start);
                                const after = text.substring(end);
                                const newFormula = before + `[${column.short_name}]` + after;

                                setFormula(newFormula);
                                
                                // Валидируем новую формулу сразу
                                validateFormula(newFormula);
                                
                                // Устанавливаем курсор после вставленного текста
                                setTimeout(() => {
                                  textarea.focus();
                                  const newCursorPos = start + column.short_name.length + 2;
                                  textarea.setSelectionRange(newCursorPos, newCursorPos);
                                }, 10);
                              }
                            }}
                            title={
                              isDisabled
                                ? `Несовместимый тип. Формула использует ${formulaType === 'integer' ? 'числа' : 'проценты'}`
                                : `${column.short_name} (${column.answer_type === 'integer' ? 'число' : 'процент'})`
                            }
                            className={`px-[12px] py-[6px] rounded-[6px] border font-['Montserrat'] text-[11px] transition-colors flex items-center gap-[6px] ${
                              isDisabled
                                ? 'bg-[#F6F6F6] border-[#EBEDF1] text-[#BCBCBC] cursor-not-allowed opacity-50'
                                : 'bg-white border-[#EFF6FF] text-[#415170] hover:bg-[#EFF6FF] hover:text-[#0177FB] cursor-pointer'
                            }`}
                          >
                            <span className="font-medium">{column.short_name}</span>
                            <span className={`text-[9px] ${isDisabled ? 'text-[#BCBCBC]' : 'text-[#67758F]'}`}>
                              ({column.answer_type === "integer" ? "число" : column.answer_type === "percent" ? "%" : column.answer_type})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-[20px]">
                      <p className="text-[12px] text-[#67758F] font-['Montserrat']">
                        Нет доступных колонок для формулы
                      </p>
                      <p className="text-[10px] text-[#67758F] font-['Montserrat'] mt-[4px]">
                        Создайте колонки с типами "число" или "процент"
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Диапазон чисел с градиентом - показывается только для "Число" и не для системных колонок */}
          {!isSystemColumn && selectedAnswerFormat === "number" && (
            <div className="flex items-center gap-[6px] mb-[20px]">
              {/* Поле "от" */}
              <input
                type="number"
                value={rangeMin !== undefined ? rangeMin : ""}
                onChange={(e) =>
                  setRangeMin(e.target.value ? Number(e.target.value) : undefined)
                }
                placeholder="от 0"
                className="w-[49px] h-[32px] px-[10px] rounded-[8px] bg-[#F6F6F6] text-[#415170] placeholder-[#C3C3C3] font-['Montserrat'] font-semibold text-[12px] focus:outline-none"
              />

              {/* Градиентная полоса */}
              <div
                className="flex-1 h-[32px] rounded-[8px] border border-[#D9E7FF]"
                style={{
                  background: cssInversion
                    ? "linear-gradient(to right, #C1DC5B, #FFCD60 50.31%, #DC5B5B)"
                    : "linear-gradient(to right, #DC5B5B, #FFCD60 50.31%, #C1DC5B)",
                }}
              />

              {/* Поле "до" */}
              <input
                type="number"
                value={rangeMax !== undefined ? rangeMax : ""}
                onChange={(e) =>
                  setRangeMax(e.target.value ? Number(e.target.value) : undefined)
                }
                placeholder="до 1"
                className="w-[49px] h-[32px] px-[10px] rounded-[8px] bg-[#F6F6F6] text-[#415170] placeholder-[#C3C3C3] font-['Montserrat'] font-semibold text-[12px] focus:outline-none"
              />

              {/* Разделитель */}
              <div className="w-px h-[22px] bg-[#D9E7FF]" />

              {/* Блок инверсии */}
              <div
                className="flex items-center gap-[10px] h-[32px] px-[10px] bg-[#F6F6F6] rounded-[8px] cursor-pointer"
                onClick={() => setCssInversion(!cssInversion)}
              >
                <span className="text-[12px] font-medium text-[#415170] font-['Montserrat']">
                  инверсия
                </span>
                <div className="flex items-center gap-px p-px bg-[#D9E7FF] rounded-[8px]">
                  <div
                    className={`w-[16px] h-[16px] rounded-[8px] transition-colors ${
                      cssInversion ? "" : "bg-[#B3C4E4]"
                    }`}
                  />
                  <div
                    className={`w-[16px] h-[16px] rounded-[8px] transition-colors ${
                      cssInversion ? "bg-[#B3C4E4]" : ""
                    }`}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Шкала градиента и инверсия для процентного формата - не для системных колонок */}
          {!isSystemColumn && selectedAnswerFormat === "percentage" && (
            <div className="flex items-center gap-[6px] mb-[20px]">
              {/* Градиентная полоса с метками внутри */}
              <div
                className="flex-1 flex items-center h-[32px] px-[10px] rounded-[8px] border border-[#D9E7FF]"
                style={{
                  background: cssInversion
                    ? "linear-gradient(to right, #C1DC5B, #FFCD60 50.31%, #DC5B5B)"
                    : "linear-gradient(to right, #DC5B5B, #FFCD60 50.31%, #C1DC5B)",
                }}
              >
                <span className="flex-1 text-[12px] font-bold text-white font-['Montserrat']">
                  0%
                </span>
                <span className="flex-1 text-[12px] font-bold text-white font-['Montserrat']">
                  50%
                </span>
                <span className="text-[12px] font-bold text-white font-['Montserrat']">
                  100%
                </span>
              </div>

              {/* Блок инверсии */}
              <div
                className="flex items-center gap-[10px] h-[32px] px-[10px] bg-[#F6F6F6] rounded-[8px] cursor-pointer"
                onClick={() => setCssInversion(!cssInversion)}
              >
                <span className="text-[12px] font-medium text-[#415170] font-['Montserrat']">
                  инверсия
                </span>
                <div className="flex items-center gap-px p-px bg-[#D9E7FF] rounded-[8px]">
                  <div
                    className={`w-[16px] h-[16px] rounded-[8px] transition-colors ${
                      cssInversion ? "" : "bg-[#B3C4E4]"
                    }`}
                  />
                  <div
                    className={`w-[16px] h-[16px] rounded-[8px] transition-colors ${
                      cssInversion ? "bg-[#B3C4E4]" : ""
                    }`}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Варианты ответов - показывается только для "Вариант ответа" и не для системных колонок */}
          {!isSystemColumn && shouldShowAnswerVariants && (
            <div className="mb-[20px]">
              <div className="">
                {/* Существующие варианты */}
                <div className="flex flex-col gap-[6px] mb-[12px]">
                  {answerVariants.map((variant, index) => (
                    <div key={index} className="flex gap-[5px] items-center w-full">
                      {/* 1. Input с текстом варианта */}
                      <div
                        className="flex-1 h-[32px] border border-[#d9e7ff] rounded-[8px] px-[10px] flex items-center cursor-text"
                        onClick={() => editingVariantIndex !== index && handleStartEditVariant(index, variant)}
                      >
                        {editingVariantIndex === index ? (
                          <input
                            type="text"
                            value={editingVariantValue}
                            onChange={(e) => setEditingVariantValue(e.target.value)}
                            onBlur={() => handleSaveVariant(index)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSaveVariant(index)}
                            autoFocus
                            className="w-full outline-none text-[12px] font-medium text-[#415170] font-['Montserrat'] bg-transparent"
                          />
                        ) : (
                          <span className="text-[12px] font-medium text-[#415170] font-['Montserrat']">
                            {variant}
                          </span>
                        )}
                      </div>

                      {/* 2. Dropdown "Цвет" */}
                      <div
                        className="w-[100px] h-[32px] bg-[#eff6ff] border border-[#d9e7ff] rounded-[8px] px-[10px] flex items-center justify-between cursor-pointer"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => openColorPicker(variant, e)}
                      >
                        <span className="text-[12px] font-medium text-[#415170] font-['Montserrat']">
                          Цвет
                        </span>
                        <div className="flex items-center gap-[5px]">
                          <div
                            className="w-[18px] h-[18px] rounded-full"
                            style={{ backgroundColor: getVariantColor(variant) }}
                          />
                          <img src={slidersIcon} alt="" className="w-[10px] h-[9px]" />
                        </div>
                      </div>

                      {/* 3. Кнопка удаления */}
                      <button
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleRemoveVariant(index)}
                        className="w-[32px] h-[32px] bg-[#f6f6f6] rounded-[8px] flex items-center justify-center hover:bg-[#EBEDF1] transition-colors"
                      >
                        <img src={deleteIcon} alt="Удалить" className="w-[16px] h-[16px]" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Кнопка добавления варианта */}
                <button
                  onClick={handleAddVariant}
                  className="bg-[#f6f6f6] rounded-[6px] h-[30px] w-full flex items-center justify-center gap-[6px] text-[#0177fb] font-['Montserrat'] text-[12px] hover:bg-[#EBEDF1] transition-colors"
                >
                  <img
                    src={plusIcon}
                    alt="Добавить"
                    className="w-[20px] h-[20px]"
                  />
                  Добавить вариант
                </button>

              </div>
            </div>
          )}

          {/* Color Picker */}
          {isColorPickerOpen && (
            <ColorPicker
              value={getVariantColor(currentColorVariant)}
              onApply={handleColorPickerApply}
              onCancel={handleColorPickerCancel}
              position={colorPickerPosition}
            />
          )}
          {!isSystemColumn && (
            <div className="mb-[20px] mt-[20px] h-[1px] bg-[#EBEDF1] w-full"></div>
          )}

        </div>

        

        {/* Кнопки - закреплены внизу */}
        <div className="border-t border-[#EBEDF1] bg-white px-[10px] py-[16px]">
          <div className="flex gap-[12px] justify-between">
            <button
              onClick={handleCancel}
              className="h-[28px] px-[10px] rounded-[8px] font-['Montserrat'] bg-[#EFF6FF] font-medium text-[12px] leading-[120%] text-[#67758F] hover:bg-[#F6F6F6] transition-colors"
            >
              Отмена
            </button>
            <button
              onClick={handleSubmit}
              disabled={!isFormValid()}
              className={`h-[28px] px-[10px] rounded-[8px] font-['Montserrat'] bg-[#0177FB] font-medium text-[12px] leading-[120%] text-white hover:bg-[#0159C7] transition-colors ${
                isFormValid()
                  ? "bg-[#0177FB] text-white hover:bg-[#0159C7]"
                  : "bg-[#EBEDF1] text-[#BCBCBC] cursor-not-allowed"
              }`}
            >
              {editingData ? "Сохранить" : "Создать"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateColumnPanel;
