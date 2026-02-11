// === Константы для виджетов дашборда ===
export const WIDGET_DEFAULTS = {
  COLS: 24,        // Общее кол-во колонок в гриде
  DEFAULT_W: 12,   // Половина строки
  DEFAULT_H: 7,    // Высота по умолчанию
  MIN_W: 8,        // Минимальная ширина
  MIN_H: 6,        // Минимальная высота
} as const;

// Константы для number widget
export const NUMBER_WIDGET_DEFAULTS = {
  DEFAULT_W: 6,    // 25% ширины (1/4 строки)
  DEFAULT_H: 4,    // 120px высота (4 * 30px)
  MIN_W: 4,        // Минимум для читабельности
  MIN_H: 3,        // Минимальная высота
} as const;

// === API типы (backend) ===
export interface DashboardApi {
  id: number;
  created: string;
  company_id: number;
  name: string;
  created_by_id: number | null;
}

export interface DashboardCreateApi {
  name: string;
  company_id: number;
}

export interface DashboardUpdateApi {
  name: string;
}

export interface DashboardListResponse {
  total_count: number;
  count: number;
  items: DashboardApi[];
}

export interface DashboardDeleteResponse {
  dashboard: number;
  widgets: number;
}

// === API типы для виджетов ===
export type WidgetType = 'chart' | 'number';

// Тип данных для number widget
export type MetricDataType = 'integer' | 'percent' | 'multiple_choice';

// Операция агрегации для number widget
export type MetricOperation = 'count' | 'sum' | 'average' | 'max' | 'min' | 'percentage_of_total';

// Конфигурация number widget
// ВАЖНО: metric_condition — это JSON строка массива вариантов, например '["Да", "Нет"]'
export interface NumberWidgetConfigApi {
  title: string;
  mode_question_id: number;
  data_type: MetricDataType;
  metric_operation: MetricOperation;
  metric_condition?: string | null;  // JSON string: '["Да", "Нет"]' или null
}

// Ответ API с значением метрики
export interface MetricValueResponseApi {
  value: number | null;
  tasks_count: number;
}

export interface DashboardWidgetApi {
  id: number;
  dashboard_id: number;
  widget_type: WidgetType;
  widget_ref_id: number | null;  // ID графика для 'chart', null для 'number'
  config?: NumberWidgetConfigApi | null;  // Конфигурация для 'number', null для 'chart'
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DashboardWidgetCreateApi {
  widget_type: WidgetType;
  widget_ref_id?: number | null;  // Для 'chart' - обязательно, для 'number' - null
  config?: NumberWidgetConfigApi | null;  // Для 'number' - обязательно, для 'chart' - null
  x?: number;  // default 0
  y?: number;  // default 0
  w?: number;  // default 6
  h?: number;  // default 4
}

export interface DashboardWidgetUpdateApi {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DashboardWidgetsBatchUpdateApi {
  widgets: DashboardWidgetUpdateApi[];
}

// Данные для обновления number widget через PUT
// ВАЖНО: metric_condition — это JSON строка массива вариантов
export interface NumberWidgetUpdateApi {
  title: string;
  mode_question_id: number;
  data_type: MetricDataType;
  metric_operation: MetricOperation;
  metric_condition?: string | null;  // JSON string: '["Да", "Нет"]' или null
}

// === Вспомогательные типы для UI ===
export interface WidgetLayout {
  x: number;  // 0-23 (сетка 24 колонки)
  y: number;
  w: number;  // ширина в единицах сетки
  h: number;  // высота в единицах сетки
  minW?: number;
  minH?: number;
}

export interface ChartWidgetConfig {
  chartId: number;  // ID графика из API
}

export interface NumberWidgetConfig {
  widgetId: number;  // ID виджета
  config: NumberWidgetConfigApi;
}
