import React, { useState } from "react";

interface DateRangeCalendarProps {
  onDateRangeSelect: (startDate: string, endDate: string) => void;
  onApply: (startDate: string, endDate: string) => void;
  onCancel: () => void;
  initialStartDate?: string;
  initialEndDate?: string;
}

// Названия месяцев
const MONTH_NAMES = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];


// Компонент стрелочки
const ArrowIcon = ({
  direction,
  className = "",
}: {
  direction: "left" | "right";
  className?: string;
}) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d={direction === "left" ? "M15 18L9 12L15 6" : "M9 18L15 12L9 6"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// Компонент крестика
const CloseIcon = ({ className = "" }: { className?: string }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M18 6L6 18M6 6L18 18"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const DateRangeCalendar: React.FC<DateRangeCalendarProps> = ({
  onDateRangeSelect,
  onApply,
  onCancel,
  initialStartDate = "",
  initialEndDate = "",
}) => {
  // Определяем центральный месяц из initialStartDate или используем текущий месяц
  const getInitialMonth = () => {
    if (initialStartDate) {
      const date = new Date(initialStartDate);
      return { year: date.getFullYear(), month: date.getMonth() };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  };

  const initialMonth = getInitialMonth();
  const [currentYear, setCurrentYear] = useState(initialMonth.year);
  const [currentMonth, setCurrentMonth] = useState(initialMonth.month);
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [startDateInput, setStartDateInput] = useState(initialStartDate);
  const [endDateInput, setEndDateInput] = useState(initialEndDate);

  // Вычисляем три месяца для отображения: предыдущий, текущий, следующий
  const getDisplayMonths = () => {
    const months = [];
    
    // Предыдущий месяц
    let prevYear = currentYear;
    let prevMonth = currentMonth - 1;
    if (prevMonth < 0) {
      prevMonth = 11;
      prevYear = currentYear - 1;
    }
    months.push({ year: prevYear, month: prevMonth });
    
    // Текущий месяц (центральный)
    months.push({ year: currentYear, month: currentMonth });
    
    // Следующий месяц
    let nextYear = currentYear;
    let nextMonth = currentMonth + 1;
    if (nextMonth > 11) {
      nextMonth = 0;
      nextYear = currentYear + 1;
    }
    months.push({ year: nextYear, month: nextMonth });
    
    return months;
  };

  const displayMonths = getDisplayMonths();

  // Функция для получения дней в месяце
  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  // Функция для получения первого дня недели месяца (0 = воскресенье)
  const getFirstDayOfMonth = (year: number, month: number) => {
    const day = new Date(year, month, 1).getDay();
    return day === 0 ? 6 : day - 1; // Делаем понедельник первым днем недели
  };

  // Функция для форматирования даты в YYYY-MM-DD
  const formatDate = (year: number, month: number, day: number) => {
    const monthStr = (month + 1).toString().padStart(2, "0");
    const dayStr = day.toString().padStart(2, "0");
    return `${year}-${monthStr}-${dayStr}`;
  };

  // Функция для сравнения дат
  const compareDates = (date1: string, date2: string) => {
    return new Date(date1).getTime() - new Date(date2).getTime();
  };

  // Проверка, находится ли дата в диапазоне
  const isDateInRange = (year: number, month: number, day: number) => {
    if (!startDate || !endDate) return false;
    const currentDate = formatDate(year, month, day);
    return (
      compareDates(currentDate, startDate) >= 0 &&
      compareDates(currentDate, endDate) <= 0
    );
  };

  // Проверка, является ли дата начальной или конечной
  const isDateSelected = (year: number, month: number, day: number) => {
    const currentDate = formatDate(year, month, day);
    return currentDate === startDate || currentDate === endDate;
  };

  // Обработчик клика по дню
  const handleDayClick = (year: number, month: number, day: number) => {
    const clickedDate = formatDate(year, month, day);

    if (!startDate || (startDate && endDate)) {
      // Начинаем новый выбор
      setStartDate(clickedDate);
      setEndDate("");
      setStartDateInput(clickedDate);
      setEndDateInput("");
    } else if (startDate && !endDate) {
      // Выбираем конечную дату
      if (compareDates(clickedDate, startDate) >= 0) {
        setEndDate(clickedDate);
        setEndDateInput(clickedDate);
        onDateRangeSelect(startDate, clickedDate);
      } else {
        // Если выбрана дата раньше начальной, меняем местами
        setEndDate(startDate);
        setStartDate(clickedDate);
        setStartDateInput(clickedDate);
        setEndDateInput(startDate);
        onDateRangeSelect(clickedDate, startDate);
      }
    }
  };

  // Переключение месяцев
  const handleMonthChange = (direction: "prev" | "next") => {
    let newYear = currentYear;
    let newMonth = currentMonth;

    if (direction === "next") {
      newMonth = currentMonth + 1;
      if (newMonth > 11) {
        newMonth = 0;
        newYear = currentYear + 1;
      }
    } else {
      newMonth = currentMonth - 1;
      if (newMonth < 0) {
        newMonth = 11;
        newYear = currentYear - 1;
      }
    }

    setCurrentYear(newYear);
    setCurrentMonth(newMonth);
  };

  // Функция для валидации года (только 20XX)
  const validateAndFormatDate = (dateString: string): string => {
    if (!dateString) return dateString;

    const [year, month, day] = dateString.split("-");
    if (year && !year.startsWith("20")) {
      // Если год не начинается с 20, корректируем его
      const correctedYear = "20" + year.slice(-2);
      return `${correctedYear}-${month}-${day}`;
    }
    return dateString;
  };

  // Обработчики инпутов
  const handleStartDateInputChange = (value: string) => {
    const validatedValue = validateAndFormatDate(value);
    setStartDateInput(validatedValue);
    if (validatedValue) {
      setStartDate(validatedValue);
      if (endDate && compareDates(validatedValue, endDate) > 0) {
        setEndDate("");
        setEndDateInput("");
      }
    }
  };

  const handleEndDateInputChange = (value: string) => {
    const validatedValue = validateAndFormatDate(value);
    setEndDateInput(validatedValue);
    if (validatedValue && startDate) {
      if (compareDates(validatedValue, startDate) >= 0) {
        setEndDate(validatedValue);
        onDateRangeSelect(startDate, validatedValue);
      }
    }
  };

  // Обработчики кнопок
  const handleApply = () => {
    if (startDate && endDate) {
      onApply(startDate, endDate);
    }
  };

  const handleCancel = () => {
    onCancel();
  };

  // Рендер календаря месяца
  const renderMonth = (year: number, month: number) => {
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);
    const days = [];

    // Пустые ячейки для выравнивания
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="w-8 h-8" />);
    }

    // Дни месяца
    for (let day = 1; day <= daysInMonth; day++) {
      const isSelected = isDateSelected(year, month, day);
      const isInRange = isDateInRange(year, month, day);
      const isToday =
        new Date().getFullYear() === year &&
        new Date().getMonth() === month &&
        new Date().getDate() === day;

      days.push(
        <button
          key={day}
          onClick={() => handleDayClick(year, month, day)}
          className={`
            w-[25px] h-[25px] flex items-center justify-center text-[12px] transition-colors relative
            ${
              isSelected
                ? "bg-[#0177FB] text-white font-medium z-[1000] rounded-[8px]"
                : isInRange
                ? "bg-[#EFF6FF] text-[#0177FB] rounded-[0px]"
                : isToday
                ? "bg-[transparent] text-[#0177FB] font-medium"
                : "text-[#415170] hover:bg-[#F8FBFF]"
            }
          `}
        >
          {day}
        </button>
      );
    }

    return (
      <div className="border border-[#EFF6FF] rounded-[8px] p-[10px] bg-white">
        <div className="flex items-center justify-center bg-[#EFF6FF] rounded-[8px] py-[8px] mx-[8px]">
          <p className="text-center font-['Montserrat'] font-regular text-[12px] text-[#0177FB] leading-[100%]">
            {MONTH_NAMES[month]} {year}
          </p>
        </div>
        <div className="w-full h-[1px] bg-[#EFF6FF] my-[10px]"></div>

        {/* Дни недели */}
        <div className="grid grid-cols-7 gap-1">
          {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((day) => (
            <div
              key={day}
              className="w-[25px] h-[25px] flex items-center justify-center text-xs font-medium text-[#67758F]"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Календарная сетка */}
        <div className="grid grid-cols-7">{days}</div>
      </div>
    );
  };

  return (
    <div className="w-[700px] bg-white rounded-lg shadow-lg border border-[#EBEDF1] overflow-hidden">
      {/* Заголовок календаря */}
      <div className="bg-[#F3F7FF] w-full p-[10px] flex items-center justify-between">
        <div className="flex items-center gap-[4px]">
          <svg
            width="21"
            height="21"
            viewBox="0 0 21 21"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M13.4277 3.30859C13.7203 3.30885 13.958 3.54626 13.958 3.83887V4.81836H14.1494C16.1987 4.81836 17.8604 6.47998 17.8604 8.5293V14.5107C17.8603 16.56 16.1987 18.2217 14.1494 18.2217H6.27344C4.22418 18.2217 2.5626 16.56 2.5625 14.5107V8.5293C2.5625 6.47998 4.22412 4.81836 6.27344 4.81836H6.46484V3.83887C6.46484 3.54624 6.70253 3.3088 6.99512 3.30859C7.28788 3.30859 7.52539 3.54611 7.52539 3.83887V4.81836H12.8975V3.83887C12.8975 3.54611 13.135 3.30859 13.4277 3.30859ZM6.27344 5.87891C4.80964 5.87891 3.62305 7.0655 3.62305 8.5293V14.5107C3.62314 15.9745 4.8097 17.1611 6.27344 17.1611H14.1494C15.6131 17.1611 16.7997 15.9745 16.7998 14.5107V8.5293C16.7998 7.0655 15.6132 5.87891 14.1494 5.87891H13.958V6.88477C13.9579 7.17732 13.7202 7.41479 13.4277 7.41504C13.135 7.41504 12.8975 7.17747 12.8975 6.88477V5.87891H7.52539V6.88477C7.52536 7.1775 7.28786 7.41504 6.99512 7.41504C6.70255 7.41483 6.46488 7.17737 6.46484 6.88477V5.87891H6.27344ZM14.6025 8.63672C15.1879 8.63676 15.663 9.11188 15.6631 9.69727V15.1992C15.663 15.7847 15.188 16.2597 14.6025 16.2598H5.82031C5.23484 16.2598 4.75984 15.7847 4.75977 15.1992V9.69727C4.75978 9.11175 5.2348 8.63672 5.82031 8.63672H14.6025ZM5.82031 15.1992H8.04102V12.9785H5.82031V15.1992ZM9.10156 15.1992H11.3213V12.9785H9.10156V15.1992ZM12.3828 15.1992H14.6025V12.9785H12.3828V15.1992ZM5.82031 11.918H8.04102V9.69727H5.82031V11.918ZM9.10156 11.918H11.3213V9.69727H9.10156V11.918ZM12.3828 11.918H14.6025V9.69727H12.3828V11.918Z"
              fill="#415170"
            />
          </svg>

          <p className="font-semibold text-[14px] text-[#415170]">Выбор даты</p>
        </div>
        <button
          onClick={handleCancel}
          className="p-1 hover:bg-[#F8FBFF] rounded-lg transition-colors"
        >
          <CloseIcon className="w-5 h-5 text-[#67758F] hover:text-[#415170]" />
        </button>
      </div>

      {/* Инпуты для выбора диапазона и навигация */}
      <div className="flex p-[10px] justify-between items-center w-full">
        <div className="flex gap-[4px]">
          <div className="flex flex-col">
            <input
              type="date"
              value={startDateInput}
              min="2000-01-01"
              max="2099-12-31"
              onChange={(e) => handleStartDateInputChange(e.target.value)}
              className="leading-[100%] bg-[#F6F6F6] px-[10px] py-[6px] border border-[transparent] rounded-[6px] text-[12px] text-[#415170] focus:border-[#0177FB] focus:outline-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
            />
          </div>
          <div className="flex flex-col">
            <input
              type="date"
              value={endDateInput}
              min="2000-01-01"
              max="2099-12-31"
              onChange={(e) => handleEndDateInputChange(e.target.value)}
              className="leading-[100%] bg-[#F6F6F6] px-[10px] py-[6px] border border-[transparent] rounded-[6px] text-[12px] text-[#415170] focus:border-[#0177FB] focus:outline-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
            />
          </div>
        </div>
        <div className="flex items-center gap-[4px]">
          <button
            onClick={() => handleMonthChange("prev")}
            className="hover:bg-[#0177FB] rounded-[8px] bg-[#EFF6FF] transition-colors w-[28px] h-[28px] items-center justify-center text-[#67758F] hover:text-[#FFFFFF]"
          >
            <ArrowIcon direction="left" className="m-auto" />
          </button>
          <button
            onClick={() => handleMonthChange("next")}
            className="hover:bg-[#0177FB] rounded-[8px] bg-[#EFF6FF] transition-colors w-[28px] h-[28px] text-[#67758F] hover:text-[#FFFFFF]"
          >
            <ArrowIcon direction="right" className="m-auto" />
          </button>
        </div>
      </div>
      <div className="w-full h-[1px] bg-[#EFF6FF] mx-[10px]"></div>
      {/* Три месяца подряд */}
      <div className="grid grid-cols-3 gap-[10px] p-[10px]">
        {displayMonths.map(({ year, month }, index) => (
          <div key={`${year}-${month}-${index}`}>{renderMonth(year, month)}</div>
        ))}
      </div>

      {/* Футер с кнопками */}
      <div className="flex justify-end py-[10px] border-t border-[#F3F7FF] mx-[10px]">
        <button
          onClick={handleApply}
          disabled={!startDate || !endDate}
          className="w-full px-4 py-2 bg-[#0177FB] text-white rounded-[6px] font-['Montserrat'] font-medium text-[14px] hover:bg-[#0164D1] transition-colors disabled:bg-[#CCCCCC] disabled:cursor-not-allowed"
        >
          Применить
        </button>
      </div>
    </div>
  );
};

export default DateRangeCalendar;
