/**
 * Типы для работы с графиками (charts)
 * Используется в хуках useChartForm, useChartApi, useModeQuestions
 */

import {
  Parameter,
  ParameterFilter,
  ChartFilter,
  ModeQuestion,
  ParameterDataType,
} from '../components/CreateChartModalNew/types';

// ============================================================================
// Состояние формы создания/редактирования графика
// ============================================================================

export interface ChartFormState {
  chartName: string;
  selectedReportId: number | null;
  parameters: Parameter[];
  filters: ChartFilter[];
  validationErrors: {
    chartName: boolean;
    reportId: boolean;
    parameters: Set<number>; // ID параметров с ошибками
  };
  expandedFilters: Set<number>; // ID параметров с раскрытыми фильтрами
}

// ============================================================================
// Actions для useReducer (useChartForm)
// ============================================================================

export type ChartFormAction =
  | { type: 'SET_CHART_NAME'; payload: string }
  | { type: 'SET_REPORT_ID'; payload: number | null }
  | { type: 'ADD_PARAMETER'; payload?: Partial<Parameter> }
  | { type: 'REMOVE_PARAMETER'; payload: number }
  | { type: 'UPDATE_PARAMETER'; payload: { id: number; field: keyof Parameter; value: unknown } }
  | { type: 'SET_PARAMETER_QUESTION'; payload: { id: number; questionId: number; dataType: ParameterDataType | null } }
  | { type: 'TOGGLE_VARIANT'; payload: { parameterId: number; variant: string } }
  | { type: 'ADD_PARAMETER_FILTER'; payload: { parameterId: number } }
  | { type: 'REMOVE_PARAMETER_FILTER'; payload: { parameterId: number; filterId: number } }
  | { type: 'UPDATE_PARAMETER_FILTER'; payload: { parameterId: number; filterId: number; field: keyof ParameterFilter; value: unknown } }
  | { type: 'ADD_FILTER'; payload?: Partial<ChartFilter> }
  | { type: 'REMOVE_FILTER'; payload: number }
  | { type: 'UPDATE_FILTER'; payload: { id: number; field: keyof ChartFilter; value: unknown } }
  | { type: 'SET_VALIDATION_ERRORS'; payload: ChartFormState['validationErrors'] }
  | { type: 'CLEAR_VALIDATION_ERRORS' }
  | { type: 'TOGGLE_FILTERS_EXPANDED'; payload: number }
  | { type: 'RESET_FORM' }
  | { type: 'LOAD_FORM_DATA'; payload: Partial<ChartFormState> };

// ============================================================================
// API Request Payloads (для создания/обновления)
// ============================================================================

/** Payload для создания графика */
export interface ChartCreatePayload {
  name: string;
  report_id: number;
  order?: number;
}

/** Payload для обновления графика */
export interface ChartUpdatePayload {
  name: string;
}

/** Payload для создания параметра */
export interface ParameterCreatePayload {
  mode_question_id: number;
  color: string;
  data_type: 'integer' | 'percent' | 'multiple_choice';
  metric_operation: string;
  metric_condition: string | null; // JSON массив строк: '["val1","val2"]'
  is_hidden: boolean;
}

/** Payload для обновления параметра */
export interface ParameterUpdatePayload extends ParameterCreatePayload {
  id: number;
}

/** Payload для создания фильтра */
export interface FilterCreatePayload {
  mode_question_id: number;
  operation: string;
  value: string;
}

// ============================================================================
// API Response Types (ответы от сервера)
// ============================================================================

/** Ответ API при создании/получении графика */
export interface ChartApiResponse {
  id: number;
  name: string;
  report_id: number;
  order: number;
  created?: string;
}

/** Ответ API для параметра графика */
export interface ParameterApiResponse {
  id: number;
  chart_id: number;
  mode_question_id: number;
  color: string;
  data_type?: string;
  metric_operation: string;
  /** metric_condition приходит как JSON строка: "[\"Да\",\"Нет\"]" */
  metric_condition?: string | string[] | { variants: string[] } | null;
  is_hidden?: boolean;
}

/** Ответ API для фильтра графика */
export interface FilterApiResponse {
  id: number;
  chart_id?: number;
  mode_question_id: number;
  operation: string;
  value: string;
}

/** Данные графика загруженные для редактирования */
export interface LoadedChartData {
  chart: ChartApiResponse;
  parameters: ParameterApiResponse[];
  filters: FilterApiResponse[];
}

// ============================================================================
// Вспомогательные типы
// ============================================================================

/** Опции для хука useModeQuestions */
export interface UseModeQuestionsOptions {
  reportId: number | null;
  enabled?: boolean;
}

/** Результат валидации формы */
export interface ValidationResult {
  isValid: boolean;
  errors: ChartFormState['validationErrors'];
}

// Re-export часто используемых типов для удобства
export type { Parameter, ParameterFilter, ChartFilter, ModeQuestion, ParameterDataType };
