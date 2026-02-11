/**
 * Утилиты для работы с вопросами (mode_question)
 * Единый источник правды для парсинга answer_options и определения типов данных
 */

import { ModeQuestion } from '../components/CreateChartModalNew/types';
import { MetricDataType } from '../types/dashboard';

/**
 * Парсинг answer_options в массив строк
 * Обрабатывает различные форматы: массив, JSON строка, строка с разделителями
 *
 * @param answerOptions - Варианты ответа (массив, JSON строка или строка с разделителями)
 * @returns Массив строк вариантов ответа
 */
export function parseAnswerOptions(
  answerOptions: string[] | string | null | undefined
): string[] {
  if (!answerOptions) return [];

  // Если уже массив - фильтруем непустые строки
  if (Array.isArray(answerOptions)) {
    return answerOptions.filter(
      (opt): opt is string => typeof opt === 'string' && opt.length > 0
    );
  }

  // Если строка
  if (typeof answerOptions === 'string') {
    const trimmed = answerOptions.trim();

    // Пробуем распарсить как JSON массив
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (opt): opt is string => typeof opt === 'string' && opt.length > 0
          );
        }
      } catch {
        // Если не JSON, парсим как строку с разделителем
      }
    }

    // Разделяем по запятой, точке с запятой или вертикальной черте
    return answerOptions
      .split(/[,;|]/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }

  return [];
}

/**
 * Получить варианты ответа для вопроса
 *
 * @param question - Вопрос из mode_question
 * @returns Массив вариантов ответа
 */
export function getAnswerOptionsFromQuestion(question: ModeQuestion | null | undefined): string[] {
  if (!question || !question.answer_options) return [];
  return parseAnswerOptions(question.answer_options);
}

/**
 * Определить тип данных метрики по answer_type вопроса
 * Для number widget и chart parameters
 *
 * @param answerType - Тип ответа из question.answer_type
 * @param answerFormat - Формат ответа из question.answer_format
 * @returns MetricDataType
 */
export function determineMetricDataType(
  answerType: string | null | undefined,
  answerFormat: string | null | undefined
): MetricDataType {
  const type = answerType?.toLowerCase();
  const format = answerFormat?.toLowerCase();

  // Процент
  if (format === 'percentage' || type === 'percent' || type === 'percentage') {
    return 'percent';
  }

  // Выбор из вариантов
  if (
    type === 'answer_variant' ||
    type === 'multiple_choice' ||
    type === 'rating'
  ) {
    return 'multiple_choice';
  }

  // Целое число по умолчанию
  return 'integer';
}

/**
 * Определить тип данных метрики по вопросу
 *
 * @param question - Вопрос из mode_question
 * @returns MetricDataType
 */
export function getMetricDataTypeFromQuestion(question: ModeQuestion | null | undefined): MetricDataType {
  if (!question) return 'integer';
  return determineMetricDataType(question.answer_type, question.answer_format);
}

/**
 * Проверить, является ли вопрос multiple_choice
 *
 * @param question - Вопрос из mode_question
 * @returns true если вопрос имеет тип multiple_choice
 */
export function isMultipleChoiceQuestion(question: ModeQuestion | null | undefined): boolean {
  if (!question) return false;
  return getMetricDataTypeFromQuestion(question) === 'multiple_choice';
}
