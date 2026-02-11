/**
 * Утилиты для работы с фильтрами
 *
 * Содержит функции для:
 * - Форматирования значений фильтров для отправки на backend
 * - Трансформации фильтров из backend формата в UI формат
 * - Проверки типов фильтров
 */

import type { ModeQuestion } from '../components/CallTable/types';

// ==================== TYPES ====================

/** Тип фильтра в UI */
export type FilterType = 'date' | 'number' | 'text' | 'list' | 'question';

/** Локальный фильтр (UI) */
export interface FilterItemBase {
  id: string;
  name: string;
  filterType: FilterType;
  operator: string;
  value: string;
  valueTo?: string;
  questionId?: number;
}

/** Загруженный фильтр с бэкенда */
export interface LoadedFilterBase {
  id: number;
  table_settings_id: number;
  mode_question_id: number;
  operation: string;
  value: string;
}

// ==================== FUNCTIONS ====================

/**
 * Форматирование значения фильтра для отправки на backend
 *
 * Устраняет дублирование из sendFiltersToBackend и updateExistingFilters.
 * - Для диапазона дат формирует формат dd.mm.yyyy-dd.mm.yyyy
 * - Для multiple_choice оставляет JSON строку как есть
 *
 * @param filter - Локальный фильтр
 * @param modeQuestions - Список вопросов режима
 * @returns Отформатированное значение для API
 */
export function formatFilterValueForBackend(
  filter: FilterItemBase,
  modeQuestions?: ModeQuestion[]
): string {
  // Для диапазона дат формируем специальный формат dd.mm.yyyy-dd.mm.yyyy
  if (
    filter.filterType === 'date' &&
    filter.operator === 'range' &&
    filter.valueTo
  ) {
    const firstDate = filter.value;
    const secondDate = filter.valueTo;
    const dateRegex = /^([0-9]{2})\.([0-9]{2})\.([0-9]{4})$/;
    if (dateRegex.test(firstDate) && dateRegex.test(secondDate)) {
      return `${firstDate}-${secondDate}`;
    }
  }

  // Для multiple_choice фильтров значение уже в правильном формате
  if (filter.questionId && modeQuestions) {
    const question = modeQuestions.find((q) => q.id === filter.questionId);
    let isMultipleChoice = question?.answer_type === 'multiple_choice';

    if (!isMultipleChoice) {
      try {
        const parsed = JSON.parse(filter.value);
        isMultipleChoice = Array.isArray(parsed);
      } catch {
        // Не JSON массив
      }
    }

    if (isMultipleChoice) {
      return filter.value; // Уже JSON строка
    }
  }

  return filter.value;
}

/**
 * Трансформация LoadedFilter в FilterItem
 *
 * Устраняет дублирование из loadViewFilters и applyFiltersFromBatch.
 * - Определяет filterType по answer_format и operation
 * - Парсит диапазон дат в value/valueTo
 * - Обрабатывает multiple_choice фильтры
 *
 * @param loadedFilter - Фильтр с бэкенда
 * @param index - Индекс фильтра в списке
 * @param modeQuestions - Список вопросов режима
 * @returns Локальный фильтр для UI
 */
export function transformBackendFilterToLocal(
  loadedFilter: LoadedFilterBase,
  index: number,
  modeQuestions?: ModeQuestion[]
): FilterItemBase {
  const question = modeQuestions?.find(
    (q) => q.id === loadedFilter.mode_question_id
  );

  let filterType: FilterType = 'text';
  let valueTo: string | undefined;

  // Сначала определяем тип по операции даты независимо от answer_format
  if (
    loadedFilter.operation === 'range' ||
    loadedFilter.operation === 'exact_date' ||
    loadedFilter.operation === 'last_x_days'
  ) {
    filterType = 'date';
    if (
      loadedFilter.operation === 'range' &&
      loadedFilter.value.includes('-')
    ) {
      const [, value2] = loadedFilter.value.split('-');
      valueTo = value2;
    }
  } else if (question) {
    // Иначе определяем тип по answer_format
    switch (question.answer_format) {
      case 'percentage':
      case 'number':
      case 'число':
        filterType = 'number';
        break;
      case 'answer_variant':
      case 'rating':
      case 'numbered_list':
      case 'unordered_list':
        filterType = 'list';
        break;
      default:
        filterType = 'text';
        break;
    }
  }

  // Обрабатываем значение в зависимости от типа фильтра
  let processedValue = loadedFilter.value;

  // Для фильтров типа "date" с диапазоном (формат dd.mm.yyyy-dd.mm.yyyy)
  if (filterType === 'date' && loadedFilter.value.includes('-')) {
    processedValue = loadedFilter.value.split('-')[0];
  } else {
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
      question?.answer_type === 'multiple_choice' ||
      (question?.answer_format === 'answer_variant' &&
        !!question?.answer_options);

    if (isJsonArray || isMultipleChoiceType) {
      // Если это JSON массив или тип указывает на multiple_choice
      processedValue = loadedFilter.value; // Оставляем как есть - это уже JSON строка
      // Обновляем тип фильтра, так как это multiple choice
      filterType = 'list';
    }
  }

  return {
    id: `filter${index + 1}`,
    name: question?.short_name || `Фильтр ${index + 1}`,
    filterType,
    operator: loadedFilter.operation,
    value: processedValue,
    valueTo,
    questionId: loadedFilter.mode_question_id,
  };
}

/**
 * Проверка, является ли фильтр multiple_choice
 *
 * @param filter - Локальный фильтр
 * @param modeQuestions - Список вопросов режима
 * @returns true если фильтр multiple_choice
 */
export function isMultipleChoiceFilter(
  filter: FilterItemBase,
  modeQuestions?: ModeQuestion[]
): boolean {
  if (!filter.questionId) return false;

  const question = modeQuestions?.find((q) => q.id === filter.questionId);
  if (question?.answer_type === 'multiple_choice') return true;

  try {
    const parsed = JSON.parse(filter.value);
    return Array.isArray(parsed);
  } catch {
    return false;
  }
}
