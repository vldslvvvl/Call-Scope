/**
 * Типы для компонента CreateNumberWidgetModalNew
 */

import { MetricDataType, MetricOperation, DashboardWidgetApi } from '../../../types/dashboard';
import { BaseFilter } from '../../../types/filters';

// Re-export для использования в компоненте
export type { BaseFilter };

/** Фильтр number widget - использует BaseFilter */
export type NumberWidgetFilter = BaseFilter;

/** Состояние формы number widget */
export interface NumberWidgetFormState {
  title: string;
  selectedReportId: number | null;
  selectedQuestionId: number | null;
  aggregation: MetricOperation;
  selectedVariants: string[];
  filters: NumberWidgetFilter[];
}

/** Пропсы компонента CreateNumberWidgetModalNew */
export interface CreateNumberWidgetModalNewProps {
  isOpen: boolean;
  onClose: () => void;
  dashboardId: number;
  userReports: { id: number; name: string }[];
  editingWidget?: DashboardWidgetApi;
  onSuccess?: (widget: DashboardWidgetApi) => void;
}

/** API типы для фильтров виджета */
export interface WidgetFilterApi {
  id: number;
  widget_id: number;
  mode_question_id: number;
  operation: string;
  value: string;
}

export interface WidgetFilterCreateApi {
  mode_question_id: number;
  operation: string;
  value: string;
}

// Маппинги операций перенесены в src/types/filters.ts
// Используй: import { FILTER_OPERATION_MAP, REVERSE_FILTER_OPERATION_MAP } from '../../../types/filters';

/** Утилита для определения data_type по answer_type вопроса */
export const determineDataType = (answerType: string | null, answerFormat: string | null): MetricDataType => {
  const type = answerType?.toLowerCase();
  const format = answerFormat?.toLowerCase();

  if (format === 'percentage' || type === 'percent') {
    return 'percent';
  }

  if (
    type === 'answer_variant' ||
    type === 'multiple_choice' ||
    type === 'rating'
  ) {
    return 'multiple_choice';
  }

  return 'integer';
};
