/**
 * Сервис для работы с API саммаризации
 */

import { postToApi, getFromApi } from './apiClient';
import { logger } from '../utils/logger';

// Интерфейс для фильтра саммаризации
export interface SummarizationFilter {
  mode_question_id: number;
  short_name?: string;
  operation: string;
  value: string | string[];
}

// Интерфейс для создания саммаризации
export interface CreateSummarizationRequest {
  name: string;
  report_id: number;
  period_start: string; // ISO 8601 format
  period_end: string; // ISO 8601 format
  user_prompt: string;
  mode_question_ids: number[];
  filters: SummarizationFilter[];
  use_transcripts: boolean;
}

// Интерфейс для ответа при создании саммаризации
export interface CreateSummarizationResponse {
  id: number;
  name: string;
  report_id: number;
  period_start: string;
  period_end: string;
  user_prompt: string;
  mode_question_ids: number[];
  filters: SummarizationFilter[];
  created_at: string;
  updated_at: string;
}

// Статусы саммаризации
export type SummarizationStatus = 'completed' | 'in_progress' | 'error';

// Интерфейс для элемента саммаризации из списка
export interface SummarizationItem {
  id: number;
  created_at: string;
  name: string;
  report_id: number;
  created_by_id: number;
  period_start: string;
  period_end: string;
  user_prompt: string;
  summary_text: string;
  status: SummarizationStatus;
  error_message: string | null;
  tasks_count: number;
  filters: SummarizationFilter[];
  mode_question_ids?: number[];
}

// Интерфейс для ответа списка саммаризаций
export interface GetSummarizationsResponse {
  total_count: number;
  count: number;
  items: SummarizationItem[];
}

/**
 * Получение списка саммаризаций
 */
export const getSummarizations = async (
  limit?: number,
  offset?: number,
  status?: SummarizationStatus,
  companyId?: string
): Promise<GetSummarizationsResponse> => {
  try {
    let url = '/summarizations';
    const params: string[] = [];

    if (limit !== undefined) {
      params.push(`limit=${limit}`);
    }
    if (offset !== undefined) {
      params.push(`offset=${offset}`);
    }
    if (status !== undefined) {
      params.push(`status=${status}`);
    }
    if (companyId) {
      params.push(`company_id=${companyId}`);
    }

    if (params.length > 0) {
      url += `?${params.join('&')}`;
    }

    const response = await getFromApi<GetSummarizationsResponse>(url);
    return response;
  } catch (error) {
    logger.error('[summarizationService] Ошибка при получении саммаризаций:', error);
    throw error;
  }
};

/**
 * Создание новой саммаризации
 */
export const createSummarization = async (
  data: CreateSummarizationRequest
): Promise<CreateSummarizationResponse> => {
  try {
    const response = await postToApi<CreateSummarizationResponse>(
      '/summarizations',
      data
    );
    return response;
  } catch (error) {
    logger.error('[summarizationService] Ошибка при создании саммаризации:', error);
    throw error;
  }
};

// Интерфейс для ответа оценки стоимости
export interface SummarizationCostEstimate {
  min_cost: number;
  max_cost: number;
  input_tokens: number;
  tasks_count: number;
}

/**
 * Получение стоимости создания саммаризации
 */
export const estimateSummarizationCost = async (
  data: CreateSummarizationRequest
): Promise<SummarizationCostEstimate> => {
  try {
    const response = await postToApi<SummarizationCostEstimate>(
      '/summarizations/estimate_cost',
      data
    );
    return response;
  } catch (error) {
    logger.error('[summarizationService] Ошибка при получении стоимости саммаризации:', error);
    throw error;
  }
};

/**
 * Получение задач саммаризации
 */
export const getSummarizationTasks = async (
  summarizationId: number,
  limit?: number,
  offset?: number
): Promise<any> => {
  try {
    let url = `/summarizations/${summarizationId}/tasks`;
    const params: string[] = [];
    
    if (limit !== undefined) {
      params.push(`limit=${limit}`);
    }
    if (offset !== undefined) {
      params.push(`offset=${offset}`);
    }
    
    if (params.length > 0) {
      url += `?${params.join('&')}`;
    }
    
    const response = await getFromApi<any>(url);
    return response;
  } catch (error) {
    logger.error('[summarizationService] Ошибка при получении задач саммаризации:', error);
    throw error;
  }
};

/**
 * Преобразование даты в формат ISO 8601 без Z и с микросекундами
 * Формат: "2025-10-08T12:04:10.966354"
 * @param dateString - строка даты в формате "dd.mm.yyyy", "dd.mm.yyyy, HH:mm:ss", ISO формат или другой формат
 * @returns строка в ISO 8601 формате без Z и с микросекундами
 */
export const convertToISO8601 = (dateString: string | null): string => {
  if (!dateString) {
    // Возвращаем текущую дату в нужном формате
    const now = new Date();
    return formatToISO8601WithoutZ(now);
  }

  // Проверяем, если это уже ISO формат (содержит T)
  if (dateString.includes('T')) {
    // Если дата уже в формате "2025-10-08T12:04:10.966354" (без Z), возвращаем как есть
    if (!dateString.includes('Z') && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(dateString)) {
      // Убеждаемся, что есть микросекунды (6 цифр после точки)
      const match = dateString.match(/^(.+?)(\.\d+)?$/);
      if (match) {
        const [, base, microseconds] = match;
        if (microseconds) {
          // Форматируем микросекунды до 6 цифр
          const microsec = microseconds.substring(1).padEnd(6, '0').substring(0, 6);
          return `${base}.${microsec}`;
        } else {
          return `${base}.000000`;
        }
      }
      return dateString;
    }
    
    // Если дата в формате с Z, преобразуем
    try {
      const date = new Date(dateString);
      if (!isNaN(date.getTime())) {
        return formatToISO8601WithoutZ(date);
      }
    } catch (error) {
      logger.warn('[summarizationService] Не удалось распарсить ISO дату:', dateString);
    }
  }

  // Парсим формат dd.mm.yyyy, HH:mm:ss (русский формат с временем)
  const dateTimeRegex = /^(\d{2})\.(\d{2})\.(\d{4}),\s*(\d{2}):(\d{2}):(\d{2})$/;
  const dateTimeMatch = dateString.match(dateTimeRegex);
  
  if (dateTimeMatch) {
    const [, day, month, year, hour, minute, second] = dateTimeMatch;
    // Создаем дату в UTC с указанным временем
    const date = new Date(Date.UTC(
      parseInt(year), 
      parseInt(month) - 1, 
      parseInt(day),
      parseInt(hour),
      parseInt(minute),
      parseInt(second)
    ));
    if (!isNaN(date.getTime())) {
      return formatToISO8601WithoutZ(date);
    }
  }

  // Парсим формат dd.mm.yyyy (без времени)
  const dateRegex = /^(\d{2})\.(\d{2})\.(\d{4})$/;
  const dateMatch = dateString.match(dateRegex);
  
  if (dateMatch) {
    const [, day, month, year] = dateMatch;
    // Создаем дату в UTC на начало дня
    const date = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day)));
    if (!isNaN(date.getTime())) {
      return formatToISO8601WithoutZ(date);
    }
  }

  // Пытаемся распарсить как обычную дату (может быть в формате YYYY-MM-DD и т.д.)
  try {
    const parsedDate = new Date(dateString);
    if (!isNaN(parsedDate.getTime())) {
      return formatToISO8601WithoutZ(parsedDate);
    }
  } catch (error) {
    logger.warn('[summarizationService] Не удалось распарсить дату:', dateString, error);
  }

  // Если не удалось распарсить, возвращаем текущую дату
  logger.warn('[summarizationService] Используем текущую дату, т.к. не удалось распарсить:', dateString);
  return formatToISO8601WithoutZ(new Date());
};

/**
 * Форматирует дату в ISO 8601 формат без Z и с микросекундами
 * Формат: "2025-10-08T12:04:10.966354"
 */
function formatToISO8601WithoutZ(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  const hours = String(date.getUTCHours()).padStart(2, '0');
  const minutes = String(date.getUTCMinutes()).padStart(2, '0');
  const seconds = String(date.getUTCSeconds()).padStart(2, '0');
  const milliseconds = date.getUTCMilliseconds();
  
  // Форматируем миллисекунды в микросекунды (6 цифр)
  const microseconds = String(milliseconds * 1000).padStart(6, '0');
  
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.${microseconds}`;
}

