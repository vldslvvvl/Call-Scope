import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSmartDropdownPosition } from '../../hooks/useSmartDropdownPosition';

interface DatePickerModalProps {
  value: string; // YYYY-MM-DD format
  onChange: (date: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string; // Дополнительные классы для wrapper
  buttonClassName?: string; // Дополнительные классы для кнопки
}

/**
 * Кастомный DatePicker в стиле дизайна Figma
 * Использует нативный формат дат (YYYY-MM-DD) для value
 */
const DatePickerModal: React.FC<DatePickerModalProps> = ({
  value,
  onChange,
  disabled = false,
  placeholder = 'Дата',
  className = '',
  buttonClassName = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    if (value) {
      const parsed = new Date(value);
      return isNaN(parsed.getTime()) ? new Date() : parsed;
    }
    return new Date();
  });

  const triggerRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);

  // Умное позиционирование dropdown
  const dropdownPosition = useSmartDropdownPosition({
    triggerRef,
    dropdownRef: portalRef,
    isOpen,
    dimensions: { height: 350, minWidth: 217, maxWidth: 217, matchTriggerWidth: false, offset: 4 },
  });

  // Обновление текущего месяца при открытии
  useEffect(() => {
    if (isOpen) {
      if (value) {
        const parsed = new Date(value);
        if (!isNaN(parsed.getTime())) {
          setCurrentMonth(parsed);
        } else {
          setCurrentMonth(new Date());
        }
      } else {
        setCurrentMonth(new Date());
      }
    }
  }, [isOpen, value]);

  // Закрытие при клике вне
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const isClickInsideTrigger = triggerRef.current?.contains(target);
      const isClickInsidePortal = portalRef.current?.contains(target);

      if (!isClickInsideTrigger && !isClickInsidePortal) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleToggle = () => {
    if (disabled) return;
    setIsOpen(!isOpen);
  };

  const handleDateSelect = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    onChange(`${year}-${month}-${day}`);
    setIsOpen(false);
  };

  const handlePrevMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  // Форматирование даты для отображения
  const formatDisplayDate = (dateStr: string): string => {
    if (!dateStr) return placeholder;
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return placeholder;

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  };

  // Название месяца на русском
  const getMonthName = (date: Date): string => {
    const months = [
      'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
      'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
    ];
    return months[date.getMonth()];
  };

  // Генерация дней календаря
  const generateCalendarDays = (): Array<{ date: Date; isCurrentMonth: boolean }> => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    // Первый день недели (0 = воскресенье, преобразуем в 0 = понедельник)
    const firstDayWeekday = (firstDayOfMonth.getDay() + 6) % 7;

    const days: Array<{ date: Date; isCurrentMonth: boolean }> = [];

    // Дни предыдущего месяца
    for (let i = firstDayWeekday - 1; i >= 0; i--) {
      const date = new Date(year, month, -i);
      days.push({ date, isCurrentMonth: false });
    }

    // Дни текущего месяца
    for (let day = 1; day <= lastDayOfMonth.getDate(); day++) {
      const date = new Date(year, month, day);
      days.push({ date, isCurrentMonth: true });
    }

    // Дни следующего месяца (до заполнения 35 или 42 ячеек)
    const remainingCells = 35 - days.length;
    for (let day = 1; day <= remainingCells; day++) {
      const date = new Date(year, month + 1, day);
      days.push({ date, isCurrentMonth: false });
    }

    return days;
  };

  const calendarDays = generateCalendarDays();
  const selectedDate = value ? new Date(value) : null;

  // Проверка, выбрана ли дата
  const isDateSelected = (date: Date): boolean => {
    if (!selectedDate || isNaN(selectedDate.getTime())) return false;
    return (
      date.getDate() === selectedDate.getDate() &&
      date.getMonth() === selectedDate.getMonth() &&
      date.getFullYear() === selectedDate.getFullYear()
    );
  };

  // Проверка, является ли дата сегодняшней
  const isToday = (date: Date): boolean => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  return (
    <div ref={triggerRef} className={`min-w-[100px] ${className}`}>
      {/* Триггер */}
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        className={`relative w-full h-[36px] px-[6px] bg-white border border-[#EDEDED] rounded-r-[4px] font-['Montserrat'] text-[12px] focus:outline-none focus:ring-1 focus:ring-[#0177FB] flex items-center gap-[4px] transition-colors ${
          disabled
            ? 'bg-[#F9FAFB] cursor-not-allowed opacity-60'
            : 'cursor-pointer hover:bg-[#F9FAFB] hover:border-[#0177FB]/30 hover:z-10'
        } ${buttonClassName}`}
      >
        {/* Иконка календаря */}
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className="flex-shrink-0">
          <rect x="3" y="4" width="14" height="13" rx="2" stroke="#0177FB" strokeWidth="1.5" />
          <path d="M3 7H17M6 2V5M14 2V5" stroke="#0177FB" strokeWidth="1.5" strokeLinecap="round" />
        </svg>

        <span className={`flex-1 text-left overflow-hidden text-ellipsis whitespace-nowrap ${value ? 'text-[#0177FB] font-medium' : 'text-[#BCBCBC]'}`}>
          {formatDisplayDate(value)}
        </span>

        {/* Стрелка */}
        <svg
          width="10"
          height="6"
          viewBox="0 0 10 6"
          fill="none"
          className={`flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        >
          <path d="M1 1L5 5L9 1" stroke="#7F8899" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Календарь */}
      {isOpen && dropdownPosition && createPortal(
        <div
          ref={portalRef}
          className={`fixed z-[9999] bg-white rounded-[8px] shadow-[0px_0px_4px_rgba(1,119,251,0.2)] border border-[#EFF6FF] overflow-hidden ${
            dropdownPosition.placement === 'up' ? 'origin-bottom' : 'origin-top'
          }`}
          style={{
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
            width: '217px',
          }}
        >
          <div className="flex flex-col gap-[10px] pt-[16px] pb-[20px] px-[2px] relative">
            {/* Навигация месяц/год */}
            <div className="flex items-center gap-[4px] px-[8px]">
              {/* Стрелка влево */}
              <button
                type="button"
                onClick={handlePrevMonth}
                className="w-[32px] h-[32px] flex items-center justify-center hover:bg-[#F9FAFB] rounded-[4px] transition-colors"
              >
                <svg width="7" height="7" viewBox="0 0 7 7" fill="none" className="rotate-90">
                  <path d="M1 1L3.5 3.5L6 1" stroke="#0177FB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              {/* Месяц и год */}
              <div className="bg-[#EFF6FF] rounded-[8px] py-[10px] px-[16px] text-center">
                <p className="font-['Montserrat'] text-[12px] text-[#0177FB] whitespace-nowrap">
                  {getMonthName(currentMonth)} {currentMonth.getFullYear()}
                </p>
              </div>

              {/* Стрелка вправо */}
              <button
                type="button"
                onClick={handleNextMonth}
                className="w-[32px] h-[32px] flex items-center justify-center hover:bg-[#F9FAFB] rounded-[4px] transition-colors"
              >
                <svg width="7" height="7" viewBox="0 0 7 7" fill="none" className="-rotate-90">
                  <path d="M1 1L3.5 3.5L6 1" stroke="#0177FB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            {/* Разделитель */}
            <div className="h-[1px] bg-[#EFF6FF]" />

            {/* Календарная сетка */}
            <div className="px-[8px]">
              <div className="grid grid-cols-7 gap-x-[10px] gap-y-[12px]">
                {/* Заголовки дней недели */}
                {['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map((day) => (
                  <div key={day} className="font-['Montserrat'] font-medium text-[12px] text-[#0177FB] text-center">
                    {day}
                  </div>
                ))}

                {/* Дни */}
                {calendarDays.map((dayObj, index) => {
                  const isSelected = isDateSelected(dayObj.date);
                  const isTodayDate = isToday(dayObj.date);
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleDateSelect(dayObj.date)}
                      className={`relative font-['Montserrat'] text-[12px] text-center transition-colors ${
                        isSelected
                          ? 'font-semibold text-white'
                          : dayObj.isCurrentMonth
                          ? 'font-medium text-[#415170] hover:bg-[#EFF6FF] rounded-[8px]'
                          : 'font-medium text-[#CACACA]'
                      }`}
                    >
                      {/* Фон для выбранной даты */}
                      {isSelected && (
                        <span className="absolute inset-0 -left-[2px] -top-[2px] w-[24px] h-[24px] bg-[#0177FB] rounded-[8px]" />
                      )}
                      {/* Обводка для текущей даты */}
                      {isTodayDate && !isSelected && (
                        <span className="absolute inset-0 -left-[2px] -top-[2px] w-[24px] h-[24px] border border-[#0177FB] rounded-[8px]" />
                      )}
                      <span className="relative">{dayObj.date.getDate()}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default DatePickerModal;
