import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import DateRangeCalendar from "./DateRangeCalendar";
import { getDateRangeByTab } from "../../utils/dateUtils";

interface DateTabSelectorProps {
  selectedTab: string;
  onTabSelect: (tab: string) => void;
  onDateRangeChange?: (fromDate: string, toDate: string) => void;
  initialCustomDateRange?: { from: string; to: string };
}

interface TabItem {
  id: string;
  label: string;
}

// Функция для форматирования даты в формат "25 июн"
const formatDateDisplay = (dateString: string): string => {
  if (!dateString) return "";

  const monthNames = [
    "янв",
    "фев",
    "мар",
    "апр",
    "май",
    "июн",
    "июл",
    "авг",
    "сен",
    "окт",
    "ноя",
    "дек",
  ];

  const date = new Date(dateString);
  const day = date.getDate();
  const month = monthNames[date.getMonth()];

  return `${day} ${month}`;
};

const DateTabSelector: React.FC<DateTabSelectorProps> = ({
  selectedTab,
  onTabSelect,
  onDateRangeChange,
  initialCustomDateRange,
}) => {
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customDateRange, setCustomDateRange] = useState({
    from: "",
    to: "",
  });
  
  // Инициализируем savedDateRange датами текущего выбранного таба
  const [savedDateRange, setSavedDateRange] = useState(() => {
    if (selectedTab === 'custom') {
      // Используем начальные даты из props для custom периода (например, из URL)
      if (initialCustomDateRange?.from && initialCustomDateRange?.to) {
        return { from: initialCustomDateRange.from, to: initialCustomDateRange.to };
      }
      return { from: "", to: "" };
    }
    const dateRange = getDateRangeByTab(selectedTab);
    return {
      from: dateRange.from_date,
      to: dateRange.to_date,
    };
  });
  const customTabRef = useRef<HTMLButtonElement>(null);

  // Обновляем savedDateRange при выборе стандартного таба (для отображения в табе "Выбор даты")
  useEffect(() => {
    if (selectedTab !== 'custom') {
      const dateRange = getDateRangeByTab(selectedTab);
      setSavedDateRange({
        from: dateRange.from_date,
        to: dateRange.to_date,
      });
    }
  }, [selectedTab]);

  // Уведомляем родительский компонент об изменении диапазона дат
  useEffect(() => {
    if (onDateRangeChange) {
      if (selectedTab === 'custom' && savedDateRange.from && savedDateRange.to) {
        // Для кастомного диапазона используем сохраненные даты
        onDateRangeChange(savedDateRange.from, savedDateRange.to);
      } else {
        // Для стандартных табов используем утилиты
        const dateRange = getDateRangeByTab(selectedTab);
        onDateRangeChange(dateRange.from_date, dateRange.to_date);
      }
    }
  }, [selectedTab, savedDateRange, onDateRangeChange]);

  const tabs: TabItem[] = [
    { id: "today", label: "Сегодня" },
    { id: "yesterday", label: "Вчера" },
    { id: "week", label: "Неделя" },
    { id: "month", label: "Месяц" },
    { id: "quarter", label: "Квартал" },
    { id: "custom", label: "Выбор даты" },
  ];

  const handleTabClick = (tabId: string) => {
    if (tabId === "custom") {
      setShowDatePicker(!showDatePicker);
      // Загружаем сохраненные даты при открытии календаря
      if (!showDatePicker && savedDateRange.from && savedDateRange.to) {
        setCustomDateRange(savedDateRange);
      }
    } else {
      setShowDatePicker(false);
    }
    onTabSelect(tabId);
  };

  const handleDateRangeSelect = (startDate: string, endDate: string) => {
    setCustomDateRange({
      from: startDate,
      to: endDate,
    });
  };

  const handleApplyDateRange = (startDate: string, endDate: string) => {
    setSavedDateRange({
      from: startDate,
      to: endDate,
    });
    setCustomDateRange({
      from: startDate,
      to: endDate,
    });
    setShowDatePicker(false);
  };

  const handleCancelDateRange = () => {
    setShowDatePicker(false);
    // Возвращаем к сохраненным значениям
    setCustomDateRange(savedDateRange);
  };

  const getTabLabel = (tab: TabItem) => {
    if (tab.id === "custom") {
      // Показываем даты из выбранного таба или сохраненного диапазона
      if (savedDateRange.from && savedDateRange.to) {
        const fromFormatted = formatDateDisplay(savedDateRange.from);
        const toFormatted = formatDateDisplay(savedDateRange.to);
        return `${fromFormatted} - ${toFormatted}`;
      }
      // Если нет сохраненного диапазона, показываем даты текущего выбранного таба
      if (selectedTab !== 'custom') {
        const dateRange = getDateRangeByTab(selectedTab);
        if (dateRange.from_date && dateRange.to_date) {
          const fromFormatted = formatDateDisplay(dateRange.from_date);
          const toFormatted = formatDateDisplay(dateRange.to_date);
          return `${fromFormatted} - ${toFormatted}`;
        }
      }
    }
    return tab.label;
  };

  return (
    <div className="flex items-center">
      {/* Табы */}
      <div
        className="flex items-center gap-[10px] p-[4px] bg-[#F6F6F6] rounded-[8px]"
      >
        {tabs.map((tab, index) => (
          <React.Fragment key={tab.id}>
            <button
              ref={tab.id === "custom" ? customTabRef : null}
              onClick={() => handleTabClick(tab.id)}
              className={`px-[6px] py-[4px] rounded-[8px] font-['Montserrat'] font-medium text-[12px] transition-colors relative flex items-center gap-1 ${
                selectedTab === tab.id
                  ? "bg-[#0177FB] text-white font-semibold"
                  : "text-[#415170] hover:bg-[#EFF6FF] hover:text-[#0177FB]"
              }`}
            >
              {getTabLabel(tab)}
              {tab.id === "custom" && (
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 23 22"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className={`transition-transform duration-200 ${
                    showDatePicker ? "rotate-90" : "rotate-[270deg]"
                  }`}
                  style={{
                    flexShrink: 0,
                  }}
                >
                  <path
                    d="M14.9043 5L8.9043 11L14.9043 17"
                    stroke={selectedTab === tab.id ? "#FFFFFF" : "#415170"}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              )}

              {/* Всплывающий календарь */}
              {tab.id === "custom" &&
                showDatePicker &&
                createPortal(
                  <div
                    className="date-range-calendar fixed z-50"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      top: customTabRef.current
                        ? customTabRef.current.getBoundingClientRect().bottom + 8
                        : 0,
                      left: customTabRef.current
                        ? customTabRef.current.getBoundingClientRect().left
                        : 0,
                    }}
                  >
                    <DateRangeCalendar
                      onDateRangeSelect={handleDateRangeSelect}
                      onApply={handleApplyDateRange}
                      onCancel={handleCancelDateRange}
                      initialStartDate={customDateRange.from}
                      initialEndDate={customDateRange.to}
                    />
                  </div>,
                  document.body
                )}
            </button>
            {/* Разделитель между табами */}
            {index < tabs.length - 1 && (
              <div className="w-0 h-[6.6px] border-l border-[#E5E7EB]" />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Системное отображение текущего диапазона дат */}
      {/* <div className="mt-3 px-2 py-2 bg-[#F8FBFF] rounded-[6px] border border-[#E5F2FF]">
        <div className="flex items-center gap-2 text-[#67758F] text-[12px] font-['Montserrat'] font-medium">
          <span>Период:</span>
          <span className="text-[#0177FB] font-semibold">
            {currentDateRange.from_date === currentDateRange.to_date
              ? formatFullDateDisplay(currentDateRange.from_date)
              : `${formatFullDateDisplay(currentDateRange.from_date)} - ${formatFullDateDisplay(currentDateRange.to_date)}`
            }
          </span>
        </div>
        <div className="text-[10px] text-[#9CA3AF] mt-1">
          Формат данных: {currentDateRange.from_date} → {currentDateRange.to_date}
        </div>
      </div> */}
    </div>
  );
};

export default DateTabSelector;