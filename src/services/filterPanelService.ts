/**
 * API сервис для FilterPanel
 * Централизованные методы для всех API-вызовов FilterPanel
 */

import {
  getFromApi,
  postToApi,
  putToApi,
  deleteFromApi,
  apiRequest,
} from './apiClient';

import type {
  // Views
  ViewsListResponse,
  ViewsListItem,
  CreateViewPayload,
  CreateViewResponse,
  UpdateViewPayload,
  ViewsQueryParams,
  // Column Displays
  ColumnDisplaysListResponse,
  ColumnDisplayItem,
  CreateColumnDisplayPayload,
  UpdateColumnDisplayPayload,
  ColumnDisplaysQueryParams,
  // Filters
  ViewFilter,
  CreateFilterPayload,
  CreateFilterResponse,
  UpdateFilterPayload,
  // Tasks & Export
  FetchTasksParams,
  TasksListResponse,
  FetchModeAnswersParams,
  ModeAnswersListResponse,
  // Mode Questions
  UpdateColumnIndexPayload,
} from '../types/filterPanel';

import { logger } from '../utils/logger';

// =====================================================
// VIEWS API (table_settings)
// =====================================================

export const viewsApi = {
  /**
   * Загружает список видов для отчета
   * GET /table_settings?report_id=:id&limit=100&offset=0
   */
  fetchViews: async (params: ViewsQueryParams): Promise<ViewsListItem[]> => {
    const { reportId, limit = 100, offset = 0 } = params;
    const response = await getFromApi<ViewsListResponse>(
      `/table_settings?report_id=${reportId}&limit=${limit}&offset=${offset}`
    );
    return response.items || [];
  },

  /**
   * Создает новый вид таблицы
   * POST /table_settings
   */
  createView: async (payload: CreateViewPayload): Promise<CreateViewResponse> => {
    return postToApi<CreateViewResponse>('/table_settings', payload);
  },

  /**
   * Обновляет название вида
   * PUT /table_settings/:id
   */
  updateView: async (viewId: number, payload: UpdateViewPayload): Promise<ViewsListItem> => {
    return putToApi<ViewsListItem>(`/table_settings/${viewId}`, payload);
  },

  /**
   * Удаляет вид таблицы
   * DELETE /table_settings/:id
   */
  deleteView: async (viewId: number): Promise<void> => {
    await deleteFromApi<void>(`/table_settings/${viewId}`);
  },
};

// =====================================================
// COLUMN DISPLAYS API
// =====================================================

export const columnDisplaysApi = {
  /**
   * Загружает настройки отображения колонок для вида
   * GET /column_displays?table_settings_id=:id&limit=100&offset=0
   */
  fetchColumnDisplays: async (params: ColumnDisplaysQueryParams): Promise<ColumnDisplayItem[]> => {
    const { tableSettingsId, limit = 100, offset = 0 } = params;
    const response = await getFromApi<ColumnDisplaysListResponse>(
      `/column_displays?table_settings_id=${tableSettingsId}&limit=${limit}&offset=${offset}`
    );
    return response.items || [];
  },

  /**
   * Создает настройку отображения колонки
   * POST /column_displays
   */
  createColumnDisplay: async (payload: CreateColumnDisplayPayload): Promise<ColumnDisplayItem> => {
    return postToApi<ColumnDisplayItem>('/column_displays', payload);
  },

  /**
   * Обновляет настройку отображения колонки
   * PUT /column_displays/:id
   */
  updateColumnDisplay: async (
    columnDisplayId: number,
    payload: UpdateColumnDisplayPayload
  ): Promise<ColumnDisplayItem> => {
    return putToApi<ColumnDisplayItem>(`/column_displays/${columnDisplayId}`, payload);
  },

  /**
   * Batch-создание column_displays для скрытых колонок
   * Создает несколько записей последовательно
   */
  createBatchColumnDisplays: async (
    payloads: CreateColumnDisplayPayload[]
  ): Promise<ColumnDisplayItem[]> => {
    const results: ColumnDisplayItem[] = [];
    for (const payload of payloads) {
      try {
        const created = await columnDisplaysApi.createColumnDisplay(payload);
        results.push(created);
      } catch (error) {
        logger.error(`Failed to create column_display for question ${payload.mode_question_id}:`, error);
      }
    }
    return results;
  },

  /**
   * Batch-обновление column_displays
   * Обновляет несколько записей последовательно
   */
  updateBatchColumnDisplays: async (
    updates: Array<{ id: number; payload: UpdateColumnDisplayPayload }>
  ): Promise<ColumnDisplayItem[]> => {
    const results: ColumnDisplayItem[] = [];
    for (const { id, payload } of updates) {
      try {
        const updated = await columnDisplaysApi.updateColumnDisplay(id, payload);
        results.push(updated);
      } catch (error) {
        logger.error(`Failed to update column_display ${id}:`, error);
      }
    }
    return results;
  },
};

// =====================================================
// FILTERS API
// =====================================================

export const filtersApi = {
  /**
   * Загружает фильтры для вида
   * GET /table_settings/:id/filters
   */
  fetchViewFilters: async (tableSettingsId: number): Promise<ViewFilter[]> => {
    return getFromApi<ViewFilter[]>(`/table_settings/${tableSettingsId}/filters`);
  },

  /**
   * Создает фильтр для вида
   * POST /table_settings/:id/filters
   */
  createFilter: async (tableSettingsId: number, payload: CreateFilterPayload): Promise<CreateFilterResponse> => {
    return postToApi<CreateFilterResponse>(`/table_settings/${tableSettingsId}/filters`, payload);
  },

  /**
   * Обновляет фильтр
   * PUT /filters/:id
   */
  updateFilter: async (filterId: number, payload: UpdateFilterPayload): Promise<ViewFilter> => {
    return putToApi<ViewFilter>(`/filters/${filterId}`, payload);
  },

  /**
   * Удаляет фильтр
   * DELETE /filters/:id
   */
  deleteFilter: async (filterId: number): Promise<void> => {
    await deleteFromApi<void>(`/filters/${filterId}`);
  },

  /**
   * Batch-создание фильтров
   */
  createBatchFilters: async (
    tableSettingsId: number,
    payloads: CreateFilterPayload[]
  ): Promise<CreateFilterResponse[]> => {
    const results: CreateFilterResponse[] = [];
    for (const payload of payloads) {
      try {
        const created = await filtersApi.createFilter(tableSettingsId, payload);
        results.push(created);
      } catch (error) {
        logger.error(`Failed to create filter for question ${payload.mode_question_id}:`, error);
      }
    }
    return results;
  },

  /**
   * Batch-удаление фильтров
   */
  deleteBatchFilters: async (filterIds: number[]): Promise<void> => {
    for (const filterId of filterIds) {
      try {
        await filtersApi.deleteFilter(filterId);
      } catch (error) {
        logger.error(`Failed to delete filter ${filterId}:`, error);
      }
    }
  },
};

// =====================================================
// EXPORT API (Tasks & Mode Answers)
// =====================================================

export const exportApi = {
  /**
   * Загружает задачи для экспорта (с пагинацией)
   * GET/POST /tasks?report_id=:id&...
   * Использует POST когда есть temp_filters
   */
  fetchTasks: async (params: FetchTasksParams): Promise<TasksListResponse> => {
    const {
      reportId,
      limit,
      offset,
      status = 'done',
      isArchived = false,
      source = 'main',
      tableSettingsId,
      tempFilters,
    } = params;

    let endpoint = `/tasks?report_id=${reportId}&status=${status}&is_archived=${isArchived}&limit=${limit}&offset=${offset}`;

    if (source) {
      endpoint += `&source=${source}`;
    }

    const hasTempFilters = tempFilters && tempFilters.length > 0;

    if (hasTempFilters) {
      // POST с temp_filters в body (когда есть временные фильтры)
      return apiRequest<TasksListResponse>(endpoint, 'POST', { temp_filters: tempFilters });
    }

    if (tableSettingsId) {
      endpoint += `&table_settings_id=${tableSettingsId}`;
    }

    return getFromApi<TasksListResponse>(endpoint);
  },

  /**
   * Загружает ответы для задач (для генерации CSV)
   * GET /mode_answers?task_ids=1,2,3&limit=500&offset=0
   */
  fetchModeAnswers: async (params: FetchModeAnswersParams): Promise<ModeAnswersListResponse> => {
    const { taskIds, limit = 500, offset = 0 } = params;
    const taskIdsParam = taskIds.join(',');
    return getFromApi<ModeAnswersListResponse>(
      `/mode_answers?task_ids=${taskIdsParam}&limit=${limit}&offset=${offset}`
    );
  },

  /**
   * Загружает все ответы для списка задач (с автоматической пагинацией)
   */
  fetchAllModeAnswersForTasks: async (taskIds: number[]): Promise<ModeAnswersListResponse['items']> => {
    const allAnswers: ModeAnswersListResponse['items'] = [];
    const maxTaskIdsPerRequest = 100;
    const answersLimit = 500;

    // Разбиваем task_ids на батчи
    for (let i = 0; i < taskIds.length; i += maxTaskIdsPerRequest) {
      const taskIdsBatch = taskIds.slice(i, i + maxTaskIdsPerRequest);

      let answersOffset = 0;
      let hasMoreAnswers = true;

      while (hasMoreAnswers) {
        const response = await exportApi.fetchModeAnswers({
          taskIds: taskIdsBatch,
          limit: answersLimit,
          offset: answersOffset,
        });

        const answers = response.items || [];
        allAnswers.push(...answers);

        if (answers.length < answersLimit) {
          hasMoreAnswers = false;
        } else {
          answersOffset += answersLimit;
        }
      }
    }

    return allAnswers;
  },
};

// =====================================================
// MODE QUESTIONS API
// =====================================================

export const modeQuestionsApi = {
  /**
   * Обновляет индекс колонки (порядок) для drag-and-drop
   * ДЕМО-РЕЖИМ: Сохраняет в localStorage вместо API запроса
   */
  updateColumnIndex: async (
    questionId: number,
    payload: UpdateColumnIndexPayload
  ): Promise<void> => {
    // ДЕМО-РЕЖИМ: Используем моковую функцию из tableDataService
    const { updateQuestionIndex } = await import('../components/CallTable/services/tableDataService');
    await updateQuestionIndex(questionId, payload.column_index);
  },

  /**
   * Batch-обновление индексов колонок
   * ДЕМО-РЕЖИМ: Сохраняет в localStorage вместо API запроса
   */
  updateBatchColumnIndexes: async (
    updates: Array<{ questionId: number; columnIndex: number }>
  ): Promise<void> => {
    // ДЕМО-РЕЖИМ: Используем моковую функцию из tableDataService
    const { updateQuestionIndex } = await import('../components/CallTable/services/tableDataService');
    const promises = updates.map(({ questionId, columnIndex }) =>
      updateQuestionIndex(questionId, columnIndex).catch(error => {
        logger.error(`Failed to update column_index for question ${questionId}:`, error);
      })
    );
    await Promise.all(promises);
  },
};

// =====================================================
// DEFAULT EXPORT
// =====================================================

const filterPanelService = {
  views: viewsApi,
  columnDisplays: columnDisplaysApi,
  filters: filtersApi,
  export: exportApi,
  modeQuestions: modeQuestionsApi,
};

export default filterPanelService;
