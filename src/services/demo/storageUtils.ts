/**
 * Утилиты для работы с localStorage в демо-режиме
 */

// Импортируем мок-данные синхронно
import { 
  mockUser, 
  mockCompany, 
  mockCompanyUsers,
  mockIntegrations, 
  mockReports, 
  mockTasks, 
  mockViews, 
  mockDashboards, 
  mockDashboardWidgets,
  mockCharts,
  mockChartParameters,
  mockChartFilters,
  mockSummarizations 
} from './mockData';

/**
 * Генерирует уникальный ID на основе timestamp и случайного числа
 */
export const generateId = (): number => {
  return Date.now() + Math.floor(Math.random() * 1000);
};

/**
 * Получает данные из localStorage по ключу
 */
export const getDemoData = <T>(key: string): T | null => {
  try {
    const data = localStorage.getItem(key);
    if (!data) return null;
    return JSON.parse(data) as T;
  } catch (error) {
    console.error(`[Demo] Ошибка чтения данных из localStorage (${key}):`, error);
    return null;
  }
};

/**
 * Сохраняет данные в localStorage по ключу
 */
export const setDemoData = <T>(key: string, data: T): void => {
  try {
    const jsonStr = JSON.stringify(data);
    // Проверяем задачи на наличие всех ключей в analyze_data
    if (key === 'demo_tasks' && Array.isArray(data)) {
      const tasks = data as Array<{ id: number; analyze_data: string | null }>;
      const doneTasks = tasks.filter(t => t.analyze_data);
      if (doneTasks.length > 0) {
        void doneTasks[0];
      }
    }
    localStorage.setItem(key, jsonStr);
  } catch (error) {
    console.error(`[Demo] Ошибка записи данных в localStorage (${key}):`, error);
  }
};

/**
 * Удаляет данные из localStorage по ключу
 */
export const removeDemoData = (key: string): void => {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error(`[Demo] Ошибка удаления данных из localStorage (${key}):`, error);
  }
};

/**
 * Проверяет, инициализированы ли демо-данные
 */
export const isDemoDataInitialized = (): boolean => {
  return localStorage.getItem('demo_initialized') === 'true';
};

/**
 * Помечает демо-данные как инициализированные
 */
export const markDemoDataInitialized = (): void => {
  localStorage.setItem('demo_initialized', 'true');
};

/**
 * Очищает все демо-данные (кроме токена авторизации)
 */
export const clearAllDemoData = (): void => {
  const keys = [
    'demo_user',
    'demo_reports',
    'demo_dashboards',
    'demo_dashboard_widgets',
    'demo_charts',
    'demo_chart_parameters',
    'demo_chart_filters',
    'demo_summarizations',
    'demo_integrations',
    'demo_tasks',
    'demo_views',
    'demo_companies',
    'demo_company_users',
    'demo_initialized',
  ];
  
  keys.forEach(key => {
    localStorage.removeItem(key);
  });
};

/**
 * Получает сохраненные вопросы для отчета из localStorage
 */
export const getSavedModeQuestions = (reportId: number): any[] | null => {
  return getDemoData<any[]>(`demo_mode_questions_${reportId}`);
};

/**
 * Сохраняет вопросы для отчета в localStorage
 */
export const saveModeQuestions = (reportId: number, questions: any[]): void => {
  setDemoData(`demo_mode_questions_${reportId}`, questions);
};

/**
 * Инициализирует демо-данные, если они еще не инициализированы
 */
export const initDemoData = (): void => {
  if (isDemoDataInitialized()) {
    const tasks = getDemoData<any[]>('demo_tasks');
    
    // Проверяем задачи на наличие всех ключей в analyze_data
    if (tasks && Array.isArray(tasks)) {
      const doneTasks = tasks.filter(t => t.status === 'done' && t.analyze_data);
      if (doneTasks.length > 0) {
        const firstTask = doneTasks[0];
        try {
          const parsed = JSON.parse(firstTask.analyze_data || '{}');
          const keys = Object.keys(parsed);
          if (keys.length < 10) {
            // Переинициализируем данные, если они повреждены
            removeDemoData('demo_initialized');
            removeDemoData('demo_tasks');
            // Продолжаем инициализацию ниже
          } else {
            return;
          }
        } catch (e) {
          removeDemoData('demo_initialized');
          // Продолжаем инициализацию ниже
        }
      } else {
        return;
      }
    } else {
      return;
    }
  }
  
  setDemoData('demo_user', mockUser);
  setDemoData('demo_companies', [mockCompany]);
  setDemoData('demo_company_users', mockCompanyUsers);
  setDemoData('demo_integrations', mockIntegrations);
  setDemoData('demo_reports', mockReports);
  setDemoData('demo_tasks', mockTasks);
  
  // Проверяем, что данные сохранились правильно
  const savedTasks = getDemoData<any[]>('demo_tasks');
  if (savedTasks && Array.isArray(savedTasks)) {
    const doneTasks = savedTasks.filter(t => t.status === 'done' && t.analyze_data);
    if (doneTasks.length > 0) {
      const firstTask = doneTasks[0];
      try {
        const parsed = JSON.parse(firstTask.analyze_data || '{}');
        const keys = Object.keys(parsed);
        if (keys.length < 10) {
          // Пытаемся исправить, пересохранив данные напрямую
          localStorage.setItem('demo_tasks', JSON.stringify(mockTasks));
        }
      } catch (e) {
        // Игнорируем ошибки проверки
      }
    }
  }
  
  setDemoData('demo_views', mockViews);
  setDemoData('demo_dashboards', mockDashboards);
  setDemoData('demo_dashboard_widgets', mockDashboardWidgets);
  setDemoData('demo_charts', mockCharts);
  setDemoData('demo_chart_parameters', mockChartParameters);
  setDemoData('demo_chart_filters', mockChartFilters);
  setDemoData('demo_summarizations', mockSummarizations);
  markDemoDataInitialized();
};
