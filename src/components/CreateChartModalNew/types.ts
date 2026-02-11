/**
 * Типы для компонента CreateChartModalNew
 */

// Re-export общих типов фильтров для обратной совместимости
export type { BaseFilter as ChartFilter, FilterDataType, FilterOperation } from '../../types/filters';
export { getFilterDataType } from '../../types/filters';

/** Вопрос из отчёта (mode_question) */
export interface ModeQuestion {
  id: number;
  report_id: number;
  short_name: string;
  question_text: string;
  context?: string;
  /** Варианты ответа - может быть массивом или JSON-строкой */
  answer_options?: string[] | string;
  answer_format?: string | null;
  answer_type?: 'answer_variant' | 'percentage' | 'percent' | 'number' | 'integer' | 'multiple_choice' | 'date' | 'string' | null;
  calc_type?: string | null;
  column_index: number;
}

/** Ответ API со списком вопросов */
export interface ModeQuestionsApiResponse {
  items: ModeQuestion[];
  total_count?: number;
}

/** Фильтр параметра */
export interface ParameterFilter {
  id: number;
  operator: string;
  value: string;
}

/** Параметр графика */
export interface Parameter {
  id: number;
  /** ID параметра из API (только для режима редактирования) */
  apiId?: number;
  selectedQuestionId: number | null;
  color: string;
  isExpanded: boolean;
  aggregation: string;
  filters?: ParameterFilter[];
  /** Выбранные варианты ответа для multiple_choice параметров */
  selectedVariants?: string[];
}

/** @deprecated Используй ChartFilter (BaseFilter) */
export interface Filter {
  id: number;
  parameter: string;
  operator: string;
  value: string;
}

/** Цвет из палитры */
export interface ColorOption {
  color: string;
  name: string;
}

/** Пресет цветов */
export const PRESET_COLORS: ColorOption[] = [
  { color: '#0177FB', name: 'Синий' },
  { color: '#10B981', name: 'Зеленый' },
  { color: '#F59E0B', name: 'Оранжевый' },
  { color: '#EF4444', name: 'Красный' },
  { color: '#8B5CF6', name: 'Фиолетовый' },
  { color: '#EC4899', name: 'Розовый' },
];

/** Опция агрегации */
export interface AggregationOption {
  value: string;
  label: string;
  hint?: string; // Excel-формула (AVG, SUM, etc.)
}

/** Типы агрегации для числовых параметров (integer, percent) */
export const NUMERIC_AGGREGATION_OPTIONS: AggregationOption[] = [
  { value: 'average', label: 'Среднее', hint: 'AVG' },
  { value: 'sum', label: 'Сумма', hint: 'SUM' },
  { value: 'count', label: 'Количество', hint: 'COUNT' },
  { value: 'max', label: 'Максимум', hint: 'MAX' },
  { value: 'min', label: 'Минимум', hint: 'MIN' },
];

/** Типы агрегации для выбора из вариантов (multiple_choice) */
export const CHOICE_AGGREGATION_OPTIONS: AggregationOption[] = [
  { value: 'percentage_of_total', label: '% от общего' },
  { value: 'count', label: 'Кол-во', hint: 'COUNT' },
];

/**
 * Получить опции агрегации по типу данных параметра
 */
export const getAggregationOptions = (dataType: ParameterDataType | null): AggregationOption[] => {
  if (dataType === 'multiple_choice') {
    return CHOICE_AGGREGATION_OPTIONS;
  }
  return NUMERIC_AGGREGATION_OPTIONS;
};

/**
 * Получить дефолтную агрегацию по типу данных
 */
export const getDefaultAggregation = (dataType: ParameterDataType | null): string => {
  if (dataType === 'multiple_choice') {
    return 'count';
  }
  return 'average';
};

/** Операторы фильтров */
export const FILTER_OPERATOR_OPTIONS = [
  { value: 'equals', label: '=' },
  { value: 'not_equals', label: '≠' },
  { value: 'greater', label: '>' },
  { value: 'less', label: '<' },
  { value: 'contains', label: '⊃' },
];

/** Типы данных параметров для графиков */
export type ParameterDataType = 'integer' | 'percent' | 'multiple_choice';

/**
 * Определить тип данных параметра по answer_type/answer_format
 * Для графиков доступны только: integer, percent, multiple_choice
 */
export const getParameterDataType = (question: ModeQuestion): ParameterDataType | null => {
  const answerType = question.answer_type || question.answer_format;

  // multiple_choice требует наличия answer_options
  if (
    (answerType === 'answer_variant' || answerType === 'multiple_choice') &&
    question.answer_options &&
    question.answer_options.length > 0
  ) {
    return 'multiple_choice';
  }

  if (answerType === 'integer' || answerType === 'number' || answerType === 'число') {
    return 'integer';
  }
  if (answerType === 'percent' || answerType === 'percentage') {
    return 'percent';
  }

  return null;
};

/**
 * Фильтрация вопросов, допустимых для параметров графика
 * Только: integer, percent, multiple_choice
 */
export const filterQuestionsForChart = (questions: ModeQuestion[]): ModeQuestion[] => {
  return questions.filter(q => getParameterDataType(q) !== null);
};
