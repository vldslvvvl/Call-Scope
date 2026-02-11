/**
 * Общие типы для фильтров виджетов (графики, number widgets)
 * Единый источник правды для всех типов фильтров
 */

import { ModeQuestion } from '../components/CreateChartModalNew/types';

// =====================================================
// БАЗОВЫЕ ТИПЫ
// =====================================================

/** Базовый интерфейс фильтра (общий для chart и number widget) */
export interface BaseFilter {
  id: number;
  /** ID фильтра из API (только для режима редактирования) */
  apiId?: number;
  questionId: number | null;
  operator: string;
  value: string;
  valueTo?: string; // Для диапазона дат
}

/** Типы данных для фильтрации */
export type FilterDataType =
  | 'string'
  | 'integer'
  | 'percent'
  | 'date'
  | 'multiple_choice'
  | 'list_of_values';

/** Операция фильтра */
export interface FilterOperation {
  operation: string;
  display_name: string;
}

// =====================================================
// МАППИНГ ОПЕРАЦИЙ
// =====================================================

/**
 * Маппинг внутренних операций фильтра в API формат (UI -> API)
 * Некоторые операции имеют другие имена в API
 */
export const FILTER_OPERATION_MAP: Record<string, string> = {
  // string / list_of_values
  contains: 'contains',
  not_contains: 'not_contains',
  starts_with: 'starts_with',
  // integer / percent
  equal: 'equal',
  greater_or_equal: 'greater_or_equal',
  less_or_equal: 'less_or_equal',
  // date
  greater_than: 'greater_than',
  less_than: 'less_than',
  range: 'range',
  exact_date: 'exact_date',
  last_x_days: 'last_x_days',
  // multiple_choice
  contains_one_of: 'contains_one_of',
  not_contains_any_of: 'not_contains_any_of',
};

/** Обратный маппинг API операций (API -> UI) */
export const REVERSE_FILTER_OPERATION_MAP: Record<string, string> = {
  contains: 'contains',
  not_contains: 'not_contains',
  starts_with: 'starts_with',
  equal: 'equal',
  greater_or_equal: 'greater_or_equal',
  less_or_equal: 'less_or_equal',
  greater_than: 'greater_than',
  less_than: 'less_than',
  range: 'range',
  exact_date: 'exact_date',
  last_x_days: 'last_x_days',
  contains_one_of: 'contains_one_of',
  not_contains_any_of: 'not_contains_any_of',
};

// =====================================================
// ДЕФОЛТНЫЕ ОПЕРАЦИИ ПО ТИПАМ ДАННЫХ
// =====================================================

/**
 * Операции фильтров по типам данных — ЕДИНСТВЕННЫЙ ИСТОЧНИК ПРАВДЫ
 * Точное соответствие API ответу GET /filter-operations
 */
export const DEFAULT_FILTER_OPERATIONS: Record<FilterDataType, FilterOperation[]> = {
  string: [
    { operation: 'contains', display_name: 'Содержит' },
    { operation: 'not_contains', display_name: 'Не содержит' },
    { operation: 'starts_with', display_name: 'Начинается с' },
  ],
  integer: [
    { operation: 'greater_or_equal', display_name: 'Больше или равно' },
    { operation: 'less_or_equal', display_name: 'Меньше или равно' },
    { operation: 'equal', display_name: 'Равно' },
  ],
  date: [
    { operation: 'greater_than', display_name: 'Дата от' },
    { operation: 'less_than', display_name: 'Дата до' },
    { operation: 'range', display_name: 'Дата от-до' },
    { operation: 'exact_date', display_name: 'Конкретная дата' },
    { operation: 'last_x_days', display_name: 'Последние X дней' },
  ],
  multiple_choice: [
    { operation: 'contains_one_of', display_name: 'Содержит одно из' },
    { operation: 'not_contains_any_of', display_name: 'Не содержит ни одно из' },
  ],
  percent: [
    { operation: 'greater_or_equal', display_name: 'Больше или равно' },
    { operation: 'less_or_equal', display_name: 'Меньше или равно' },
    { operation: 'equal', display_name: 'Равно' },
  ],
  list_of_values: [
    { operation: 'contains', display_name: 'Содержит' },
    { operation: 'not_contains', display_name: 'Не содержит' },
    { operation: 'starts_with', display_name: 'Начинается с' },
  ],
};

// =====================================================
// УТИЛИТЫ
// =====================================================

/**
 * Определить тип данных для фильтрации по answer_type/answer_format
 * Широкий набор типов для фильтров
 */
export const getFilterDataType = (question: ModeQuestion): FilterDataType => {
  const answerType = question.answer_type || question.answer_format;

  // Дата
  if (answerType === 'date') {
    return 'date';
  }

  // Числа
  if (answerType === 'integer' || answerType === 'number' || answerType === 'число') {
    return 'integer';
  }
  if (answerType === 'percent' || answerType === 'percentage') {
    return 'percent';
  }

  // Выбор из вариантов (если есть answer_options)
  if (
    (answerType === 'answer_variant' || answerType === 'multiple_choice') &&
    question.answer_options &&
    (Array.isArray(question.answer_options) ? question.answer_options.length > 0 : true)
  ) {
    return 'multiple_choice';
  }

  // По умолчанию - строка
  return 'string';
};

/**
 * Маппинг оператора из UI в API формат
 */
export const mapFilterOperationToApi = (operation: string): string => {
  return FILTER_OPERATION_MAP[operation] || operation;
};

/**
 * Маппинг оператора из API в UI формат
 */
export const mapFilterOperationFromApi = (operation: string): string => {
  return REVERSE_FILTER_OPERATION_MAP[operation] || operation;
};

/**
 * Получить дефолтный оператор для типа данных
 */
export const getDefaultOperatorForType = (dataType: FilterDataType): string => {
  const operations = DEFAULT_FILTER_OPERATIONS[dataType];
  return operations[0]?.operation || 'contains';
};
