/**
 * tableDataService - Сервис для работы с API данных таблицы CallTable
 *
 * Предоставляет методы для:
 * - Загрузки вопросов (колонок) режима
 * - Загрузки ответов для задач
 * - CRUD операций над вопросами (создание, обновление, удаление)
 */

import { postToApi, patchToApi } from '../../../services/apiClient';
import type { ModeQuestion, ModeAnswer } from '../types';
import { mockModeQuestions } from '../../../services/demo/mockData';
import { getDemoData, initDemoData, getSavedModeQuestions, saveModeQuestions } from '../../../services/demo/storageUtils';
import { convertBatchQuestionsToModeQuestions } from '../../../utils/reportTransformers';
import type { QuestionBatch } from '../../../types/report';

// ============================================================================
// Types
// ============================================================================

/** Данные для создания вопроса */
export interface CreateQuestionData {
  name: string;
  index: number;
  reportId: number;
  question: string | null;
  context: string | null;
  answer_format: string;
  answer_type: string;
  answer_options?: string[] | null;
  variant_colors?: Record<string, string> | null;
  formula?: string;
  calc_type?: string;
  is_active?: boolean;
  data: {
    frontend: {
      css: {
        width: number;
        fixed: boolean;
        filled: boolean;
        inversion: boolean;
      };
    };
  };
}

/** Данные для обновления вопроса */
export interface UpdateQuestionData {
  name: string;
  index: number;
  reportId: number;
  question: string | null;
  context: string | null;
  answer_format: string | null | undefined;
  answer_type: string;
  answer_options?: string[] | null;
  variant_colors?: Record<string, string> | null;
  formula?: string;
  calc_type?: string;
  is_active?: boolean;
  data: {
    frontend: {
      css: {
        width: number;
        fixed: boolean;
        filled: boolean;
        inversion: boolean;
      };
    };
  };
}

// ============================================================================
// Helper functions
// ============================================================================
// API Functions
// ============================================================================

/**
 * Загружает вопросы (колонки) для отчёта
 *
 * @param reportId - ID отчёта
 * @param isMain - Если false, загружает только AI и formula вопросы
 * @returns Массив вопросов
 */
export const fetchModeQuestions = async (
  reportId: number,
  isMain: boolean = true
): Promise<ModeQuestion[]> => {
  // ДЕМО-РЕЖИМ: Используем моковые данные вместо API запроса
  initDemoData();
  
  // Пытаемся загрузить сохраненные вопросы из localStorage
  let savedQuestions = getSavedModeQuestions(reportId);
  
  // Если сохраненных вопросов нет, используем моковые данные
  if (!savedQuestions || savedQuestions.length === 0) {
    // Получаем вопросы для отчета из моковых данных
    let questions: QuestionBatch[] = mockModeQuestions
      .filter(q => q.report_id === reportId)
      .map(q => ({ ...q }));
    
    // Если для этого отчета нет вопросов, используем вопросы из отчета 1
    if (questions.length === 0) {
      const fallbackQuestions = mockModeQuestions
        .filter(q => q.report_id === 1)
        .map(q => ({ ...q, report_id: reportId }));
      questions = fallbackQuestions;
    }
    
    // Сохраняем начальные вопросы в localStorage
    saveModeQuestions(reportId, questions);
    savedQuestions = questions;
  }
  
  // Преобразуем в QuestionBatch формат для обработки
  let questions: QuestionBatch[] = savedQuestions.map(q => ({
    ...q,
    // Убеждаемся, что все поля присутствуют
    data: q.data || (typeof q.data === 'string' ? q.data : JSON.stringify(q.data || {})),
    // Убеждаемся, что report_id установлен
    report_id: q.report_id || reportId,
  }));
  
  // Если isMain = false, фильтруем только AI и formula вопросы
  if (!isMain) {
    questions = questions.filter(q => q.calc_type === 'ai' || q.calc_type === 'formula');
  }
  
  // Преобразуем QuestionBatch в ModeQuestion
  return convertBatchQuestionsToModeQuestions(questions);
};

/**
 * Загружает ответы для указанных задач с пагинацией
 *
 * @param _reportId - ID отчёта (не используется в текущей реализации)
 * @param taskIds - Массив ID задач
 * @returns Массив ответов
 */
export const fetchModeAnswersForTasks = async (
  _reportId: number,
  taskIds: number[]
): Promise<ModeAnswer[]> => {
  // ДЕМО-РЕЖИМ: Используем моковые данные вместо API запроса
  initDemoData();
  
  // Если нет task_id, возвращаем пустой массив
  if (!taskIds || taskIds.length === 0) {
    return [];
  }

  // Получаем задачи из моковых данных
  const tasks = getDemoData<any[]>('demo_tasks') || [];
  
  // Фильтруем задачи по taskIds и статусу 'done'
  const relevantTasks = tasks.filter(
    t => taskIds.includes(t.id) && t.status === 'done' && t.analyze_data
  );
  
  // Преобразуем задачи в формат ModeAnswer
  const answers: ModeAnswer[] = [];
  let answerIdCounter = 1;
  
  for (const task of relevantTasks) {
    try {
      let analyzeData = task.analyze_data;
      if (typeof analyzeData === 'string') {
        analyzeData = JSON.parse(analyzeData);
      }
      
      if (analyzeData && typeof analyzeData === 'object' && !Array.isArray(analyzeData)) {
        // Создаем ModeAnswer для каждого вопроса в analyze_data
        Object.entries(analyzeData as Record<string, unknown>).forEach(([questionId, value]) => {
          const qId = Number(questionId);
          if (!isNaN(qId) && value !== null && value !== undefined) {
            answers.push({
              id: answerIdCounter++,
              task_id: task.id,
              question_id: qId,
              answer_text: String(value),
            });
          }
        });
      }
    } catch (e) {
      console.warn(`[Demo] Failed to parse analyze_data for task ${task.id}:`, e);
    }
  }
  
  return answers;
};

/**
 * Обновляет индекс (порядок) вопроса
 *
 * @param questionId - ID вопроса
 * @param newIndex - Новый индекс колонки
 * @returns Обновлённый вопрос
 */
export const updateQuestionIndex = async (
  questionId: number,
  newIndex: number
): Promise<unknown> => {
  // ДЕМО-РЕЖИМ: Сохраняем в localStorage вместо API запроса
  initDemoData();
  
  // Находим вопрос во всех отчетах и обновляем его column_index
  const reports = getDemoData<any[]>('demo_reports') || [];
  
  // Если отчетов нет, инициализируем их
  if (reports.length === 0) {
    // Используем динамический импорт для избежания циклических зависимостей
    const mockDataModule = await import('../../../services/demo/mockData');
    const storageUtilsModule = await import('../../../services/demo/storageUtils');
    const { setDemoData } = storageUtilsModule;
    setDemoData('demo_reports', mockDataModule.mockReports);
    reports.push(...mockDataModule.mockReports);
  }
  
  for (const report of reports) {
    // Убеждаемся, что вопросы для отчета инициализированы
    let savedQuestions = getSavedModeQuestions(report.id);
    if (!savedQuestions || savedQuestions.length === 0) {
      // Инициализируем вопросы из mockData
      const mockDataModule = await import('../../../services/demo/mockData');
      let questions = mockDataModule.mockModeQuestions
        .filter((q: QuestionBatch) => q.report_id === report.id)
        .map((q: QuestionBatch) => ({ ...q }));
      
      if (questions.length === 0) {
        // Используем вопросы из отчета 1 как fallback
        questions = mockDataModule.mockModeQuestions
          .filter((q: QuestionBatch) => q.report_id === 1)
          .map((q: QuestionBatch) => ({ ...q, report_id: report.id }));
      }
      
      saveModeQuestions(report.id, questions);
      savedQuestions = questions;
    }
    
    if (savedQuestions && Array.isArray(savedQuestions)) {
      const questionIndex = savedQuestions.findIndex(q => q.id === questionId);
      if (questionIndex !== -1) {
        // Обновляем column_index вопроса
        savedQuestions[questionIndex] = {
          ...savedQuestions[questionIndex],
          column_index: newIndex,
        };
        
        // Сохраняем обновленные вопросы
        saveModeQuestions(report.id, savedQuestions);
        
        // Возвращаем обновленный вопрос
        return savedQuestions[questionIndex];
      }
    }
  }
  
  // Если вопрос не найден, возвращаем пустой объект
  return { id: questionId, column_index: newIndex };
};

/**
 * Создаёт новый вопрос (колонку)
 *
 * @param data - Данные для создания вопроса
 * @returns Созданный вопрос
 */
export const createQuestion = async (
  data: CreateQuestionData
): Promise<ModeQuestion> => {
  if (!data.reportId) {
    throw new Error('reportId не передан для создания вопроса');
  }

  // Подготавливаем данные для API запроса
  const requestData: Record<string, unknown> = {
    report_id: data.reportId,
    short_name: data.name,
    question_text: data.question,
    context: data.context,
    answer_format: data.answer_format,
    answer_type: data.answer_type,
    column_index: data.index,
    is_active: data.is_active !== undefined ? data.is_active : true,
  };

  // Добавляем calc_type если он задан (для формулы)
  if (data.calc_type) {
    requestData.calc_type = data.calc_type;
  }

  // Добавляем варианты ответов только если они есть (преобразуем в JSON строку)
  if (data.answer_options && data.answer_options.length > 0) {
    requestData.answer_options = JSON.stringify(data.answer_options);
  } else if (data.answer_options === null) {
    requestData.answer_options = null;
  }

  // Добавляем цвета вариантов если они заданы (преобразуем в JSON строку)
  if (data.variant_colors && Object.keys(data.variant_colors).length > 0) {
    requestData.variant_colors = JSON.stringify(data.variant_colors);
  } else if (data.variant_colors === null) {
    requestData.variant_colors = null;
  }

  // Добавляем формулу если она задана
  if (data.formula) {
    requestData.formula = data.formula;
  }

  // Добавляем структуру data с CSS параметрами
  if (data.data) {
    requestData.data = JSON.stringify(data.data);
  }

  const result = await postToApi<ModeQuestion>('/mode_questions', requestData);
  return result;
};

/**
 * Обновляет существующий вопрос (колонку)
 *
 * @param questionId - ID вопроса
 * @param data - Данные для обновления
 * @returns Обновлённый вопрос
 */
export const updateQuestion = async (
  questionId: number,
  data: UpdateQuestionData
): Promise<ModeQuestion> => {
  // ДЕМО-РЕЖИМ: Сохраняем в localStorage вместо API запроса
  if (!data.reportId) {
    throw new Error('reportId не передан для обновления вопроса');
  }
  
  initDemoData();
  
  // Получаем сохраненные вопросы для отчета
  let savedQuestions = getSavedModeQuestions(data.reportId);
  if (!savedQuestions || !Array.isArray(savedQuestions) || savedQuestions.length === 0) {
    // Инициализируем вопросы из mockData если их нет
    let questions: QuestionBatch[] = mockModeQuestions
      .filter(q => q.report_id === data.reportId)
      .map(q => ({ ...q }));
    
    if (questions.length === 0) {
      // Используем вопросы из отчета 1 как fallback
      questions = mockModeQuestions
        .filter(q => q.report_id === 1)
        .map(q => ({ ...q, report_id: data.reportId }));
    }
    
    saveModeQuestions(data.reportId, questions);
    savedQuestions = questions;
  }
  
  // Находим вопрос для обновления
  const questionIndex = savedQuestions.findIndex(q => q.id === questionId);
  if (questionIndex === -1) {
    throw new Error(`Вопрос с ID ${questionId} не найден`);
  }
  
  const question = savedQuestions[questionIndex];
  
  // Обновляем данные вопроса
  const updatedQuestion: QuestionBatch = {
    ...question,
    short_name: data.name,
    column_index: data.index,
    answer_format: data.answer_format || question.answer_format,
    answer_type: data.answer_type || question.answer_type,
    is_active: data.is_active !== undefined ? data.is_active : (question.is_active ?? true),
  };
  
  // Обновляем формулу если она задана
  if (data.formula !== undefined) {
    updatedQuestion.formula = data.formula;
  } else if (data.question !== null && data.question !== undefined) {
    // Если передан question_text, используем его как formula
    updatedQuestion.formula = data.question;
  }
  
  // Обновляем calc_type если он задан
  if (data.calc_type !== undefined) {
    updatedQuestion.calc_type = data.calc_type;
  }
  
  // Обновляем варианты ответов
  if (data.answer_options !== undefined) {
    updatedQuestion.answer_options = data.answer_options 
      ? JSON.stringify(data.answer_options) 
      : null;
  }
  
  // Обновляем цвета вариантов
  if (data.variant_colors !== undefined) {
    updatedQuestion.variant_colors = data.variant_colors 
      ? JSON.stringify(data.variant_colors) 
      : null;
  }
  
  // Обновляем структуру data с CSS параметрами (ширина колонки и другие настройки)
  if (data.data) {
    updatedQuestion.data = JSON.stringify(data.data);
  }
  
  // Сохраняем обновленный вопрос
  savedQuestions[questionIndex] = updatedQuestion;
  saveModeQuestions(data.reportId, savedQuestions);
  
  // Преобразуем в ModeQuestion и возвращаем
  const modeQuestions = convertBatchQuestionsToModeQuestions([updatedQuestion]);
  return modeQuestions[0];
};

/**
 * Удаляет вопрос (деактивирует колонку)
 *
 * @param questionId - ID вопроса
 * @returns Результат операции
 */
export const deleteQuestion = async (questionId: number): Promise<unknown> => {
  return patchToApi(`/mode_questions/${questionId}`, { is_active: false });
};

// ============================================================================
// Default export as service object
// ============================================================================

export const tableDataService = {
  fetchModeQuestions,
  fetchModeAnswersForTasks,
  updateQuestionIndex,
  createQuestion,
  updateQuestion,
  deleteQuestion,
};
