/**
 * Типы для FilterPanel API сервиса
 * Централизованные типы для всех API-запросов FilterPanel
 */

// Re-export существующих типов для удобства
export type { TableView, ColumnDisplay } from '../components/FilterPanel/types';

// =====================================================
// VIEWS (TABLE_SETTINGS) API TYPES
// =====================================================

/** Ответ API: список видов таблицы */
export interface ViewsListResponse {
  items: ViewsListItem[];
  total_count: number;
  offset: number;
  limit: number;
}

/** Элемент списка видов из API */
export interface ViewsListItem {
  id: number;
  name: string;
  user_id: number;
  report_id: number;
  user_name?: string | null;
  mode_id?: number;
}

/** Payload для создания вида */
export interface CreateViewPayload {
  name: string;
  report_id: number;
}

/** Ответ при создании вида */
export interface CreateViewResponse {
  id: number;
  name: string;
  user_id: number;
  report_id?: number;
}

/** Payload для обновления названия вида */
export interface UpdateViewPayload {
  name: string;
}

/** Параметры запроса видов */
export interface ViewsQueryParams {
  reportId: number;
  limit?: number;
  offset?: number;
}

// =====================================================
// COLUMN DISPLAYS API TYPES
// =====================================================

/** Ответ API: список настроек колонок */
export interface ColumnDisplaysListResponse {
  items: ColumnDisplayItem[];
  total_count: number;
  offset: number;
  limit: number;
}

/** Элемент настройки колонки из API */
export interface ColumnDisplayItem {
  id: number;
  table_settings_id: number;
  mode_question_id: number;
  is_on: boolean;
}

/** Payload для создания настройки колонки */
export interface CreateColumnDisplayPayload {
  table_settings_id: number;
  mode_question_id: number;
  is_on: boolean;
}

/** Payload для обновления настройки колонки */
export interface UpdateColumnDisplayPayload {
  is_on: boolean;
}

/** Параметры запроса column_displays */
export interface ColumnDisplaysQueryParams {
  tableSettingsId: number;
  limit?: number;
  offset?: number;
}

// =====================================================
// FILTERS API TYPES
// =====================================================

/** Фильтр вида из API */
export interface ViewFilter {
  id: number;
  table_settings_id?: number;
  mode_question_id: number;
  operation: string;
  value: string;
}

/** Payload для создания фильтра */
export interface CreateFilterPayload {
  mode_question_id: number;
  operation: string;
  value: string;
}

/** Ответ при создании фильтра */
export interface CreateFilterResponse {
  id: number;
  mode_question_id: number;
  operation: string;
  value: string;
  table_settings_id?: number;
}

/** Payload для обновления фильтра */
export interface UpdateFilterPayload {
  mode_question_id: number;
  operation: string;
  value: string;
}

/** Временный фильтр для POST запросов /tasks */
export interface TempFilter {
  mode_question_id: number;
  operation: string;
  value: string;
}

// =====================================================
// TASKS & EXPORT API TYPES
// =====================================================

/** Состояние модального окна экспорта CSV */
export interface ExportModalState {
  isOpen: boolean;
  fileName: string;
  isLoading: boolean;
  totalCount: number;
  viewId: number | null;
  viewName: string | null;
  isExporting: boolean;
  exportProgress: number;
  exportSuccess: boolean;
  exportedFileUrl: string | null;
}

/** Параметры для запроса задач */
export interface FetchTasksParams {
  reportId: number;
  limit: number;
  offset: number;
  status?: 'done' | 'in_progress' | 'error';
  isArchived?: boolean;
  source?: 'main' | 'dashboard' | null;
  tableSettingsId?: number | null;
  tempFilters?: TempFilter[] | null;
}

/** Ответ API: список задач */
export interface TasksListResponse {
  items: TaskItem[];
  total_count: number;
  count?: number;
  offset: number;
  limit: number;
}

/** Элемент задачи */
export interface TaskItem {
  id: number;
  created: string;
  is_archived: boolean;
  status?: string;
  report_id?: number;
  user_id?: number;
}

/** Параметры для запроса ответов */
export interface FetchModeAnswersParams {
  taskIds: number[];
  limit?: number;
  offset?: number;
}

/** Ответ API: список ответов */
export interface ModeAnswersListResponse {
  items: ModeAnswerItem[];
  total_count?: number;
  offset?: number;
  limit?: number;
}

/** Элемент ответа на вопрос */
export interface ModeAnswerItem {
  id: number;
  task_id: number;
  mode_question_id: number;
  answer: string;
  score?: number | null;
}

// =====================================================
// MODE QUESTIONS API TYPES
// =====================================================

/** Payload для обновления индекса колонки */
export interface UpdateColumnIndexPayload {
  column_index: number;
}
