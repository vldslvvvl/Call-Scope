/**
 * Утилиты для работы с датами в приложении
 */

export interface DateRange {
  from_date: string;
  to_date: string;
}

/**
 * Форматирует дату в формат YYYY-MM-DD
 */
const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Возвращает диапазон дат на основе выбранного таба
 */
export const getDateRangeByTab = (selectedTab: string): DateRange => {
  const today = new Date();
  const todayStr = formatDate(today);

  switch (selectedTab) {
    case 'today':
      return {
        from_date: todayStr,
        to_date: todayStr
      };

    case 'yesterday': {
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      const yesterdayStr = formatDate(yesterday);
      return {
        from_date: yesterdayStr,
        to_date: yesterdayStr
      };
    }

    case 'week': {
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay() + 1); // Понедельник
      const weekEnd = new Date(today);
      weekEnd.setDate(weekStart.getDate() + 6); // Воскресенье
      
      return {
        from_date: formatDate(weekStart),
        to_date: formatDate(weekEnd)
      };
    }

    case 'month': {
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      
      return {
        from_date: formatDate(monthStart),
        to_date: formatDate(monthEnd)
      };
    }

    case 'quarter': {
      const currentMonth = today.getMonth();
      const quarterStartMonth = Math.floor(currentMonth / 3) * 3;
      
      const quarterStart = new Date(today.getFullYear(), quarterStartMonth, 1);
      const quarterEnd = new Date(today.getFullYear(), quarterStartMonth + 3, 0);
      
      return {
        from_date: formatDate(quarterStart),
        to_date: formatDate(quarterEnd)
      };
    }

    case 'custom':
      // Для кастомного диапазона будем использовать сегодняшнюю дату
      // В реальном приложении эти значения будут передаваться из DateTabSelector
      return {
        from_date: todayStr,
        to_date: todayStr
      };

    default:
      return {
        from_date: todayStr,
        to_date: todayStr
      };
  }
};

/**
 * Возвращает диапазон дат для кастомного периода
 */
export const getCustomDateRange = (fromDate: string, toDate: string): DateRange => {
  return {
    from_date: fromDate,
    to_date: toDate
  };
};

// === Утилиты для StepMode (группировка по дням/неделям/месяцам) ===

export type StepMode = 'days' | 'weeks' | 'months';

/**
 * Вычисляет разницу в днях между двумя датами (включительно)
 */
export const calculateDaysDifference = (fromDate: string, toDate: string): number => {
  if (!fromDate || !toDate) return 0;
  const from = new Date(fromDate);
  const to = new Date(toDate);
  return Math.ceil(Math.abs(to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)) + 1;
};

/**
 * Определяет доступные опции группировки на основе диапазона дат
 * - 7+ дней: "По неделям"
 * - 30+ дней: "По месяцам"
 */
export const getAvailableStepModes = (fromDate: string, toDate: string): StepMode[] => {
  const daysDiff = calculateDaysDifference(fromDate, toDate);
  if (daysDiff < 7) return ['days'];
  if (daysDiff < 30) return ['days', 'weeks'];
  return ['days', 'weeks', 'months'];
};

/**
 * Проверяет, нужно ли показывать селектор шага (диапазон >= 7 дней)
 */
export const shouldShowStepModeSelector = (fromDate: string, toDate: string): boolean => {
  return calculateDaysDifference(fromDate, toDate) >= 7;
};

/**
 * Возвращает корректный stepMode с учетом доступных опций
 */
export const getValidStepMode = (current: StepMode, fromDate: string, toDate: string): StepMode => {
  const available = getAvailableStepModes(fromDate, toDate);
  return available.includes(current) ? current : 'days';
};

