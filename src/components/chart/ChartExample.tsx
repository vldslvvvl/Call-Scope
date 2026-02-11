import React, { useState, useRef, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { patchToApi, deleteFromApi } from "../../services/apiClient";
import { logger } from "../../utils/logger";
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  TooltipProps,
  Customized,
} from "recharts";
import {
  NameType,
  ValueType,
} from "recharts/types/component/DefaultTooltipContent";

// Интерфейс для графика от API
interface ChartData {
  id: number;
  created: string;
  name: string;
  report_id: number;
  order: number;
}

// Интерфейс для данных точки графика
interface ChartDataPoint {
  date: string;
  value: number | null;
  tasks_count?: number;
}

// Интерфейс для параметра графика
interface ChartParameter {
  id: number;
  chart_id: number;
  mode_question_id: number;
  color: string;
  data_type: string;
  metric_operation: string;
  is_hidden: boolean;
  data: ChartDataPoint[];
}

// Интерфейс для ответа API с данными графика
export interface ChartDataResponse {
  chart: ChartData;
  parameters: ChartParameter[];
  from_date: string;
  to_date: string;
}

interface ChartExampleProps {
  className?: string;
  charts?: ChartData[];
  isLoading?: boolean;
  error?: string | null;
  onChartDeleted?: (chartId: number) => void;
  onChartEdit?: (chartId: number) => void;
  onChartsReordered?: (reorderedCharts: ChartData[]) => void;
  chartsData?: {[chartId: number]: any};
  isLoadingChartsData?: {[chartId: number]: boolean};
  chartsDataError?: {[chartId: number]: string};
  modeQuestions?: ModeQuestion[];
  onRefreshChartData?: (chartId: number, fromDate: string, toDate: string) => Promise<void>;
  stepMode?: 'days' | 'weeks' | 'months';
  selectedDateTab?: string;
}

// Интерфейс для mode_questions (дублируем из Chart.tsx)
export interface ModeQuestion {
  id: number;
  report_id: number;
  short_name: string;
  question_text: string;
  context: string;
  answer_format?:
    | "answer_variant"
    | "percentage"
    | "number"
    | "число"
    | "text"
    | "rating"
    | "numbered_list"
    | "unordered_list"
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

// Интерфейс для фильтра графика (из GET /charts/{id}/filters)
export interface ChartFilterData {
  mode_question_id: number;
  operation: string;
  value: string;
}

// Интерфейс для данных клика на точке графика
export interface ChartPointClickData {
  date: string;
  periodStart?: string;
  periodEnd?: string;
  reportId: number;
  dateQuestionId: number | null;
  chartFilters: ChartFilterData[];
  chartId: number;
  parameterId: number;
}

// Кастомный тултип для графиков
const CustomTooltip = ({
  active,
  payload,
  label,
  modeQuestions = [],
  chartData,
  dataType = 'percent',
  stepMode = 'days',
}: TooltipProps<ValueType, NameType> & { 
  modeQuestions?: ModeQuestion[];
  chartData?: ChartDataResponse;
  dataType?: string;
  stepMode?: 'days' | 'weeks' | 'months';
}) => {
  if (active && payload && payload.length && chartData) {
    const isIntegerData = dataType === 'integer';
    
    // Находим точку данных для получения информации о периоде
    const chartDataForLibrary = (chartData as any)?.chartDataForLibrary;
    const dataPoint = chartDataForLibrary 
      ? chartDataForLibrary.find((item: any) => item.date === label)
      : null;
    
    // Форматируем дату/период для отображения
    let dateLabel: string;
    if (stepMode === 'weeks' || stepMode === 'months') {
      // Для группированных данных показываем период
      if (dataPoint && dataPoint._periodLabel) {
        dateLabel = dataPoint._periodLabel;
      } else {
        dateLabel = formatDateLabel(label as string);
      }
    } else {
      // Для дней форматируем как обычно
      dateLabel = /^\d{4}-\d{2}-\d{2}$/.test(label as string)
        ? new Date(label as string).toLocaleDateString("ru-RU", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })
        : formatDateLabel(label as string);
    }
    
    // Получаем количество звонков для этой точки
    // Используем _tasksCount из преобразованных данных (chartDataForLibrary)
    let totalTasksCount = 0;
    if (dataPoint && typeof dataPoint._tasksCount === 'number') {
      totalTasksCount = dataPoint._tasksCount;
    }
    
    return (
      <div className="bg-white border border-[#E5F2FF] rounded-[8px] p-[12px] shadow-lg">
        <p className="text-[#415170] font-medium text-[12px] mb-[4px]">
          {dateLabel}
        </p>
        
        {/* Показываем количество звонков */}
        {totalTasksCount > 0 && (
          <div className="flex items-center gap-[6px] mb-[8px] pb-[6px] border-b border-[#EFF6FF]">
            {/* <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M11 8.5V10C11 10.2652 10.8946 10.5196 10.7071 10.7071C10.5196 10.8946 10.2652 11 10 11C7.87827 10.8478 5.84344 10.0414 4.15 8.675C2.57971 7.41253 1.37738 5.73028 0.675 3.825C0.528471 3.41568 0.500652 2.97238 0.594714 2.54722C0.688775 2.12206 0.900878 1.73191 1.205 1.425L2.39 0.239999C2.47617 0.153812 2.57851 0.0859215 2.69077 0.0415638C2.80302 -0.00279392 2.92297 -0.0170491 3.0419 0.00386466C3.16083 0.0247784 3.27637 0.0704022 3.38038 0.138004C3.4844 0.205606 3.57481 0.294663 3.645 0.4L4.695 2.35C4.76476 2.4573 4.80855 2.57975 4.82275 2.70717C4.83696 2.8346 4.82119 2.96348 4.777 3.083L4.244 4.483C4.20823 4.58155 4.19316 4.68642 4.19978 4.79091C4.2064 4.89541 4.23459 4.99755 4.283 5.09C4.83 6.18 5.81 7.16 6.9 7.707C6.99307 7.75515 7.09596 7.78316 7.20122 7.78967C7.30649 7.79619 7.41213 7.78106 7.511 7.745L8.911 7.212C9.03087 7.16809 9.1601 7.15252 9.28789 7.16651C9.41569 7.18051 9.53861 7.22367 9.647 7.293L11.597 8.343C11.7023 8.41319 11.7914 8.5036 11.859 8.60762C11.9266 8.71164 11.9722 8.82718 11.9931 8.94611C12.014 9.06504 11.9997 9.18499 11.9514 9.29724C11.903 9.4095 11.8351 9.51184 11.749 9.598L11 8.5Z" fill="#67758F"/>
            </svg> */}
            <span className="text-[#67758F] text-[11px]">
              Звонков: <span className="font-medium text-[#415170]">{totalTasksCount}</span>
            </span>
          </div>
        )}
        
        {/* Показываем данные для периода или дня */}
        {/* Дедуплицируем payload, т.к. Recharts создает записи для Line и Area */}
        {payload
          .filter((entry, index, self) =>
            self.findIndex(e => e.dataKey === entry.dataKey) === index
          )
          .map((entry, index) => {
          const parameterId = parseInt(entry.dataKey as string);
          const modeQuestionId = getModeQuestionIdByParameterId(parameterId, chartData);
          const parameterName = modeQuestionId ? getParameterName(modeQuestionId, modeQuestions) : "Без названия";
          const isUnknown = parameterName === "Без названия";

          // Форматируем значение в зависимости от типа данных
          const formattedValue = typeof entry.value === "number"
            ? (isIntegerData ? Math.trunc(entry.value) : entry.value.toFixed(2))
            : entry.value;

          return (
            <div key={index} className="flex items-center gap-[8px] mb-[4px]">
              <div
                className="w-[8px] h-[8px] rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className={`text-[12px] ${isUnknown ? 'text-[#FF4B55]' : 'text-[#67758F]'}`}>
                {parameterName}:
              </span>
              <span className="text-[#415170] font-semibold text-[12px]">
                {formattedValue}
              </span>
            </div>
          );
        })}
      </div>
    );
  }
  return null;
};
interface DragIconProps {
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: () => void;
  isDragging?: boolean;
  isUpdatingOrder?: boolean;
}

const DragIcon: React.FC<DragIconProps> = ({ onDragStart, onDragEnd, isDragging = false, isUpdatingOrder = false }) => {
  return (
    <div
      draggable={!isUpdatingOrder}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={`stroke-[#7685A1] cursor-${isUpdatingOrder ? 'not-allowed' : 'move'} hover:stroke-[#0177FB] transition-all duration-200 ${
        isDragging ? 'opacity-50 scale-95' : 'opacity-100 scale-100'
      } ${isUpdatingOrder ? 'opacity-30' : ''}`}
    >
      <svg
        width="16"
        height="22"
        viewBox="0 0 16 22"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M10.8154 7.33203L4.69928 7.33203"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M13.624 11L1.89069 11"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M10.8154 14.668L4.69928 14.668"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

interface ActionButtonProps {
  chartId: number;
  onDelete?: (chartId: number) => void;
  onEdit?: (chartId: number) => void;
  isDeleting?: boolean;
}

const ActionButton: React.FC<ActionButtonProps> = ({
  chartId,
  onDelete,
  onEdit,
  isDeleting = false,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const calculateDropdownPosition = useCallback(() => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const dropdownWidth = 150; // Минимальная ширина дропдауна (увеличена для иконки)
      const viewportWidth = window.innerWidth;
      const padding = 8; // Отступ от края экрана

      // Рассчитываем позицию по горизонтали
      let left = rect.left;

      // Если дропдаун выходит за правый край экрана, сдвигаем его влево
      if (left + dropdownWidth > viewportWidth - padding) {
        left = viewportWidth - dropdownWidth - padding;
      }

      // Если дропдаун выходит за левый край экрана, прижимаем к левому краю
      if (left < padding) {
        left = padding;
      }

      setDropdownPosition({
        top: rect.bottom + 4, // Небольшой отступ от кнопки
        left: left,
        width: Math.max(rect.width, dropdownWidth),
      });
    }
  }, []);

  const toggleDropdown = useCallback(() => {
    if (isDropdownOpen) {
      setIsDropdownOpen(false);
      setDropdownPosition(null);
    } else {
      setIsDropdownOpen(true);
      calculateDropdownPosition();
    }
  }, [isDropdownOpen, calculateDropdownPosition]);

  const handleDelete = useCallback(() => {
    if (onDelete) {
      onDelete(chartId);
    }
    setIsDropdownOpen(false);
    setDropdownPosition(null);
  }, [chartId, onDelete]);

  const handleEdit = useCallback(() => {
    if (onEdit) {
      onEdit(chartId);
    }
    setIsDropdownOpen(false);
    setDropdownPosition(null);
  }, [chartId, onEdit]);

  // Обработчик клика вне области
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;

      if (
        isDropdownOpen &&
        !target.closest(".action-button") &&
        !target.closest(".action-dropdown")
      ) {
        setIsDropdownOpen(false);
        setDropdownPosition(null);
      }
    };

    if (isDropdownOpen) {
      // Небольшая задержка, чтобы клик по кнопке не закрывал дропдаун сразу
      const timeoutId = setTimeout(() => {
        document.addEventListener("mousedown", handleClickOutside);
      }, 0);

      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [isDropdownOpen]);

  return (
    <>
      <button
        ref={buttonRef}
        onClick={toggleDropdown}
        className="action-button stroke-[#67758F] cursor-pointer hover:bg-[#EFF6FF] rounded-[4px] p-[2px] fill-[#67758F] hover:fill-[#0177FB]"
      >
        <svg
          width="20"
          height="21"
          viewBox="0 0 20 21"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle
            cx="5.16889"
            cy="10.163"
            r="1.37788"
            className="fill-[#67758F]"
          />
          <circle
            cx="9.99995"
            cy="10.163"
            r="1.37788"
            className="fill-[#67758F]"
          />
          <circle
            cx="14.831"
            cy="10.163"
            r="1.37788"
            className="fill-[#67758F]"
          />
        </svg>
      </button>

      {/* Дропдаун действий */}
      {isDropdownOpen &&
        dropdownPosition &&
        createPortal(
          <div
            className="action-dropdown fixed bg-white border border-[#EBEDF1] rounded-[8px] shadow-lg z-50"
            style={{
              top: dropdownPosition.top,
              left: dropdownPosition.left,
              width: dropdownPosition.width,
              minWidth: '150px',
            }}
          >
            <button
              onClick={handleEdit}
              className="w-full px-[10px] py-[8px] text-left text-[12px] font-medium text-[415170] hover:bg-[#EFF6FF] transition-colors flex items-center gap-[6px] whitespace-nowrap"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="flex-shrink-0">
                <path d="M2.66663 7.99984C2.66663 5.48568 2.66663 4.2286 3.44767 3.44755C4.22872 2.6665 5.4858 2.6665 7.99996 2.6665C10.5141 2.6665 11.7712 2.6665 12.5522 3.44755C13.3333 4.2286 13.3333 5.48568 13.3333 7.99984C13.3333 10.514 13.3333 11.7711 12.5522 12.5521C11.7712 13.3332 10.5141 13.3332 7.99996 13.3332C5.4858 13.3332 4.22872 13.3332 3.44767 12.5521C2.66663 11.7711 2.66663 10.514 2.66663 7.99984Z" stroke="#415170"/>
                <path d="M5.33337 11.2001L5.33337 9.6001" stroke="#415170" strokeLinecap="round"/>
                <path d="M8 11.2V8" stroke="#415170" strokeLinecap="round"/>
                <path d="M10.6666 11.1999V6.3999" stroke="#415170" strokeLinecap="round"/>
              </svg>
              <span>Редактировать</span>
            </button>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="w-full px-[10px] py-[8px] text-left text-[12px] font-medium text-[#FF4B55] hover:bg-[#FFF0F0] transition-colors flex items-center gap-[6px] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 21 21"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M14.3722 7.17188H7.37215V15.3385C7.37215 15.6607 7.63332 15.9219 7.95548 15.9219H13.7888C14.111 15.9219 14.3722 15.6607 14.3722 15.3385V7.17188Z"
                  stroke="#FF4C00"
                  stroke-width="1.16667"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <path
                  d="M6.20614 7.17188H15.5395"
                  stroke="#FF4C00"
                  stroke-width="1.16667"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <path
                  d="M12.6215 5.42188H9.1215C8.79933 5.42188 8.53817 5.68304 8.53817 6.00521V7.17188H13.2048V6.00521C13.2048 5.68304 12.9437 5.42188 12.6215 5.42188Z"
                  stroke="#FF4C00"
                  stroke-width="1.16667"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
              {isDeleting ? "Удаление..." : "Удалить"}
            </button>
          </div>,
          document.body
        )}
    </>
  );
};

// Функция для получения названия параметра по mode_question_id
const getParameterName = (modeQuestionId: number, modeQuestions: ModeQuestion[]): string => {
  // Проверяем, что modeQuestions является массивом
  if (!Array.isArray(modeQuestions)) {
    logger.warn("[getParameterName] modeQuestions не является массивом:", modeQuestions);
    return "Без названия";
  }

  const question = modeQuestions.find(q => q.id === modeQuestionId);
  const result = question ? (question.short_name || question.question_text) : "Без названия";
  return result;
};

// Функция для получения mode_question_id по ID параметра графика
const getModeQuestionIdByParameterId = (parameterId: number, chartData: ChartDataResponse | null): number | null => {
  if (!chartData || !chartData.parameters || !Array.isArray(chartData.parameters)) {
    return null;
  }

  const parameter = chartData.parameters.find(p => p && p.id === parameterId);
  const result = parameter ? parameter.mode_question_id : null;
  return result;
};

// Функция для форматирования даты/времени (с годом для tooltip)
const formatDateLabel = (dateString: string): string => {
  // Проверяем, является ли строка просто числом (часом)
  if (/^\d{1,2}$/.test(dateString)) {
    // Если это просто час, форматируем как время (14 -> 14:00)
    const hour = parseInt(dateString);
    return `${hour.toString().padStart(2, '0')}:00`;
  }
  
  // Проверяем, является ли строка днем недели (пн, вт, ср и т.д.)
  if (/^(пн|вт|ср|чт|пт|сб|вс)$/.test(dateString)) {
    return dateString;
  }
  
  // Проверяем, является ли строка неделей в формате "01.01-07.01"
  if (/^\d{2}\.\d{2}-\d{2}\.\d{2}$/.test(dateString)) {
    return `Неделя: ${dateString}`;
  }
  
  // Проверяем, является ли строка месяцем (например, "Январь 2024")
  const monthNames = [
    "янв", "фев", "мар", "апр", "май", "июн",
    "июл", "авг", "сен", "окт", "ноя", "дек"
  ];
  if (monthNames.some(month => dateString.startsWith(month))) {
    return dateString;
  }
  
  // Проверяем, является ли строка полной датой (YYYY-MM-DD)
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    // Если это полная дата, форматируем как дату с годом
    return new Date(dateString).toLocaleDateString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }
  
  // Проверяем, является ли строка временем в формате HH:MM
  if (/^\d{1,2}:\d{2}$/.test(dateString)) {
    // Если это уже время, возвращаем как есть
    return dateString;
  }
  
  // Если формат неизвестен, возвращаем как есть
  return dateString;
};

// Функция для форматирования даты/времени на оси X (без года)
const formatDateLabelForAxis = (
  dateString: string,
  dataPoint?: any
): string => {
  // Если есть метка периода в данных, используем её
  if (dataPoint?._periodLabel) {
    return dataPoint._periodLabel;
  }
  
  // Проверяем, является ли строка просто числом (часом)
  if (/^\d{1,2}$/.test(dateString)) {
    // Если это просто час, форматируем как время (14 -> 14:00)
    const hour = parseInt(dateString);
    return `${hour.toString().padStart(2, '0')}:00`;
  }
  
  // Проверяем, является ли строка днем недели (пн, вт, ср и т.д.)
  if (/^(пн|вт|ср|чт|пт|сб|вс)$/.test(dateString)) {
    return dateString;
  }
  
  // Проверяем, является ли строка неделей в формате "01.01-07.01" или "01 - 07.01"
  if (/^\d{2}\.\d{2}-\d{2}\.\d{2}$/.test(dateString) || /^\d{2} - \d{2}\.\d{2}$/.test(dateString)) {
    return dateString;
  }
  
  // Проверяем, является ли строка месяцем (например, "Январь 2024")
  const monthNames = [
    "янв", "фев", "мар", "апр", "май", "июн",
    "июл", "авг", "сен", "окт", "ноя", "дек"
  ];
  if (monthNames.some(month => dateString.startsWith(month))) {
    return dateString;
  }
  
  // Проверяем, является ли строка полной датой (YYYY-MM-DD)
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    // Если это полная дата, форматируем как дату без года (всегда одинаковый формат)
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${day}.${month}`;
  }
  
  // Проверяем, является ли строка временем в формате HH:MM
  if (/^\d{1,2}:\d{2}$/.test(dateString)) {
    // Если это уже время, возвращаем как есть
    return dateString;
  }
  
  // Если формат неизвестен, возвращаем как есть
  return dateString;
};

// Функция для форматирования дня недели [пн,вт,ср,чт,пт,сб,вс]
const formatWeekdayLabel = (dateString: string): string => {
  const date = new Date(dateString);
  const weekdays = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  return weekdays[date.getDay()];
};

// Функция для форматирования недели (например, "01.01-07.01" или "01 - 07.01" если в одном месяце)
const formatWeekLabel = (weekStart: string, weekEnd: string): string => {
  const start = new Date(weekStart);
  const end = new Date(weekEnd);
  const startDay = String(start.getDate()).padStart(2, '0');
  const startMonth = String(start.getMonth() + 1).padStart(2, '0');
  const endDay = String(end.getDate()).padStart(2, '0');
  const endMonth = String(end.getMonth() + 1).padStart(2, '0');
  
  // Если дни в одном месяце, показываем сокращенный формат
  if (startMonth === endMonth && start.getFullYear() === end.getFullYear()) {
    return `${startDay} - ${endDay}.${endMonth}`;
  }
  
  return `${startDay}.${startMonth}-${endDay}.${endMonth}`;
};

// Функция для форматирования месяца (например, "Январь 2024")
const formatMonthLabel = (dateString: string): string => {
  // Парсим дату в формате YYYY-MM-DD
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day); // month - 1 потому что месяцы в JS начинаются с 0
  const monthNames = [
    "янв", "фев", "мар", "апр", "май", "июн",
    "июл", "авг", "сен", "окт", "ноя", "дек"
  ];
  return `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
};

// Форматирует Date в строку YYYY-MM-DD в локальном часовом поясе
// (toISOString() конвертирует в UTC и может сдвинуть день)
const formatLocalDateYYYYMMDD = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Генерирует массив всех дат от fromDate до toDate
const generateAllDatesInRange = (fromDate: string, toDate: string): string[] => {
  const dates: string[] = [];
  const start = new Date(fromDate + 'T00:00:00');
  const end = new Date(toDate + 'T00:00:00');

  while (start <= end) {
    const dateStr = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
    dates.push(dateStr);
    start.setDate(start.getDate() + 1);
  }

  return dates;
};

// Функция для получения начала недели (понедельник)
const getWeekStart = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Понедельник
  return new Date(d.setDate(diff));
};

// Функция для получения конца недели (воскресенье)
const getWeekEnd = (weekStart: Date): Date => {
  const end = new Date(weekStart);
  end.setDate(weekStart.getDate() + 6);
  return end;
};

// Функция для получения начала месяца
const getMonthStart = (date: Date): Date => {
  return new Date(date.getFullYear(), date.getMonth(), 1);
};

// Функция для генерации всех периодов в диапазоне дат
const generateAllPeriods = (
  fromDate: string,
  toDate: string,
  stepMode: 'weeks' | 'months'
): Array<{periodKey: string, periodLabel: string, periodStart: Date, periodEnd: Date}> => {
  const periods: Array<{periodKey: string, periodLabel: string, periodStart: Date, periodEnd: Date}> = [];
  const start = new Date(fromDate + 'T00:00:00');
  const end = new Date(toDate + 'T23:59:59'); // Включаем весь последний день
  
  if (stepMode === 'weeks') {
    // Начинаем с начала недели, которая содержит start
    let current = getWeekStart(start);
    
    while (current <= end) {
      const weekEnd = getWeekEnd(current);
      const weekStartStr = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`;
      const weekEndStr = `${weekEnd.getFullYear()}-${String(weekEnd.getMonth() + 1).padStart(2, '0')}-${String(weekEnd.getDate()).padStart(2, '0')}`;
      const weekKey = formatWeekLabel(weekStartStr, weekEndStr);
      
      periods.push({
        periodKey: weekKey,
        periodLabel: weekKey,
        periodStart: new Date(current),
        periodEnd: new Date(weekEnd)
      });
      
      // Переходим к следующей неделе
      current = new Date(current);
      current.setDate(current.getDate() + 7);
    }
  } else if (stepMode === 'months') {
    // Начинаем с начала месяца, который содержит start
    let current = getMonthStart(start);
    
    while (current <= end) {
      const monthStartStr = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`;
      const monthKey = formatMonthLabel(monthStartStr);
      
      // Конец месяца - начало следующего месяца минус 1 день
      const nextMonth = new Date(current.getFullYear(), current.getMonth() + 1, 1);
      const monthEnd = new Date(nextMonth);
      monthEnd.setDate(monthEnd.getDate() - 1);
      
      periods.push({
        periodKey: monthKey,
        periodLabel: monthKey,
        periodStart: new Date(current),
        periodEnd: monthEnd
      });
      
      // Переходим к следующему месяцу
      current = nextMonth;
    }
  }
  
  return periods;
};

// Функция для вычисления среднего значения периода
const calculatePeriodAverage = (
  periodDays: Array<{[paramId: number]: number | null}>,
  paramId: number
): number | null => {
  const values: number[] = [];
  
  periodDays.forEach(day => {
    const value = day[paramId];
    // Учитываем только не-null значения (0 считается значением)
    if (value !== null && value !== undefined) {
      values.push(value);
    }
  });
  
  // Если нет значений, возвращаем null
  if (values.length === 0) {
    return null;
  }
  
  // Вычисляем среднее: сумма / количество дней с значениями
  const sum = values.reduce((acc, val) => acc + val, 0);
  return sum / values.length;
};

// Функция для преобразования данных API в формат для библиотеки графиков
const transformChartDataForLibrary = (
  chartData: ChartDataResponse | null,
  stepMode: 'days' | 'weeks' | 'months' = 'days',
  selectedDateTab?: string
) => {
  // Проверяем, что chartData не null и имеет параметры
  if (!chartData || !chartData.parameters || !Array.isArray(chartData.parameters)) {
    return [];
  }

  // Создаем объект для группировки данных по датам
  const dateMap: {[date: string]: {[paramId: number]: number | null}} = {};
  // Карта для хранения tasks_count по датам
  const tasksCountMap: {[date: string]: number} = {};

  // Проходим только по видимым параметрам (is_hidden = false)
  chartData.parameters
    .filter(param => param && !param.is_hidden) // Фильтруем только видимые параметры
    .forEach(param => {
      if (param && param.data && Array.isArray(param.data)) {
        param.data.forEach(point => {
          if (point && point.date) {
            if (!dateMap[point.date]) {
              dateMap[point.date] = {};
            }
            // Сохраняем оригинальное значение (включая null) для корректного прерывания графика
            dateMap[point.date][param.id] = point.value;

            // Сохраняем tasks_count (берем максимальное значение среди параметров)
            if (typeof point.tasks_count === 'number') {
              tasksCountMap[point.date] = Math.max(tasksCountMap[point.date] || 0, point.tasks_count);
            }
          }
        });
      }
    });
  
  // Для режима дней - генерируем все даты в диапазоне
  if (stepMode === 'days') {
    // Генерируем все даты от from_date до to_date
    const allDates = generateAllDatesInRange(chartData.from_date, chartData.to_date);

    // Получаем ID всех видимых параметров
    const visibleParamIds = chartData.parameters
      .filter(param => param && !param.is_hidden)
      .map(param => param.id);

    // Создаем результат со всеми датами, заполняя пропуски null
    let result = allDates.map(date => {
      const dataForDate = dateMap[date] || {};
      const point: any = { date };

      visibleParamIds.forEach(paramId => {
        point[paramId] = dataForDate[paramId] !== undefined ? dataForDate[paramId] : null;
      });

      // Добавляем tasks_count для этой даты
      if (tasksCountMap[date]) {
        point._tasksCount = tasksCountMap[date];
      }

      return point;
    });

    if (selectedDateTab === 'week') {
      // Для таба "Неделя" форматируем дни как дни недели
      result = result.map(item => ({
        ...item,
        date: formatWeekdayLabel(item.date)
      }));
    }

    return result;
  }
  
  // Для режима недель/месяцев - группируем данные
  if (stepMode === 'weeks' || stepMode === 'months') {
    // Генерируем все периоды в диапазоне
    const allPeriods = generateAllPeriods(chartData.from_date, chartData.to_date, stepMode);

    // Группируем данные по периодам
    const periodDataMap: {[periodKey: string]: Array<{[paramId: number]: number | null}>} = {};
    // Карта для суммирования tasks_count по периодам
    const periodTasksCountMap: {[periodKey: string]: number} = {};

    Object.keys(dateMap).forEach(date => {
      const dateObj = new Date(date + 'T00:00:00');
      // Нормализуем дату для сравнения (только дата, без времени)
      const dateOnly = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());

      // Находим период для этой даты
      const period = allPeriods.find(p => {
        const periodStartOnly = new Date(p.periodStart.getFullYear(), p.periodStart.getMonth(), p.periodStart.getDate());
        const periodEndOnly = new Date(p.periodEnd.getFullYear(), p.periodEnd.getMonth(), p.periodEnd.getDate());
        return dateOnly >= periodStartOnly && dateOnly <= periodEndOnly;
      });

      if (period) {
        if (!periodDataMap[period.periodKey]) {
          periodDataMap[period.periodKey] = [];
        }
        periodDataMap[period.periodKey].push(dateMap[date]);

        // Суммируем tasks_count для периода
        if (tasksCountMap[date]) {
          periodTasksCountMap[period.periodKey] = (periodTasksCountMap[period.periodKey] || 0) + tasksCountMap[date];
        }
      }
    });

    // Получаем все видимые параметры
    const visibleParams = chartData.parameters.filter(param => param && !param.is_hidden);

    // Создаем результат: одна точка на период
    const result = allPeriods.map(period => {
      const periodDays = periodDataMap[period.periodKey] || [];
      const resultPoint: any = {
        date: formatLocalDateYYYYMMDD(period.periodStart), // Используем начало периода как дату
        _periodLabel: period.periodLabel,
        _periodKey: period.periodKey,
        _periodStart: formatLocalDateYYYYMMDD(period.periodStart),
        _periodEnd: formatLocalDateYYYYMMDD(period.periodEnd)
      };

      // Вычисляем среднее значение для каждого параметра
      visibleParams.forEach(param => {
        const avgValue = calculatePeriodAverage(periodDays, param.id);
        resultPoint[param.id] = avgValue;
      });

      // Добавляем суммарный tasks_count для периода
      if (periodTasksCountMap[period.periodKey]) {
        resultPoint._tasksCount = periodTasksCountMap[period.periodKey];
      }

      return resultPoint;
    });

    return result;
  }
  
  return [];
};

// Функция для создания карты значений, которые нужно скрыть (только null значения)
const createNullValuesMap = (chartData: ChartDataResponse | null) => {
  const nullMap: {[date: string]: {[paramId: number]: boolean}} = {};
  
  // Проверяем, что chartData не null и имеет параметры
  if (!chartData || !chartData.parameters || !Array.isArray(chartData.parameters)) {
    return nullMap;
  }
  
  // Проходим только по видимым параметрам (is_hidden = false)
  chartData.parameters
    .filter(param => param && !param.is_hidden) // Фильтруем только видимые параметры
    .forEach(param => {
      if (param && param.data && Array.isArray(param.data)) {
        param.data.forEach(point => {
          if (point && point.date) {
            if (!nullMap[point.date]) {
              nullMap[point.date] = {};
            }
            // Отмечаем только null значения - такие точки скрываем
            nullMap[point.date][param.id] = point.value === null;
          }
        });
      }
    });
  
  return nullMap;
};

// Функция для определения, показывать ли точку на графике
const shouldShowDot = (nullValuesMap: {[date: string]: {[paramId: number]: boolean}}, paramId: number, date: string): boolean => {
  // Проверяем, есть ли информация о null значениях для этой даты и параметра
  if (!nullValuesMap[date] || !(paramId in nullValuesMap[date])) {
    return true; // Если нет информации, показываем точку (это реальные данные)
  }

  const wasNull = nullValuesMap[date][paramId];

  // Если оригинальное значение было null, не показываем точку
  return !wasNull;
};

// Функция для поиска mode_question_id с датой
const findDateQuestionId = (questions: ModeQuestion[]): number | null => {
  if (!questions?.length) return null;

  // Ищем по context содержащим "datetime" (наиболее специфичный)
  const byDatetime = questions.find(q =>
    q.context?.toLowerCase().includes('datetime')
  );
  if (byDatetime) return byDatetime.id;

  // Ищем по short_name содержащим "дата"
  const byName = questions.find(q =>
    q.short_name?.toLowerCase().includes('дата') ||
    q.short_name?.toLowerCase().includes('date')
  );
  if (byName) return byName.id;

  // Fallback: первый question (обычно это дата)
  return questions[0]?.id || null;
};

// Компонент для отображения данных конкретного графика
export interface ChartDataDisplayProps {
  chartId: number;
  chartName: string;
  chartData: ChartDataResponse | null;
  error?: string;
  isLoading: boolean;
  modeQuestions?: ModeQuestion[];
  onParameterToggle?: (chartId: number, parameterId: number, isHidden: boolean) => Promise<void>;
  stepMode?: 'days' | 'weeks' | 'months';
  selectedDateTab?: string;
  fillHeight?: boolean; // Растягивать на всю высоту контейнера (для виджетов дашборда)
  chartFilters?: ChartFilterData[]; // Фильтры графика для передачи при клике на точку
  onPointClick?: (data: ChartPointClickData) => void; // Callback при клике на точку графика
}

export const ChartDataDisplay: React.FC<ChartDataDisplayProps> = ({
  chartId,
  chartName,
  chartData,
  error,
  isLoading,
  modeQuestions = [],
  onParameterToggle,
  stepMode = 'days',
  selectedDateTab,
  fillHeight = false,
  chartFilters = [],
  onPointClick,
}) => {
  const containerHeightClass = fillHeight ? "h-full" : "h-[300px]";

  if (isLoading) {
    return (
      <div className={`${containerHeightClass} flex items-center justify-center`}>
        <div className="flex flex-col items-center gap-[12px]">
          <svg
            className="animate-spin h-6 w-6 text-[#0177FB]"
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
          <span className="text-[#67758F] text-[12px]">
            Загружаем данные графика...
          </span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`${containerHeightClass} flex items-center justify-center`}>
        <div className="bg-[#FFF0F0] border border-[#FF4B55] rounded-[8px] p-[15px] max-w-[300px]">
          <p className="text-[#FF4B55] text-[14px] font-medium">Ошибка загрузки данных</p>
          <p className="text-[#67758F] text-[12px] mt-[5px]">{error}</p>
        </div>
      </div>
    );
  }

  if (!chartData || !chartData.parameters || chartData.parameters.length === 0) {
    return (
      <div className={`${containerHeightClass} flex items-center justify-center`}>
        <div className="text-center text-[#67758F] text-[14px]">
          <p>Нет данных для отображения</p>
          <p className="text-[12px] mt-1">
            Данные для графика "{chartName}" отсутствуют за выбранный период
          </p>
        </div>
      </div>
    );
  }

  // Преобразуем данные для библиотеки графиков
  const chartDataForLibrary = transformChartDataForLibrary(chartData, stepMode, selectedDateTab);

  // Состояние для отслеживания активной (hover) точки на графике
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // Состояние для отслеживания ширины контейнера графика
  const [chartWidth, setChartWidth] = useState<number>(0);
  const chartContainerRef = useRef<HTMLDivElement>(null);

  // Отслеживаем ширину контейнера графика
  useEffect(() => {
    const container = chartContainerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setChartWidth(entry.contentRect.width);
      }
    });

    resizeObserver.observe(container);

    // Установить начальную ширину
    setChartWidth(container.clientWidth);

    return () => resizeObserver.disconnect();
  }, []);

  // Рассчитывает оптимальное количество тиков на основе ширины
  const calculateMaxTicks = useCallback((containerWidth: number, mode: string): number => {
    if (containerWidth === 0) return 7; // Fallback

    // Примерная ширина метки в пикселях (с учётом минимального отступа)
    const labelWidths: Record<string, number> = {
      days: 38,      // "DD.MM" + минимальный отступ (шрифт 11px)
      weeks: 85,     // "DD.MM-DD.MM" + отступ
      months: 65,    // "янв 2024" + отступ
    };

    const labelWidth = labelWidths[mode] || 50;
    const availableWidth = containerWidth - 60; // Вычитаем padding оси Y

    const maxTicks = Math.floor(availableWidth / labelWidth);

    // Ограничиваем минимум и максимум
    return Math.max(3, Math.min(maxTicks, 15));
  }, []);

  // Создаем карту null значений
  const nullValuesMap = createNullValuesMap(chartData);
  
  // Создаем массив тиков для оси X с учетом stepMode
  const xAxisTicks = (() => {
    const totalPoints = chartDataForLibrary.length;
    
    if (stepMode === 'weeks' || stepMode === 'months') {
      // Для недель/месяцев показываем все периоды (у нас уже одна точка на период)
      const periodTicks: string[] = [];
      
      chartDataForLibrary.forEach((item: any) => {
        if (item._periodLabel && item.date) {
          periodTicks.push(item.date);
        }
      });
      
      // Для режима месяцев: рассчитываем динамически количество тиков
      if (stepMode === 'months') {
        const maxMonthTicks = chartWidth > 0 ? calculateMaxTicks(chartWidth, 'months') : 12;
        if (periodTicks.length <= maxMonthTicks) {
          return periodTicks;
        }
        // Если больше maxMonthTicks месяцев, используем динамическое распределение
        const step = (periodTicks.length - 1) / (maxMonthTicks - 1);
        const ticks = [];
        
        // Всегда показываем первый период
        ticks.push(periodTicks[0]);
        
        // Равномерно распределяем промежуточные периоды
        for (let i = 1; i < maxMonthTicks - 1; i++) {
          const index = Math.round(i * step);
          if (index < periodTicks.length && !ticks.includes(periodTicks[index])) {
            ticks.push(periodTicks[index]);
          }
        }

        // Всегда показываем последний период
        if (periodTicks.length > 1 && !ticks.includes(periodTicks[periodTicks.length - 1])) {
          ticks.push(periodTicks[periodTicks.length - 1]);
        }

        return ticks;
      }

      // Для недель: рассчитываем динамически количество тиков
      if (stepMode === 'weeks') {
        const maxWeekTicks = chartWidth > 0 ? calculateMaxTicks(chartWidth, 'weeks') : 7;
        if (periodTicks.length <= maxWeekTicks) {
          return periodTicks;
        }
        // Если больше maxWeekTicks недель, выбираем равномерно распределенные
        const step = (periodTicks.length - 1) / (maxWeekTicks - 1);
        const ticks = [];

        // Всегда показываем первый период
        ticks.push(periodTicks[0]);

        // Равномерно распределяем промежуточные периоды
        for (let i = 1; i < maxWeekTicks - 1; i++) {
          const index = Math.round(i * step);
          if (index < periodTicks.length && !ticks.includes(periodTicks[index])) {
            ticks.push(periodTicks[index]);
          }
        }

        // Всегда показываем последний период
        if (periodTicks.length > 1 && !ticks.includes(periodTicks[periodTicks.length - 1])) {
          ticks.push(periodTicks[periodTicks.length - 1]);
        }

        return ticks;
      }
      
      return periodTicks;
    } else {
      // Для дней показываем стандартную логику
      // Рассчитываем динамически количество тиков на основе ширины контейнера
      const maxDates = chartWidth > 0 ? calculateMaxTicks(chartWidth, 'days') : (fillHeight ? 10 : 7);

      if (totalPoints <= maxDates) {
        return chartDataForLibrary.map(item => item.date);
      }

      // Используем равномерный шаг (через 1, через 2, через 3 и т.д.)
      // Это гарантирует одинаковые пропуски между метками
      const step = Math.ceil(totalPoints / maxDates);
      const ticks: string[] = [];

      // Показываем каждую step-ую дату начиная с первой
      for (let i = 0; i < totalPoints; i += step) {
        ticks.push(chartDataForLibrary[i].date);
      }

      return ticks;
    }
  })();

  // Обработчик изменения чекбокса
  const handleParameterToggle = useCallback(async (parameterId: number, isHidden: boolean) => {
    if (onParameterToggle) {
      try {
        await onParameterToggle(chartId, parameterId, isHidden);
      } catch (error) {
        logger.error("Ошибка при изменении видимости параметра:", error);
      }
    }
  }, [chartId, onParameterToggle]);

  // Определяем тип данных для оси Y (берем из первого параметра)
  const dataType = chartData.parameters.length > 0 ? chartData.parameters[0].data_type : 'percent';
  const isPercentData = dataType === 'percent';

  // Вычисляем максимальную длину текста для определения padding
  const getMaxTextLength = () => {
    let maxLength = 0;
    xAxisTicks.forEach((tickValue) => {
      const dataPoint = chartDataForLibrary.find((item: any) => item.date === tickValue) as any;
      let text = '';
      if (stepMode === 'weeks' || stepMode === 'months') {
        if (dataPoint && dataPoint._periodLabel) {
          text = dataPoint._periodLabel;
        }
      } else {
        text = formatDateLabelForAxis(tickValue, dataPoint);
      }
      // Примерная ширина символа ~7px для fontSize 12
      const textWidth = text.length * 7;
      if (textWidth > maxLength) {
        maxLength = textWidth;
      }
    });
    return maxLength;
  };

  // Вычисляем padding для оси X на основе максимальной длины текста
  // Для виджетов (fillHeight) используем минимальный padding
  const maxTextWidth = getMaxTextLength();
  let xAxisPadding = fillHeight
    ? Math.max(5, Math.ceil(maxTextWidth / 3))
    : Math.max(20, Math.ceil(maxTextWidth / 2));

  // Для режима месяцев с 12 тиками увеличиваем padding, чтобы избежать наложения
  if (stepMode === 'months' && xAxisTicks.length >= 10) {
    xAxisPadding = Math.max(xAxisPadding, fillHeight ? 15 : 30);
  }

  // Кастомный компонент для тиков оси X, чтобы длинный текст не обрезался
  const CustomXAxisTick = ({ x, y, payload }: any) => {
    // Находим точку данных
    const dataPoint = chartDataForLibrary.find((item: any) => item.date === payload.value) as any;
    
    // Форматируем текст
    let text = '';
    if (stepMode === 'weeks' || stepMode === 'months') {
      if (dataPoint && dataPoint._periodLabel && xAxisTicks.includes(payload.value)) {
        text = dataPoint._periodLabel;
      }
    } else {
      if (xAxisTicks.includes(payload.value)) {
        text = formatDateLabelForAxis(payload.value, dataPoint);
      }
    }
    
    // Используем 'middle' для всех элементов, чтобы они центрировались относительно тика
    // Это обеспечит равномерное распределение по всей ширине
    return (
      <g transform={`translate(${x},${y})`}>
        <text
          x={0}
          y={0}
          dy={16}
          textAnchor="middle"
          fill="#415170"
          fontSize={11}
          style={{ overflow: 'visible' }}
        >
          {text}
        </text>
      </g>
    );
  };

  // Отображаем реальный график
  return (
    <div className={`w-full ${fillHeight ? 'h-full flex flex-col' : ''}`}>
      <div ref={chartContainerRef} className={`w-full ${fillHeight ? 'flex-1 min-h-0' : 'pl-[16px] pr-[24px] pt-[20px]'}`}>
        <ResponsiveContainer width="100%" height={fillHeight ? "100%" : 100}>
          <ComposedChart
            data={chartDataForLibrary}
            margin={{ top: 10, right: 0, bottom: 0, left: 8 }}
            onMouseMove={(state: any) => {
              if (state && state.activeTooltipIndex !== undefined) {
                setActiveIndex(state.activeTooltipIndex);
              }
            }}
            onMouseLeave={() => setActiveIndex(null)}
          >
            <defs>
              {chartData.parameters
                .filter(param => !param.is_hidden) // Фильтруем только видимые параметры
                .map((param) => (
                  <linearGradient key={param.id} id={`gradient-${param.id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={param.color} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={param.color} stopOpacity={0.05}/>
                  </linearGradient>
                ))}
            </defs>
            <CartesianGrid strokeDasharray="0" stroke="#E5F2FF" vertical={false} horizontalPoints={[]} />
            <XAxis
              dataKey="date"
              stroke="#415170"
              fontSize={11}
              ticks={xAxisTicks}
              interval={0}
              angle={0}
              tickMargin={4}
              minTickGap={stepMode === 'months' && xAxisTicks.length >= 10 ? 10 : 15}
              padding={{ left: xAxisPadding, right: xAxisPadding }}
              allowDuplicatedCategory={false}
              tick={<CustomXAxisTick />}
              axisLine={false}
            />
            <YAxis
              stroke="#415170"
              fontSize={12}
              tickFormatter={(value) => isPercentData ? `${value}%` : `${value}`}
              dy={-5}
              axisLine={false}
              tickLine={false}
              width={fillHeight ? 36 : 52}
              tick={(props: any) => {
                const { x, y, payload } = props;
                const text = isPercentData ? `${payload.value}%` : `${payload.value}`;
                return (
                  <g transform={`translate(${x},${y})`}>
                    <text
                      x={0}
                      y={0}
                      dy={4}
                      textAnchor="end"
                      fill="#415170"
                      fontSize={12}
                      style={{ overflow: 'visible' }}
                    >
                      {text}
                    </text>
                  </g>
                );
              }}
            />
            <Tooltip
              content={<CustomTooltip modeQuestions={modeQuestions} chartData={{...chartData, chartDataForLibrary} as any} dataType={dataType} stepMode={stepMode} />}
              cursor={false}
            />
            {/* Customized компонент для hover-эффекта - покрывает ровно область Y-оси от 0 до max */}
            <Customized
              component={(props: any) => {
                if (activeIndex === null || !chartDataForLibrary[activeIndex]) return null;

                const { xAxisMap, yAxisMap } = props;
                const xAxis = xAxisMap && Object.values(xAxisMap)[0] as any;
                const yAxis = yAxisMap && Object.values(yAxisMap)[0] as any;

                if (!xAxis || !yAxis || !xAxis.scale || !yAxis.scale) return null;

                const activeDate = chartDataForLibrary[activeIndex].date;
                const x = xAxis.scale(activeDate);

                // Получаем Y-координаты для начала (max) и конца (0) Y-оси
                const yDomain = yAxis.scale.domain();
                const yMin = yDomain[0]; // Обычно 0
                const yMax = yDomain[1]; // Максимальное значение (например, 60)

                // Конвертируем значения оси в пиксельные координаты
                const yTop = yAxis.scale(yMax);    // Y-координата для максимума
                const yBottom = yAxis.scale(yMin); // Y-координата для 0

                const bandWidth = 30; // Ширина полосы hover-эффекта в пикселях
                const height = yBottom - yTop;

                if (isNaN(x) || isNaN(yTop) || isNaN(height) || height <= 0) return null;

                return (
                  <rect
                    x={x - bandWidth / 2}
                    y={yTop}
                    width={bandWidth}
                    height={height}
                    fill="rgba(232, 232, 232, 0.21)"
                  />
                );
              }}
            />
            {/* Пунктирные линии для соединения точек через пустые значения */}
            {chartData.parameters
              .filter(param => !param.is_hidden)
              .map((param) => (
                <Line
                  key={`dashed-${param.id}`}
                  type="linear"
                  dataKey={param.id.toString()}
                  stroke={param.color}
                  strokeWidth={1}
                  strokeDasharray="5 5"
                  connectNulls={true}
                  dot={false}
                  activeDot={false}
                  isAnimationActive={false}
                />
              ))}
            {/* Основные линии с заливкой и точками - рендерим ПОСЛЕ Line чтобы точки были поверх пунктира */}
            {chartData.parameters
              .filter(param => !param.is_hidden)
              .map((param) => (
                <Area
                  key={param.id}
                  type="linear"
                  dataKey={param.id.toString()}
                  stroke={param.color}
                  fill={`url(#gradient-${param.id})`}
                  strokeWidth={1}
                  connectNulls={false}
                  dot={(props: any) => {
                    const { payload, cx, cy } = props;

                    // Для режима недель/месяцев показываем точку для каждого периода (если есть значение)
                    if (stepMode === 'weeks' || stepMode === 'months') {
                      if (payload && payload[param.id] !== null && payload[param.id] !== undefined) {
                        return <circle key={`dot-${param.id}-${payload.date || 'unknown'}`} cx={cx} cy={cy} r={4} fill="white" strokeWidth={2} stroke={param.color} />;
                      }
                      return <g key={`empty-dot-${param.id}-${payload?.date || 'unknown'}`} />;
                    }

                    // Для режима дней проверяем, нужно ли показывать точку
                    if (payload && shouldShowDot(nullValuesMap, param.id, payload.date)) {
                      return <circle key={`dot-${param.id}-${payload.date || 'unknown'}`} cx={cx} cy={cy} r={4} fill="white" strokeWidth={2} stroke={param.color} />;
                    }
                    // Возвращаем пустой фрагмент для скрытия точки
                    return <g key={`empty-dot-${param.id}-${payload?.date || 'unknown'}`} />;
                  }}
                  activeDot={(props: any) => {
                    const { payload, cx, cy } = props;

                    // Обработчик клика на точке
                    const handlePointClick = () => {
                      if (onPointClick && chartData) {
                        const dateQId = findDateQuestionId(modeQuestions);

                        onPointClick({
                          date: payload.date,
                          periodStart: payload._periodStart,
                          periodEnd: payload._periodEnd,
                          reportId: chartData.chart.report_id,
                          dateQuestionId: dateQId,
                          chartFilters: chartFilters,
                          chartId: chartId,
                          parameterId: param.id,
                        });
                      }
                    };

                    const cursorStyle = onPointClick ? 'pointer' : 'default';

                    // Для режима недель/месяцев показываем активную точку если есть значение
                    if (stepMode === 'weeks' || stepMode === 'months') {
                      if (payload && payload[param.id] !== null && payload[param.id] !== undefined) {
                        return (
                          <circle
                            key={`active-dot-${param.id}-${payload.date || 'unknown'}`}
                            cx={cx}
                            cy={cy}
                            r={5}
                            fill="white"
                            stroke={param.color}
                            strokeWidth={2}
                            style={{ cursor: cursorStyle }}
                            onClick={handlePointClick}
                          />
                        );
                      }
                      return <g key={`empty-active-dot-${param.id}-${payload?.date || 'unknown'}`} />;
                    }
                    // Для режима дней
                    if (payload && shouldShowDot(nullValuesMap, param.id, payload.date)) {
                      return (
                        <circle
                          key={`active-dot-${param.id}-${payload.date || 'unknown'}`}
                          cx={cx}
                          cy={cy}
                          r={5}
                          fill="white"
                          stroke={param.color}
                          strokeWidth={2}
                          style={{ cursor: cursorStyle }}
                          onClick={handlePointClick}
                        />
                      );
                    }
                    // Возвращаем пустой фрагмент для скрытия активной точки
                    return <g key={`empty-active-dot-${param.id}-${payload?.date || 'unknown'}`} />;
                  }}
                  isAnimationActive={false}
                />
              ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Чекбоксы для управления параметрами */}
      <div className={`${fillHeight ? 'flex-shrink-0 pt-[20px]' : 'px-[16px] pb-[16px]'}`}>
        <div className={`flex flex-wrap justify-start ${fillHeight ? 'gap-[15px]' : 'gap-[12px]'}`}>
          {chartData.parameters.map((param) => {
            const modeQuestionId = param.mode_question_id;
            const parameterName = modeQuestionId ? getParameterName(modeQuestionId, modeQuestions) : "Без названия";
            const isChecked = !param.is_hidden; // Если is_hidden = true, то чекбокс не отмечен
            
            // Функция для определения цвета галочки на основе яркости фона
            const getCheckmarkColor = (backgroundColor: string) => {
              // Конвертируем hex в RGB
              const hex = backgroundColor.replace('#', '');
              const r = parseInt(hex.substr(0, 2), 16);
              const g = parseInt(hex.substr(2, 2), 16);
              const b = parseInt(hex.substr(4, 2), 16);
              
              // Вычисляем яркость по формуле
              const brightness = (r * 299 + g * 587 + b * 114) / 1000;
              
              // Если яркость больше 128, фон светлый - используем черный цвет
              // Если яркость меньше 128, фон темный - используем белый цвет
              return brightness > 128 ? '#000000' : '#FFFFFF';
            };
            
            return (
              <label key={param.id} className="flex items-center gap-[6px] cursor-pointer">
                {/* Кастомный чекбокс */}
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={(e) => handleParameterToggle(param.id, !e.target.checked)}
                    className="sr-only" // Скрываем стандартный input
                  />
                  <div
                    className={`w-[14px] h-[14px] rounded-[2px] border-[1px] transition-all duration-200 ${
                      isChecked
                        ? "border-transparent"
                        : "border-[#D1D5DB] bg-[#FFFFFF]"
                    }`}
                    style={{
                      backgroundColor: isChecked ? param.color : 'transparent',
                    }}
                  >
                    {/* Иконка галочки для активного состояния */}
                    {isChecked && (
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 10 10"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="absolute top-[2px] left-[2px]"
                      >
                        <path
                          d="M8.5 2.5L3.75 7.25L1.5 5"
                          stroke={getCheckmarkColor(param.color)}
                          strokeWidth="1.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </div>
                </div>
                <span className={`${fillHeight ? 'text-[10px] text-black' : 'text-[12px] text-[#415170]'}`}>
                  {parameterName}
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const ChartExample: React.FC<ChartExampleProps> = ({
  className = "",
  charts = [],
  isLoading = false,
  error = null,
  onChartDeleted,
  onChartEdit,
  onChartsReordered,
  chartsData = {},
  isLoadingChartsData = {},
  chartsDataError = {},
  modeQuestions = [],
  onRefreshChartData,
  stepMode = 'days',
  selectedDateTab,
}) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isDeletingChart, setIsDeletingChart] = useState<number | null>(null);
  const [draggedChart, setDraggedChart] = useState<ChartData | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dragOverPosition, setDragOverPosition] = useState<'before' | 'after' | null>(null);
  const [isUpdatingOrder, setIsUpdatingOrder] = useState<boolean>(false);
  const [autoScrollInterval, setAutoScrollInterval] = useState<number | null>(null);
  // Локальная копия данных графиков для немедленного обновления UI
  const [localChartsData, setLocalChartsData] = useState<{[chartId: number]: ChartDataResponse}>(chartsData);
  const containerRef = useRef<HTMLDivElement>(null);

  // Синхронизируем локальные данные с пропсами при изменении
  // Используем умную синхронизацию, чтобы не перезаписывать локальные изменения is_hidden
  useEffect(() => {
    setLocalChartsData(prev => {
      const updated = { ...prev };
      
      // Обновляем данные для каждого графика из chartsData
      Object.keys(chartsData).forEach(chartIdStr => {
        const chartId = parseInt(chartIdStr);
        const newChartData = chartsData[chartId];
        
        if (newChartData) {
          // Если у нас уже есть локальные данные для этого графика
          if (updated[chartId]) {
            // Сохраняем локальные значения is_hidden для параметров
            const localParameters = updated[chartId].parameters;
            const updatedParameters = newChartData.parameters.map((newParam: ChartParameter) => {
              // Ищем соответствующий параметр в локальных данных
              const localParam = localParameters.find(p => p.id === newParam.id);
              
              // Если нашли локальный параметр, сохраняем его is_hidden
              if (localParam) {
                return {
                  ...newParam,
                  is_hidden: localParam.is_hidden, // Сохраняем локальное значение is_hidden
                };
              }
              
              // Если не нашли - используем новое значение
              return newParam;
            });
            
            // Обновляем данные графика, сохраняя локальные is_hidden
            updated[chartId] = {
              ...newChartData,
              parameters: updatedParameters,
            };
          } else {
            // Если локальных данных нет - просто добавляем новые
            updated[chartId] = newChartData;
          }
        }
      });
      
      return updated;
    });
  }, [chartsData]);

  // Показ toast уведомления
  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  // Функция автоскролла
  const handleAutoScroll = useCallback((clientY: number) => {
    if (!containerRef.current) return;
    
    const container = containerRef.current;
    const containerRect = container.getBoundingClientRect();
    const scrollThreshold = 100; // Зона для начала автоскролла (100px от края)
    const scrollSpeed = 5; // Скорость скролла
    
    // Очищаем предыдущий интервал
    if (autoScrollInterval) {
      clearInterval(autoScrollInterval);
      setAutoScrollInterval(null);
    }
    
    let scrollDirection = 0;
    
    // Определяем направление скролла
    if (clientY - containerRect.top < scrollThreshold) {
      scrollDirection = -scrollSpeed; // Скролл вверх
    } else if (containerRect.bottom - clientY < scrollThreshold) {
      scrollDirection = scrollSpeed; // Скролл вниз
    }
    
    if (scrollDirection !== 0) {
      const interval = window.setInterval(() => {
        container.scrollBy(0, scrollDirection);
      }, 16); // ~60fps
      
      setAutoScrollInterval(interval);
    }
  }, [autoScrollInterval]);

  // Функция остановки автоскролла
  const stopAutoScroll = useCallback(() => {
    if (autoScrollInterval) {
      clearInterval(autoScrollInterval);
      setAutoScrollInterval(null);
    }
  }, [autoScrollInterval]);

  // Функция для обновления порядка графика через API
  const updateChartOrder = useCallback(async (chartId: number, newOrder: number) => {
    try {
      return await patchToApi(`/charts/${chartId}`, { order: newOrder });
    } catch (error) {
      logger.error("Ошибка при обновлении порядка графика:", error);
      throw error;
    }
  }, []);

  // Функция для обновления параметра графика через API
  const updateChartParameter = useCallback(async (chartId: number, parameterId: number, isHidden: boolean) => {
    try {
      const hasParameterData = localChartsData[chartId]?.parameters?.some(
        param => param.id === parameterId && param.data && Array.isArray(param.data) && param.data.length > 0
      );

      setLocalChartsData(prev => {
        const updated = { ...prev };
        if (updated[chartId] && updated[chartId].parameters) {
          updated[chartId] = {
            ...updated[chartId],
            parameters: updated[chartId].parameters.map(param => 
              param.id === parameterId 
                ? { ...param, is_hidden: isHidden }
                : param
            )
          };
        }
        return updated;
      });

      await patchToApi(`/charts/${chartId}/parameters/${parameterId}`, {
        is_hidden: isHidden,
      });

      // Загружаем актуальные данные с сервера ТОЛЬКО если:
      // 1. Показываем параметр (isHidden = false)
      // 2. И данных для параметра еще нет (hasParameterData = false)
      if (!isHidden && !hasParameterData && onRefreshChartData && localChartsData[chartId]) {
        const chartData = localChartsData[chartId];
        await onRefreshChartData(chartId, chartData.from_date, chartData.to_date);
      }
    } catch (error) {
      logger.error("Ошибка при обновлении параметра графика:", error);
      throw error;
    }
  }, [onRefreshChartData, localChartsData]);

  // Обработчики drag-and-drop
  const handleDragStart = useCallback((e: React.DragEvent, chart: ChartData) => {
    setDraggedChart(chart);
    e.dataTransfer.effectAllowed = "move";
    // Устанавливаем кастомный drag image (уменьшенная версия элемента)
    const dragElement = e.currentTarget.closest('.chart-item') as HTMLElement;
    if (dragElement) {
      const clone = dragElement.cloneNode(true) as HTMLElement;
      clone.style.transform = 'scale(0.8)';
      clone.style.opacity = '0.8';
      clone.style.position = 'absolute';
      clone.style.top = '-1000px';
      clone.style.pointerEvents = 'none';
      document.body.appendChild(clone);
      e.dataTransfer.setDragImage(clone, e.nativeEvent.offsetX, e.nativeEvent.offsetY);
      setTimeout(() => document.body.removeChild(clone), 0);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    
    if (!draggedChart) return;
    
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    const position = e.clientY < midY ? 'before' : 'after';
    
    setDragOverIndex(index);
    setDragOverPosition(position);
    
    // Запускаем автоскролл
    handleAutoScroll(e.clientY);
  }, [draggedChart, handleAutoScroll]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    // Проверяем, что мышь действительно покинула элемент, а не перешла на дочерний
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;
    
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
      setDragOverIndex(null);
      setDragOverPosition(null);
    }
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    setDragOverIndex(null);
    setDragOverPosition(null);
    stopAutoScroll(); // Останавливаем автоскролл

    if (!draggedChart || isUpdatingOrder || !dragOverPosition) {
      setDraggedChart(null);
      return;
    }

    const draggedIndex = charts.findIndex(chart => chart.id === draggedChart.id);
    
    // Вычисляем новый индекс на основе позиции drop
    let newIndex = targetIndex;
    if (dragOverPosition === 'after') {
      newIndex = targetIndex + 1;
    }
    
    // Корректируем индекс, если перетаскиваем элемент вниз
    if (draggedIndex < newIndex) {
      newIndex--;
    }
    
    if (draggedIndex === newIndex) {
      setDraggedChart(null);
      return;
    }

    setIsUpdatingOrder(true);

    try {
      // Создаем новый массив с перемещенным элементом
      const newCharts = [...charts];
      const [movedChart] = newCharts.splice(draggedIndex, 1);
      newCharts.splice(newIndex, 0, movedChart);

      // Пересчитываем order для всех затронутых графиков
      const updatedCharts = newCharts.map((chart, index) => ({
        ...chart,
        order: index + 1
      }));

      // Определяем диапазон индексов, которые нужно обновить
      const minIndex = Math.min(draggedIndex, newIndex);
      const maxIndex = Math.max(draggedIndex, newIndex);
      
      // Обновляем порядок только для затронутых графиков
      const chartsToUpdate = updatedCharts.slice(minIndex, maxIndex + 1);
      
      // Отправляем запросы для обновления порядка
      await Promise.all(
        chartsToUpdate.map(chart => 
          updateChartOrder(chart.id, chart.order)
        )
      );

      // Уведомляем родительский компонент об изменении порядка
      onChartsReordered?.(updatedCharts);
      
      showToast("Порядок графиков обновлен");
    } catch (error) {
      logger.error("Ошибка при изменении порядка графиков:", error);
      showToast("Ошибка при изменении порядка графиков");
    } finally {
      setDraggedChart(null);
      setIsUpdatingOrder(false);
    }
  }, [charts, draggedChart, isUpdatingOrder, dragOverPosition, updateChartOrder, onChartsReordered, showToast, stopAutoScroll]);

  // Обработчик завершения drag (для очистки состояний)
  const handleDragEnd = useCallback(() => {
    setDraggedChart(null);
    setDragOverIndex(null);
    setDragOverPosition(null);
    stopAutoScroll();
  }, [stopAutoScroll]);

  // Cleanup автоскролла при размонтировании компонента
  useEffect(() => {
    return () => {
      if (autoScrollInterval) {
        clearInterval(autoScrollInterval);
      }
    };
  }, [autoScrollInterval]);

  // Функция для удаления графика через API
  const deleteChart = useCallback(async (chartId: number) => {
    try {
      await deleteFromApi(`/charts/${chartId}`);
      return true;
    } catch (error) {
      logger.error("Ошибка при удалении графика:", error);
      throw error;
    }
  }, []);

  const handleDeleteChart = useCallback(
    async (chartId: number) => {
      setIsDeletingChart(chartId);

      try {
        await deleteChart(chartId);
        showToast("График успешно удален");

        // Вызываем callback для обновления списка графиков
        if (onChartDeleted) {
          onChartDeleted(chartId);
        }
      } catch (error) {
        logger.error("Ошибка при удалении графика:", error);
        showToast("Ошибка при удалении графика");
      } finally {
        setIsDeletingChart(null);
      }
    },
    [deleteChart, showToast, onChartDeleted]
  );

  // Если нет графиков, показываем пустые графики
  const hasCharts = charts.length > 0;

  // Показываем загрузку
  if (isLoading) {
    return (
      <div className={`flex flex-col gap-[10px] ${className}`}>
        <div className="bg-white rounded-[10px] shadow-sm">
          <h3 className="text-[14px] font-semibold text-[#415170] mx-[14px] my-[8px]">
            Загрузка графиков...
          </h3>
          <div className="h-[300px] flex items-center justify-center">
            <div className="flex flex-col items-center gap-[12px]">
              <svg
                className="animate-spin h-6 w-6 text-[#0177FB]"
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
              <span className="text-[#67758F] text-[12px]">
                Загружаем графики
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Показываем ошибку
  if (error) {
    return (
      <div className={`flex flex-col gap-[10px] ${className}`}>
        <div className="bg-white rounded-[10px] shadow-sm">
          <h3 className="text-[14px] font-semibold text-[#415170] mx-[14px] my-[8px]">
            Ошибка загрузки
          </h3>
          <div className="h-[300px] flex items-center justify-center">
            <div className="bg-[#FFF0F0] border border-[#FF4B55] rounded-[8px] p-[15px] max-w-[300px]">
              <p className="text-[#FF4B55] text-[14px] font-medium">Ошибка</p>
              <p className="text-[#67758F] text-[12px] mt-[5px]">{error}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`flex flex-col gap-[10px] ${className}`}>
      {hasCharts ? (
        // Отображаем реальные графики
        charts.map((chart, index) => {
          // Используем localChartsData для немедленного обновления UI
          const chartData = localChartsData[chart.id];
          const isLoadingData = isLoadingChartsData[chart.id];
          const dataError = chartsDataError[chart.id];
          const isDragging = draggedChart?.id === chart.id;
          const isDragOver = dragOverIndex === index;
          const showDropIndicatorBefore = isDragOver && dragOverPosition === 'before';
          const showDropIndicatorAfter = isDragOver && dragOverPosition === 'after';
          
          return (
            <React.Fragment key={chart.id}>
              {/* Индикатор вставки сверху */}
              {showDropIndicatorBefore && (
                <div className="h-[4px] bg-[#0177FB] rounded-full mx-4 transition-all duration-200" />
              )}
              
              <div 
                className={`chart-item bg-white rounded-[10px] shadow-sm transition-all duration-200 ${
                  isDragging ? 'opacity-30 scale-95 cursor-grabbing mx-4 my-2' : 'opacity-100 scale-100'
                } ${isUpdatingOrder ? 'pointer-events-none opacity-70' : ''}`}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, index)}
                style={{ cursor: isDragging ? 'grabbing' : 'default' }}
              >
                {/* шапка графика с названием, иконкой перетаскивания и действием удаления */}
                <div className="w-full flex items-center justify-between px-[14px] py-[8px] pb-[4px]">
                  <div className="gap-[8px] flex items-center">
                    <DragIcon 
                      onDragStart={(e) => handleDragStart(e, chart)}
                      onDragEnd={handleDragEnd}
                      isDragging={isDragging}
                      isUpdatingOrder={isUpdatingOrder}
                    />
                    <p className="text-[14px] font-semibold text-[#415170]">
                      {chart.name}
                    </p>
                  </div>
                  <ActionButton
                    chartId={chart.id}
                    onDelete={handleDeleteChart}
                    onEdit={onChartEdit}
                    isDeleting={isDeletingChart === chart.id}
                  />
                </div>
                
                {/* Отображаем данные графика */}
                <ChartDataDisplay
                  chartId={chart.id}
                  chartName={chart.name}
                  chartData={chartData || null}
                  error={dataError}
                  isLoading={isLoadingData}
                  modeQuestions={modeQuestions}
                  onParameterToggle={updateChartParameter}
                  stepMode={stepMode}
                  selectedDateTab={selectedDateTab}
                />
              </div>
              
              {/* Индикатор вставки снизу */}
              {showDropIndicatorAfter && (
                <div className="h-[4px] bg-[#0177FB] rounded-full mx-4 transition-all duration-200" />
              )}
            </React.Fragment>
          );
        })
      ) : (
        // Показываем заглушку если нет графиков
        <div className="bg-white rounded-[10px] shadow-sm">
          <h3 className="text-[14px] font-semibold text-[#415170] mx-[14px] my-[8px]">
            Графики
          </h3>
          <div className="h-[300px] flex items-center justify-center">
            <div className="text-center text-[#67758F] text-[14px]">
              <p>Графики не найдены</p>
              <p className="text-[12px] mt-1">
                Создайте график чтобы увидеть данные
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Toast уведомления */}
      {toastMessage && (
        <div className="fixed bottom-[20px] left-[50%] translate-x-[-50%] bg-[#FFFFFF] text-[#415170] px-[24px] py-[12px] rounded-[8px] shadow-lg z-50 transition-all duration-300 transform translate-x-0 opacity-100">
          <p className="text-[12px] font-medium">{toastMessage}</p>
        </div>
      )}
    </div>
  );
};

export default ChartExample;