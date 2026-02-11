/**
 * Константы для CreateChartModal
 */

/**
 * Типы операций для фильтров по типам данных
 */
export const FILTER_OPERATION_TYPES = {
  STRING: "string",
  INTEGER: "integer",
  DATE: "date",
  MULTIPLE_CHOICE: "multiple_choice",
  PERCENT: "percent",
  LIST_OF_VALUES: "list_of_values",
} as const;

/**
 * Типы фильтров
 */
export const FILTER_TYPES = {
  DATE: "date",
  NUMBER: "number",
  TEXT: "text",
  LIST: "list",
  QUESTION: "question",
} as const;

/**
 * Операции для множественного выбора
 */
export const MULTIPLE_CHOICE_OPERATIONS = {
  COUNT: "count",
  PERCENTAGE_OF_TOTAL: "percentage_of_total",
} as const;

/**
 * Маппинг типов ответов на типы фильтров
 */
export const ANSWER_TYPE_TO_FILTER_TYPE: Record<string, string> = {
  date: FILTER_TYPES.DATE,
  percent: FILTER_TYPES.NUMBER,
  number: FILTER_TYPES.NUMBER,
  integer: FILTER_TYPES.NUMBER,
  число: FILTER_TYPES.NUMBER,
  answer_variant: FILTER_TYPES.LIST,
  rating: FILTER_TYPES.LIST,
  numbered_list: FILTER_TYPES.LIST,
  unordered_list: FILTER_TYPES.LIST,
  multiple_choice: FILTER_TYPES.LIST,
  text: FILTER_TYPES.TEXT,
  string: FILTER_TYPES.TEXT,
};

/**
 * Маппинг операций множественного выбора на отображаемые названия
 */
export const MULTIPLE_CHOICE_OPERATION_LABELS: Record<string, string> = {
  [MULTIPLE_CHOICE_OPERATIONS.COUNT]: "Равно",
  [MULTIPLE_CHOICE_OPERATIONS.PERCENTAGE_OF_TOTAL]: "Не равно",
};

/**
 * Дефолтные операторы для типов фильтров
 */
export const DEFAULT_FILTER_OPERATORS: Record<string, string> = {
  date: "range",
  number: "greater_or_equal",
  text: "contains",
  list: "contains",
};

