/**
 * Демо-версия сервиса работы с отчетами
 */

import { getDemoData, setDemoData, initDemoData, generateId } from './storageUtils';
import type { ReportApiResponse } from '../../pages/Reports/types';
import type { ReportFullResponse, ReportFullParams, ReportFullRequestBody, ViewBatch, FilterBatch, ColumnDisplayBatch, TaskBatch, QuestionBatch } from '../../types/report';
import { mockModeQuestions } from './mockData';

/**
 * Получает список отчетов с пагинацией и фильтрацией
 */
export const fetchReports = async (
  limit: number = 20,
  offset: number = 0,
  _companyId?: string
): Promise<{ total_count: number; count: number; items?: any[]; reports: any[] }> => {
  initDemoData();
  
  const reports = getDemoData<ReportApiResponse[]>('demo_reports') || [];
  const integrations = getDemoData<any[]>('demo_integrations') || [];
  
  
  // Преобразуем отчеты в формат, ожидаемый компонентом (с объектом integration)
  const transformedReports = reports.map(report => {
    const integration = integrations.find((i: any) => i.id === report.integration_id) || integrations[0] || {
      id: report.integration_id || 1,
      service_name: 'bitrix24',
    };
    
    const serviceName = integration?.service_name || 'bitrix24';
    
    
    return {
      ...report,
      integration: {
        id: integration.id,
        service_name: serviceName as "bitrix24" | "amocrm" | "beeline" | "sipuni" | "custom" | "zoom" | "mango" | "telegram",
      },
    };
  });
  
  const totalCount = transformedReports.length;
  const paginatedReports = transformedReports.slice(offset, offset + limit);
  
  
  return {
    total_count: totalCount,
    count: paginatedReports.length,
    items: paginatedReports,
    reports: paginatedReports,
  };
};

/**
 * Получает отчет по ID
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
 * Получает полные данные отчета (batch endpoint)
 */
export const fetchReportFull = async (
  reportId: number,
  params?: ReportFullParams,
  body?: ReportFullRequestBody
): Promise<ReportFullResponse> => {
  initDemoData();
  
  const reports = getDemoData<ReportApiResponse[]>('demo_reports') || [];
  const report = reports.find(r => r.id === reportId);
  
  if (!report) {
    throw new Error(`Отчет с ID ${reportId} не найден`);
  }
  
  const views = getDemoData<ViewBatch[]>('demo_views') || [];
  const reportViews = views.filter(v => v.report_id === reportId);
  
  // Получаем задачи для отчета (в демо фильтруем по report_id, чтобы новые отчёты показывали пустой список)
  let tasks = (getDemoData<any[]>('demo_tasks') || []).filter(
    (t) => t.report_id === reportId
  );

  // Проверяем и исправляем поврежденные данные в задачах
  // Если analyze_data содержит меньше 10 ключей, пересоздаем данные из mockTasks
  const doneTasks = tasks.filter(t => t.status === 'done' && t.analyze_data);
  let needsFix = false;
  if (doneTasks.length > 0) {
    const firstTask = doneTasks[0];
    try {
      const parsed = JSON.parse(firstTask.analyze_data || '{}');
      const keys = Object.keys(parsed);
      if (keys.length < 10) {
        console.warn(`[Demo] fetchReportFull - Tasks have corrupted data (only ${keys.length} keys)! Fixing...`);
        needsFix = true;
      }
    } catch (e) {
      console.warn(`[Demo] fetchReportFull - Tasks have corrupted data! Fixing...`);
      needsFix = true;
    }
  }
  
  // Если данные повреждены, переинициализируем их синхронно
  if (needsFix) {
    console.log('[Demo] fetchReportFull - Reinitializing corrupted tasks data...');
    // Импортируем синхронно
    const { mockTasks } = require('./mockData');
    const { setDemoData } = require('./storageUtils');
    // Перезагружаем задачи из моковых данных
    tasks = mockTasks;
    // Сохраняем исправленные данные
    setDemoData('demo_tasks', tasks);
    console.log('[Demo] fetchReportFull - Tasks data fixed!');
    tasks = tasks.filter((t) => t.report_id === reportId);
  }

  // Фильтрация по статусу
  if (params?.status) {
    tasks = tasks.filter(t => t.status === params.status);
  }
  
  // Фильтрация по архивированию
  if (params?.is_archived !== undefined) {
    tasks = tasks.filter(t => t.is_archived === params.is_archived);
  }
  
  // Фильтрация по дате создания (chart mode)
  if (params?.created_from) {
    const fromDate = new Date(params.created_from);
    tasks = tasks.filter(t => new Date(t.created) >= fromDate);
  }
  
  if (params?.created_to) {
    const toDate = new Date(params.created_to);
    tasks = tasks.filter(t => new Date(t.created) <= toDate);
  }
  
  // Применяем фильтры из вида (если указан viewId)
  let filters: FilterBatch[] = [];
  let columnDisplays: ColumnDisplayBatch[] = [];
  
  // Получаем вопросы для отчета, чтобы создать column_displays для всех колонок
  // Используем mockModeQuestions, фильтруя по report_id (для возврата в questions)
  const questions: QuestionBatch[] = mockModeQuestions
    .filter(q => q.report_id === reportId)
    .map(q => ({ ...q }));
  
  // Если для этого отчета нет вопросов, используем вопросы из отчета 1
  if (questions.length === 0) {
    const fallbackQuestions = mockModeQuestions
      .filter(q => q.report_id === 1)
      .map(q => ({ ...q, report_id: reportId }));
    questions.push(...fallbackQuestions);
  }
  
  // Создаем column_displays для ВСЕХ вопросов из questions (не из defaultQuestions)
  // Это гарантирует, что все колонки будут включены
  if (params?.table_settings_id) {
    const view = reportViews.find(v => v.id === params.table_settings_id);
    if (view) {
      // В демо-режиме создаем простые фильтры и column_displays
      filters = [
        { id: 1, mode_question_id: 1, operation: 'equals', value: 'Да' },
      ];
      // Включаем все колонки по умолчанию (используем questions, а не defaultQuestions)
      columnDisplays = questions.map((q, index) => ({
        id: index + 1,
        mode_question_id: q.id,
        is_on: true,
      }));
    }
  } else {
    // Если viewId не указан, включаем все колонки по умолчанию (используем questions, а не defaultQuestions)
    columnDisplays = questions.map((q, index) => ({
      id: index + 1,
      mode_question_id: q.id,
      is_on: true,
    }));
  }
  
  // Применяем temp_filters из body (если есть)
  if (body?.temp_filters && body.temp_filters.length > 0) {
    // В демо-режиме просто применяем фильтры к задачам
    // Упрощенная логика фильтрации
  }
  
  // Пагинация
  const limit = params?.limit || 20;
  const offset = params?.offset || 0;
  const paginatedTasks = tasks.slice(offset, offset + limit);
  
  // Преобразуем задачи в формат TaskBatch
  const taskBatches: TaskBatch[] = paginatedTasks.map(task => {
    // Для задач со статусом 'done' analyze_data должен быть строкой JSON с данными
    // В TaskBatch analyze_data имеет тип string, поэтому для задач без данных используем '{}'
    const analyzeData = task.analyze_data;
    
    // Проверяем, что для задач со статусом 'done' есть реальные данные
    if (task.status === 'done') {
      if (!analyzeData || analyzeData === '{}' || analyzeData === null) {
        // Задача без данных - используем пустой объект
      }
    }
    
    return {
      id: task.id,
      created: task.created,
      status: task.status,
      is_archived: task.is_archived,
      // Для задач со статусом 'done' analyze_data должен быть реальным JSON строкой
      // Если analyzeData равен null для задачи со статусом 'done', это ошибка данных
      // В TaskBatch analyze_data имеет тип string, поэтому для задач без данных используем '{}'
      analyze_data: analyzeData || (task.status === 'done' ? '{}' : '{}'),
      data: task.data || '{}',
    };
  });
  
  return {
    report: {
      id: report.id,
      name: report.name,
      description: report.description,
      active: report.active,
    },
    views: reportViews,
    tasks: {
      total_count: tasks.length,
      count: taskBatches.length,
      offset,
      limit,
      items: taskBatches,
    },
    questions,
    column_displays: columnDisplays,
    filters,
  };
};

/**
 * Создает новый отчет
 */
export const createReport = async (reportData: Partial<ReportApiResponse>): Promise<ReportApiResponse> => {
  initDemoData();
  
  const reports = getDemoData<ReportApiResponse[]>('demo_reports') || [];
  
  const newReport: ReportApiResponse = {
    id: generateId(),
    name: reportData.name || 'Новый отчет',
    description: reportData.description || '',
    created: new Date().toISOString(),
    priority: reportData.priority || 1,
    integration_id: reportData.integration_id || 1,
    settings: reportData.settings || '{}',
    filters: reportData.filters || '{}',
    crm_data: reportData.crm_data || '{}',
    context: reportData.context || '',
    active: reportData.active !== undefined ? reportData.active : true,
    sheet_id: reportData.sheet_id || null,
  };
  
  reports.push(newReport);
  setDemoData('demo_reports', reports);
  
  return newReport;
};

/**
 * Обновляет отчет
 */
export const updateReport = async (reportId: number, reportData: Partial<ReportApiResponse>): Promise<ReportApiResponse> => {
  initDemoData();
  
  const reports = getDemoData<ReportApiResponse[]>('demo_reports') || [];
  const reportIndex = reports.findIndex(r => r.id === reportId);
  
  if (reportIndex === -1) {
    throw new Error(`Отчет с ID ${reportId} не найден`);
  }
  
  const updatedReport: ReportApiResponse = {
    ...reports[reportIndex],
    ...reportData,
    id: reportId, // Не позволяем менять ID
  };
  
  reports[reportIndex] = updatedReport;
  setDemoData('demo_reports', reports);
  
  return updatedReport;
};

/**
 * Частично обновляет отчет (PATCH)
 */
export const patchReport = async (reportId: number, reportData: Partial<ReportApiResponse>): Promise<ReportApiResponse> => {
  return updateReport(reportId, reportData);
};

/**
 * Дублирует отчет
 */
export const duplicateReport = async (reportId: number): Promise<ReportApiResponse> => {
  initDemoData();
  
  const reports = getDemoData<ReportApiResponse[]>('demo_reports') || [];
  const report = reports.find(r => r.id === reportId);
  
  if (!report) {
    throw new Error(`Отчет с ID ${reportId} не найден`);
  }
  
  const duplicatedReport: ReportApiResponse = {
    ...report,
    id: generateId(),
    name: `${report.name} (копия)`,
    created: new Date().toISOString(),
  };
  
  reports.push(duplicatedReport);
  setDemoData('demo_reports', reports);
  
  return duplicatedReport;
};
