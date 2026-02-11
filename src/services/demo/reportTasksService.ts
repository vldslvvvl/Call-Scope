/**
 * Демо-версия сервиса работы с задачами отчетов
 */

import { getDemoData, setDemoData, initDemoData, generateId } from './storageUtils';
import type { 
  ReportApiResponse, 
  TaskStatusResponse, 
  IntegrationData,
  IntegrationUser,
  CallAnalysisResult,
} from '../../pages/Reports/types';
import type { TableSettingsResponse } from '../../pages/Reports/types';
import { collectQuestionIds, transformTasksToAnalysisResults } from '../../utils/taskTransformers';
import { mockModeAnswers } from './mockData';

/**
 * Загружает полные данные отчета по ID
 */
export const fetchReportById = async (reportId: string): Promise<ReportApiResponse> => {
  initDemoData();
  
  const reports = getDemoData<ReportApiResponse[]>('demo_reports') || [];
  const report = reports.find(r => r.id === parseInt(reportId));
  
  if (!report) {
    throw new Error(`Отчет с ID ${reportId} не найден`);
  }
  
  return report;
};

/**
 * Загружает названия вопросов по их ID
 */
export const fetchModeAnswersByIds = async (
  questionIds: string[]
): Promise<Record<string, string>> => {
  if (questionIds.length === 0) {
    return {};
  }
  
  const mapping: Record<string, string> = {};
  
  mockModeAnswers.forEach((answer) => {
    if (questionIds.includes(answer.id.toString())) {
      mapping[answer.id.toString()] = answer.short_name;
    }
  });
  
  return mapping;
};

/**
 * Загружает задачи для основной таблицы отчета
 */
export const fetchTasks = async (params: {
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
}): Promise<{
  results: CallAnalysisResult[];
  totalCount: number;
  totalPages: number;
  tasks: TaskStatusResponse[];
}> => {
  initDemoData();
  
  let tasks = getDemoData<TaskStatusResponse[]>('demo_tasks') || [];
  
  // Фильтрация по архивированию
  tasks = tasks.filter(t => t.is_archived === params.showArchived);
  
  // Фильтрация по статусу (только done)
  tasks = tasks.filter(t => t.status === 'done');
  
  // Применяем temp_filters если есть
  if (params.tempFilters && params.tempFilters.length > 0) {
    // Упрощенная логика фильтрации в демо-режиме
    // В реальном режиме здесь была бы более сложная логика
  }
  
  // Пагинация
  const totalCount = tasks.length;
  const paginatedTasks = tasks.slice(params.offset, params.offset + params.limit);
  const totalPages = Math.ceil(totalCount / params.limit);
  
  // Получаем маппинг вопросов
  const questionIds = collectQuestionIds(paginatedTasks);
  const questionMapping = questionIds.length > 0
    ? await fetchModeAnswersByIds(questionIds)
    : {};
  
  // Преобразуем задачи в формат CallAnalysisResult
  const results = transformTasksToAnalysisResults(paginatedTasks, questionMapping);
  
  return {
    results,
    totalCount,
    totalPages,
    tasks: paginatedTasks,
  };
};

/**
 * Загружает задачи для дашборда
 */
export const fetchDashboardTasks = async (
  reportId: string,
  limit: number,
  offset: number,
  showArchived: boolean
): Promise<{
  results: CallAnalysisResult[];
  totalCount: number;
  totalPages: number;
  tasks: TaskStatusResponse[];
}> => {
  return fetchTasks({
    reportId: parseInt(reportId),
    limit,
    offset,
    showArchived,
    source: 'dashboard',
  });
};

/**
 * Загружает список видов таблицы для отчета
 */
export const fetchTableSettings = async (reportId: number): Promise<TableSettingsResponse> => {
  initDemoData();
  
  const views = getDemoData<any[]>('demo_views') || [];
  const reportViews = views
    .filter(v => v.report_id === reportId)
    .map(v => ({
      id: v.id,
      name: v.name,
      report_id: v.report_id,
      user_id: v.user_id,
      settings: '{}',
      created: new Date().toISOString(),
    }));
  
  return {
    items: reportViews,
    total_count: reportViews.length,
  };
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
 */
export const fetchIntegration = async (integrationId: number): Promise<IntegrationData> => {
  initDemoData();
  
  const integrations = getDemoData<IntegrationData[]>('demo_integrations') || [];
  const integration = integrations.find(i => i.id === integrationId);
  
  if (!integration) {
    throw new Error(`Интеграция с ID ${integrationId} не найдена`);
  }
  
  return integration;
};

/**
 * Загружает пользователей интеграции
 */
export const fetchIntegrationUsers = async (_integrationId: number): Promise<IntegrationUser[]> => {
  initDemoData();
  
  // В демо-режиме возвращаем мок-пользователей
  return [
    { id: 1, name: 'Демо Пользователь', email: 'demo@example.com' },
    { id: 2, name: 'Менеджер 1', email: 'manager1@example.com' },
    { id: 3, name: 'Менеджер 2', email: 'manager2@example.com' },
  ];
};

/**
 * Загружает данные одной задачи по ID
 */
export const fetchTaskById = async (taskId: number): Promise<TaskStatusResponse> => {
  initDemoData();
  
  const tasks = getDemoData<TaskStatusResponse[]>('demo_tasks') || [];
  const task = tasks.find(t => t.id === taskId);
  
  if (!task) {
    throw new Error(`Задача с ID ${taskId} не найдена`);
  }
  
  return task;
};

/**
 * Архивирует задачу
 */
export const archiveTask = async (taskId: number): Promise<void> => {
  initDemoData();
  
  const tasks = getDemoData<TaskStatusResponse[]>('demo_tasks') || [];
  const taskIndex = tasks.findIndex(t => t.id === taskId);
  
  if (taskIndex === -1) {
    throw new Error(`Задача с ID ${taskId} не найдена`);
  }
  
  tasks[taskIndex] = {
    ...tasks[taskIndex],
    is_archived: true,
  };
  
  setDemoData('demo_tasks', tasks);
};

/**
 * Разархивирует задачу
 */
export const unarchiveTask = async (taskId: number): Promise<void> => {
  initDemoData();
  
  const tasks = getDemoData<TaskStatusResponse[]>('demo_tasks') || [];
  const taskIndex = tasks.findIndex(t => t.id === taskId);
  
  if (taskIndex === -1) {
    throw new Error(`Задача с ID ${taskId} не найдена`);
  }
  
  tasks[taskIndex] = {
    ...tasks[taskIndex],
    is_archived: false,
  };
  
  setDemoData('demo_tasks', tasks);
};

/**
 * Создает анализ звонка (мок - сразу возвращает результат)
 */
export const createCallAnalyze = async (_reportId: string, callUrl: string): Promise<{ task_id: number }> => {
  initDemoData();
  
  const tasks = getDemoData<TaskStatusResponse[]>('demo_tasks') || [];
  
  // Создаем новую задачу
  const newTask: TaskStatusResponse = {
    id: generateId(),
    created: new Date().toISOString(),
    user_id: 1,
    deal_id: null,
    step: 'analysis',
    status: 'done', // В демо-режиме сразу done
    error_details: null,
    is_archived: false,
    transcript_id: `transcript_${generateId()}`,
    analyze_id: `analyze_${generateId()}`,
    analyze_data: JSON.stringify({
      '1': 'Да',
      '2': '85%',
      '3': 'Отлично',
      '4': 'Новый клиент',
    }),
    assembly_duration: 15,
    initial_duration: 180,
    duration_sec: 180,
    file_url: callUrl,
    data: JSON.stringify({
      telegram_id: 123456789,
      account_id: 'demo_account',
      call_url: callUrl,
      result: {
        '1': 'Да',
        '2': '85%',
        '3': 'Отлично',
        '4': 'Новый клиент',
      },
      report_status: 'done',
      call_report: {
        '1': 'Да',
        '2': '85%',
        '3': 'Отлично',
        '4': 'Новый клиент',
      },
      transcript: 'Это транскрипт демо-звонка. Клиент интересовался услугами компании.',
    }),
  };
  
  tasks.unshift(newTask); // Добавляем в начало
  setDemoData('demo_tasks', tasks);
  
  return { task_id: newTask.id };
};
