import { getFromApi, postToApi, putToApi, deleteFromApi } from './apiClient';
import {
  DashboardApi,
  DashboardCreateApi,
  DashboardUpdateApi,
  DashboardListResponse,
  DashboardDeleteResponse,
  DashboardWidgetApi,
  DashboardWidgetCreateApi,
  DashboardWidgetUpdateApi,
  NumberWidgetUpdateApi,
  MetricValueResponseApi,
} from '../types/dashboard';

/**
 * Получает список дашбордов компании
 */
export const fetchDashboards = async (
  companyId: number,
  limit: number = 100,
  offset: number = 0
): Promise<DashboardListResponse> => {
  return getFromApi<DashboardListResponse>(
    `/dashboards?company_id=${companyId}&limit=${limit}&offset=${offset}`
  );
};

/**
 * Создает новый дашборд
 */
export const createDashboard = async (
  data: DashboardCreateApi
): Promise<DashboardApi> => {
  return postToApi<DashboardApi>('/dashboards', data);
};

/**
 * Переименовывает дашборд
 */
export const updateDashboard = async (
  id: number,
  data: DashboardUpdateApi
): Promise<DashboardApi> => {
  return putToApi<DashboardApi>(`/dashboards/${id}`, data);
};

/**
 * Удаляет дашборд
 */
export const deleteDashboard = async (
  id: number
): Promise<DashboardDeleteResponse> => {
  return deleteFromApi<DashboardDeleteResponse>(`/dashboards/${id}`);
};

/**
 * Получает дашборд по ID
 */
export const fetchDashboard = async (id: number): Promise<DashboardApi> => {
  return getFromApi<DashboardApi>(`/dashboards/${id}`);
};

// === Виджеты ===

/**
 * Получает список виджетов дашборда
 */
export const fetchDashboardWidgets = async (
  dashboardId: number
): Promise<DashboardWidgetApi[]> => {
  return getFromApi<DashboardWidgetApi[]>(`/dashboards/${dashboardId}/widgets`);
};

/**
 * Добавляет виджет в дашборд
 */
export const createDashboardWidget = async (
  dashboardId: number,
  data: DashboardWidgetCreateApi
): Promise<DashboardWidgetApi> => {
  return postToApi<DashboardWidgetApi>(`/dashboards/${dashboardId}/widgets`, data);
};

/**
 * Batch-обновляет позиции виджетов
 */
export const updateDashboardWidgets = async (
  dashboardId: number,
  widgets: DashboardWidgetUpdateApi[]
): Promise<DashboardWidgetApi[]> => {
  return putToApi<DashboardWidgetApi[]>(`/dashboards/${dashboardId}/widgets`, { widgets });
};

/**
 * Удаляет виджет из дашборда
 */
export const deleteDashboardWidget = async (
  dashboardId: number,
  widgetId: number
): Promise<void> => {
  return deleteFromApi<void>(`/dashboards/${dashboardId}/widgets/${widgetId}`);
};

/**
 * Обновляет конфигурацию number widget (PUT)
 */
export const updateNumberWidget = async (
  dashboardId: number,
  widgetId: number,
  data: NumberWidgetUpdateApi
): Promise<DashboardWidgetApi> => {
  return putToApi<DashboardWidgetApi>(
    `/dashboards/${dashboardId}/widgets/${widgetId}`,
    data
  );
};

// === Number Widget ===

/**
 * Получает агрегированное значение метрики для number widget
 * @see docs/number-widget.md для деталей API
 */
export const fetchMetricValue = async (params: {
  mode_question_id: number;
  data_type: string;
  metric_operation: string;
  date_from: string;
  date_to: string;
  metric_condition?: string;
  widget_id?: number;
}): Promise<MetricValueResponseApi> => {
  const queryParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      queryParams.append(key, String(value));
    }
  });

  return getFromApi<MetricValueResponseApi>(`/metrics/value?${queryParams}`);
};
