/**
 * Демо-версия сервиса работы с саммаризациями
 */

import { getDemoData, initDemoData } from './storageUtils';

/**
 * Получает задачи саммаризации
 */
export const getSummarizationTasks = async (
  summarizationId: number,
  limit: number = 20,
  offset: number = 0
): Promise<{
  total_count: number;
  count: number;
  items?: any[];
  tasks?: any[];
}> => {
  initDemoData();
  
  // В демо-режиме возвращаем задачи из demo_tasks, отфильтрованные по report_id саммаризации
  const summarizations = getDemoData<any[]>('demo_summarizations') || [];
  const summarization = summarizations.find(s => s.id === summarizationId.toString() || s.id === summarizationId);
  
  if (!summarization) {
    return {
      total_count: 0,
      count: 0,
      items: [],
      tasks: [],
    };
  }
  
  const tasks = getDemoData<any[]>('demo_tasks') || [];
  const reportId = summarization.report_id;
  
  // Фильтруем задачи по report_id (в демо-режиме упрощенно)
  const filteredTasks = tasks.filter(() => {
    // В демо-режиме все задачи принадлежат отчету 1
    return reportId === 1;
  });
  
  const paginatedTasks = filteredTasks.slice(offset, offset + limit);
  
  return {
    total_count: filteredTasks.length,
    count: paginatedTasks.length,
    items: paginatedTasks,
    tasks: paginatedTasks,
  };
};
