import { getFromApi, apiRequest } from './apiClient';
import type {
  ReportApiResponse,
  TasksListResponse,
  TaskStatusResponse,
  ModeAnswer,
  TableSettingsResponse,
  IntegrationData,
  IntegrationUser,
} from '../pages/Reports/types';
import { collectQuestionIds, transformTasksToAnalysisResults } from '../utils/taskTransformers';
import type { CallAnalysisResult } from '../pages/Reports/types';

// ==================== ПАРАМЕТРЫ ЗАПРОСОВ ====================

export interface FetchTasksParams {
  reportId: number;
  limit: number;
  offset: number;
  showArchived: boolean;
  source: 'main' | 'dashboard';
  viewId?: number | null;
  isCurrentPlus?: boolean;
  tempFilters?: Array<{
    mode_question_id: number;
    operation: string;
    value: string;
  }> | null;
}

export interface ChartPointTasksParams {
  chartId: string;
  parameterId: string;
  pointDate: string;
  limit: number;
  offset: number;
}

export interface TasksResult {
  results: CallAnalysisResult[];
  totalCount: number;
  totalPages: number;
  tasks: TaskStatusResponse[];
}

// ==================== API ФУНКЦИИ ====================

/**
 * Загружает полные данные отчета по ID
 * Эндпоинт: GET /reports/{id}
 */
export const fetchReportById = async (reportId: string): Promise<ReportApiResponse> => {
  return getFromApi<ReportApiResponse>(`/reports/${reportId}`);
};

/**
 * Загружает названия вопросов по их ID
 * Эндпоинт: GET /mode_answers?ids=1,2,3
 */
export const fetchModeAnswersByIds = async (
  questionIds: string[]
): Promise<Record<string, string>> => {
  if (questionIds.length === 0) {
    return {};
  }

  try {
    const modeAnswers = await getFromApi<ModeAnswer[]>(
      `/mode_answers?ids=${questionIds.join(',')}`
    );

    const mapping: Record<string, string> = {};
    if (Array.isArray(modeAnswers)) {
      modeAnswers.forEach((answer) => {
        if (answer.id && answer.short_name) {
          mapping[answer.id.toString()] = answer.short_name;
        }
      });
    }

    return mapping;
  } catch {
    return {};
  }
};

/**
 * Загружает задачи для основной таблицы отчета
 * Эндпоинт: GET/POST /tasks?report_id=...&source=main
 */
export const fetchTasks = async (params: FetchTasksParams): Promise<TasksResult> => {
  const { reportId, limit, offset, showArchived, source, viewId, isCurrentPlus, tempFilters } = params;

  const hasTempFilters = tempFilters && tempFilters.length > 0;

  let endpoint = `/tasks?report_id=${reportId}&status=done&is_archived=${showArchived}&limit=${limit}&offset=${offset}&source=${source}`;
  let requestData: { temp_filters: Array<unknown> } | undefined = undefined;
  let method: 'GET' | 'POST' = 'GET';

  if (hasTempFilters) {
    requestData = { temp_filters: tempFilters };
    method = 'POST';
  } else if (viewId && !isCurrentPlus) {
    endpoint += `&table_settings_id=${viewId}`;
  }

  const tasksResponse = await apiRequest<TasksListResponse>(endpoint, method, requestData);

  if (!tasksResponse || typeof tasksResponse !== 'object') {
    throw new Error('Некорректный формат ответа от сервера');
  }

  const tasks = (tasksResponse as TasksListResponse & { items?: TaskStatusResponse[] }).items || tasksResponse.tasks || [];
  const totalCount = tasksResponse.total_count || 0;
  const totalPages = Math.ceil(totalCount / limit);

  // Собираем ID вопросов и получаем названия
  const questionIds = collectQuestionIds(tasks);
  let questionMapping: Record<string, string> = {};

  // Не запрашиваем mode_answers если используются temp_filters
  // CallTable сам загрузит ответы через fetchModeAnswersForTasks
  if (!hasTempFilters && questionIds.length > 0) {
    questionMapping = await fetchModeAnswersByIds(questionIds);
  }

  const results = transformTasksToAnalysisResults(tasks, questionMapping);

  return {
    results,
    totalCount,
    totalPages,
    tasks,
  };
};

/**
 * Загружает задачи для точки графика
 * Эндпоинт: GET /charts/{chartId}/point-tasks?...
 */
export const fetchChartPointTasks = async (params: ChartPointTasksParams): Promise<TasksResult> => {
  const { chartId, parameterId, pointDate, limit, offset } = params;

  const endpoint = `/charts/${chartId}/point-tasks?parameter_id=${parameterId}&point_date=${pointDate}&limit=${limit}&offset=${offset}`;

  const tasksResponse = await getFromApi<TasksListResponse>(endpoint);

  if (!tasksResponse || typeof tasksResponse !== 'object') {
    throw new Error('Некорректный формат ответа от сервера');
  }

  const tasks = (tasksResponse as TasksListResponse & { items?: TaskStatusResponse[] }).items || tasksResponse.tasks || [];
  const totalCount = tasksResponse.total_count || 0;
  const totalPages = Math.ceil(totalCount / limit);

  const questionIds = collectQuestionIds(tasks);
  const questionMapping = questionIds.length > 0
    ? await fetchModeAnswersByIds(questionIds)
    : {};

  const results = transformTasksToAnalysisResults(tasks, questionMapping);

  return {
    results,
    totalCount,
    totalPages,
    tasks,
  };
};

/**
 * Загружает задачи для дашборда (вкладка "Вопросы" в режиме редактирования)
 * Эндпоинт: GET /tasks?...&source=dashboard
 */
export const fetchDashboardTasks = async (
  reportId: string,
  limit: number,
  offset: number,
  showArchived: boolean
): Promise<TasksResult> => {
  const tasksResponse = await getFromApi<TasksListResponse>(
    `/tasks?report_id=${reportId}&status=done&is_archived=${showArchived}&limit=${limit}&offset=${offset}&source=dashboard`
  );

  const tasks = (tasksResponse as TasksListResponse & { items?: TaskStatusResponse[] }).items || tasksResponse.tasks || [];
  const totalCount = tasksResponse.total_count || 0;
  const totalPages = Math.ceil(totalCount / limit);

  const questionIds = collectQuestionIds(tasks);
  const questionMapping = questionIds.length > 0
    ? await fetchModeAnswersByIds(questionIds)
    : {};

  const results = transformTasksToAnalysisResults(tasks, questionMapping);

  return {
    results,
    totalCount,
    totalPages,
    tasks,
  };
};

/**
 * Загружает список видов таблицы для отчета
 * Эндпоинт: GET /table_settings?report_id=...
 */
export const fetchTableSettings = async (reportId: number): Promise<TableSettingsResponse> => {
  return getFromApi<TableSettingsResponse>(
    `/table_settings?report_id=${reportId}&limit=100&offset=0`
  );
};

/**
 * Проверяет существование вида таблицы
 */
export const checkViewExists = async (
  viewId: number,
  reportId: number
): Promise<boolean> => {
  try {
    const data = await fetchTableSettings(reportId);
    const views = data.items || [];
    return views.some((view) => view.id === viewId);
  } catch {
    return false;
  }
};

/**
 * Загружает данные интеграции
 * Эндпоинт: GET /integrations/{id}
 */
export const fetchIntegration = async (integrationId: number): Promise<IntegrationData> => {
  return getFromApi<IntegrationData>(`/integrations/${integrationId}`);
};

/**
 * Загружает пользователей интеграции (для фильтра "Ответственные")
 * Эндпоинт: GET /integrations/{id}/users
 */
export const fetchIntegrationUsers = async (integrationId: number): Promise<IntegrationUser[]> => {
  return getFromApi<IntegrationUser[]>(`/integrations/${integrationId}/users`);
};

/**
 * Загружает данные одной задачи по ID
 * Эндпоинт: GET /tasks/{id}
 */
export const fetchTaskById = async (taskId: number): Promise<TaskStatusResponse> => {
  return getFromApi<TaskStatusResponse>(`/tasks/${taskId}`);
};
