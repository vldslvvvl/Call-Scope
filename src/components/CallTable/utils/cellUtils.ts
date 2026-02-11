/**
 * cellUtils - Утилиты для обработки значений ячеек таблицы
 *
 * Предоставляет функции для:
 * - Нормализации форматов ответов
 * - Обработки значений ячеек
 * - Расчёта цветовых градиентов
 * - Определения типов значений
 */

import type { ModeQuestion } from '../types';
import { isEmptyValue } from './isEmptyValue';

// ============================================================================
// Constants
// ============================================================================

/**
 * Маппинг вариантов написания answer_format к стандартным значениям
 */
export const ANSWER_FORMAT_MAPPING: Record<string, string> = {
  // Ненумерованный список
  'Ненумерованный список': 'unordered_list',
  'unordered_list': 'unordered_list',
  'unordered list': 'unordered_list',
  // Нумерованный список
  'numbered_list': 'numbered_list',
  'Нумерованный список': 'numbered_list',
  'numbered list': 'numbered_list',
  // Число
  'number': 'number',
  'число': 'number',
  // Процент
  'percentage': 'percentage',
  'percent': 'percentage',
  // Вариант ответа
  'answer_variant': 'answer_variant',
  // Рейтинг
  'rating': 'rating',
};

// ============================================================================
// Format normalization
// ============================================================================

/**
 * Нормализует answer_format к стандартному значению
 */
export const normalizeAnswerFormat = (
  answerFormat: string | null | undefined
): string | null => {
  if (!answerFormat || typeof answerFormat !== 'string') {
    return null;
  }

  const lowerFormat = answerFormat.toLowerCase().trim();

  // Сначала проверяем точное совпадение (с учетом регистра)
  if (ANSWER_FORMAT_MAPPING[answerFormat]) {
    return ANSWER_FORMAT_MAPPING[answerFormat];
  }

  // Затем проверяем без учета регистра
  if (ANSWER_FORMAT_MAPPING[lowerFormat]) {
    return ANSWER_FORMAT_MAPPING[lowerFormat];
  }

  // Проверяем, начинается ли формат с "number from" (для диапазонов)
  if (lowerFormat.startsWith('number from')) {
    return answerFormat; // Возвращаем оригинал для диапазонов
  }

  // Если не найдено совпадение, возвращаем оригинал
  return answerFormat;
};

// ============================================================================
// Value processing
// ============================================================================

/**
 * Обрабатывает значение ответа в зависимости от формата
 */
export const processAnswerValue = (
  value: string,
  answerFormat: string | null | undefined,
  answerType?: string | null | undefined
): string => {
  // Для типа percent всегда добавляем % если его нет
  if (answerType === 'percent' && value) {
    const trimmedValue = value.trim();

    // Проверяем, является ли значение пустым (знак минуса) - НЕ добавляем %
    if (isEmptyValue(trimmedValue)) {
      return trimmedValue;
    }

    // Убираем существующий % если есть, чтобы избежать дублирования
    const cleanValue = trimmedValue.replace(/%/g, '').trim();
    // Проверяем, что это число
    if (/^\d+(?:\.\d+)?$/.test(cleanValue)) {
      return `${cleanValue}%`;
    }
    // Если уже есть %, возвращаем как есть
    if (trimmedValue.includes('%')) {
      return trimmedValue;
    }
    // Если это не число и не содержит %, возвращаем как есть
    return trimmedValue;
  }

  // Проверяем, что answerFormat не null и не undefined
  if (!answerFormat || typeof answerFormat !== 'string') {
    return value || '';
  }

  // Нормализуем формат
  const normalizedFormat = normalizeAnswerFormat(answerFormat);

  if (normalizedFormat === 'numbered_list') {
    // Для numbered_list возвращаем значение как есть, обработка будет в компоненте
    return value;
  }
  if (normalizedFormat === 'unordered_list') {
    // Для unordered_list возвращаем значение как есть, обработка будет в компоненте
    return value;
  }
  return value;
};

// ============================================================================
// Value type detection
// ============================================================================

/**
 * Определяет, является ли значение процентным
 */
export const isPercentageValue = (value: string): boolean => {
  if (!value || typeof value !== 'string') return false;

  const trimmedValue = value.trim();

  // Значение является процентным только если содержит знак %
  if (trimmedValue.includes('%')) {
    const withoutPercent = trimmedValue.replace(/%/g, '').trim();
    return /^\d+(?:\.\d+)?$/.test(withoutPercent);
  }

  return false;
};

/**
 * Определяет, является ли ответ ссылкой
 */
export const isLinkValue = (value: string): boolean => {
  if (!value || typeof value !== 'string') return false;

  const trimmedValue = value.trim();

  // Проверяем, что это одно слово (нет пробелов) и начинается с https
  if (trimmedValue.includes(' ') || trimmedValue.length === 0) {
    return false;
  }

  // Проверяем, что значение начинается с https:// или http://
  return (
    trimmedValue.toLowerCase().startsWith('https://') ||
    trimmedValue.toLowerCase().startsWith('http://')
  );
};

// ============================================================================
// Number range extraction
// ============================================================================

/**
 * Извлекает диапазон из answer_format вида "number from X to Y"
 */
export const extractNumberRange = (
  answerFormat: string | null | undefined
): { min: number; max: number } | null => {
  if (!answerFormat || typeof answerFormat !== 'string') {
    return null;
  }

  const match = answerFormat.match(
    /^number from (\d+(?:\.\d+)?) to (\d+(?:\.\d+)?)$/
  );
  if (match) {
    return {
      min: parseFloat(match[1]),
      max: parseFloat(match[2]),
    };
  }
  return null;
};

// ============================================================================
// Gradient color calculations
// ============================================================================

/**
 * Рассчитывает цвет градиента на основе значения в диапазоне
 */
export const calculateGradientColor = (
  value: number,
  min: number,
  max: number,
  inversion: boolean = false
): string => {
  // Нормализуем значение в диапазоне 0-1
  const normalizedValue = Math.max(0, Math.min(1, (value - min) / (max - min)));

  // Определяем цвета градиента
  const greenColor = { r: 193, g: 220, b: 91 }; // #C1DC5B
  const redColor = { r: 220, g: 91, b: 91 }; // #DC5B5B

  let startColor, endColor;

  if (inversion) {
    // При инверсии: зелёный для малых значений, красный для больших
    startColor = greenColor;
    endColor = redColor;
  } else {
    // Обычный: красный для малых значений, зелёный для больших
    startColor = redColor;
    endColor = greenColor;
  }

  // Интерполируем цвет
  const r = Math.round(
    startColor.r + (endColor.r - startColor.r) * normalizedValue
  );
  const g = Math.round(
    startColor.g + (endColor.g - startColor.g) * normalizedValue
  );
  const b = Math.round(
    startColor.b + (endColor.b - startColor.b) * normalizedValue
  );

  return `rgb(${r}, ${g}, ${b})`;
};

/**
 * Рассчитывает цвет градиента для процентов (0-100)
 * Использует трёхцветный градиент: красный -> жёлтый -> зелёный
 */
export const calculatePercentageGradientColor = (
  value: number,
  inversion: boolean = false
): string => {
  // Нормализуем значение в диапазоне 0-1
  const normalizedValue = Math.max(0, Math.min(1, value / 100));

  // Определяем цвета градиента для процентов
  const redColor = { r: 220, g: 91, b: 91 }; // #DC5B5B
  const yellowColor = { r: 255, g: 205, b: 96 }; // #FFCD60
  const greenColor = { r: 193, g: 220, b: 91 }; // #C1DC5B

  let resultColor;

  if (inversion) {
    // При инверсии: зеленый для малых значений, красный для больших
    if (normalizedValue <= 0.5) {
      // Интерполяция между зеленым и желтым
      const localNormalized = normalizedValue * 2;
      resultColor = {
        r: Math.round(
          greenColor.r + (yellowColor.r - greenColor.r) * localNormalized
        ),
        g: Math.round(
          greenColor.g + (yellowColor.g - greenColor.g) * localNormalized
        ),
        b: Math.round(
          greenColor.b + (yellowColor.b - greenColor.b) * localNormalized
        ),
      };
    } else {
      // Интерполяция между желтым и красным
      const localNormalized = (normalizedValue - 0.5) * 2;
      resultColor = {
        r: Math.round(
          yellowColor.r + (redColor.r - yellowColor.r) * localNormalized
        ),
        g: Math.round(
          yellowColor.g + (redColor.g - yellowColor.g) * localNormalized
        ),
        b: Math.round(
          yellowColor.b + (redColor.b - yellowColor.b) * localNormalized
        ),
      };
    }
  } else {
    // Обычный: красный для малых значений, зеленый для больших
    if (normalizedValue <= 0.5) {
      // Интерполяция между красным и желтым
      const localNormalized = normalizedValue * 2;
      resultColor = {
        r: Math.round(
          redColor.r + (yellowColor.r - redColor.r) * localNormalized
        ),
        g: Math.round(
          redColor.g + (yellowColor.g - redColor.g) * localNormalized
        ),
        b: Math.round(
          redColor.b + (yellowColor.b - redColor.b) * localNormalized
        ),
      };
    } else {
      // Интерполяция между желтым и зеленым
      const localNormalized = (normalizedValue - 0.5) * 2;
      resultColor = {
        r: Math.round(
          yellowColor.r + (greenColor.r - yellowColor.r) * localNormalized
        ),
        g: Math.round(
          yellowColor.g + (greenColor.g - yellowColor.g) * localNormalized
        ),
        b: Math.round(
          yellowColor.b + (greenColor.b - yellowColor.b) * localNormalized
        ),
      };
    }
  }

  return `rgb(${resultColor.r}, ${resultColor.g}, ${resultColor.b})`;
};

// ============================================================================
// Cell gradient styles
// ============================================================================

/**
 * Возвращает стили ячейки с градиентом для числового диапазона
 */
export const getCellGradientStyle = (
  value: string,
  question: ModeQuestion
): React.CSSProperties => {
  try {
    // Парсим CSS настройки из data
    if (!question.data) return {};

    const parsedData = JSON.parse(question.data);
    const cssSettings = parsedData?.frontend?.css;

    if (!cssSettings?.filled) return {};

    // Проверяем, что это числовой диапазон
    const range = extractNumberRange(question.answer_format);
    if (!range) return {};

    // Парсим значение как число
    const numValue = parseFloat(value);
    if (isNaN(numValue)) return {};

    // Рассчитываем цвет фона
    const backgroundColor = calculateGradientColor(
      numValue,
      range.min,
      range.max,
      cssSettings.inversion || false
    );

    return { backgroundColor };
  } catch {
    return {};
  }
};

/**
 * Возвращает стили ячейки с градиентом для процентов
 */
export const getPercentageCellGradientStyle = (
  value: string,
  question: ModeQuestion
): React.CSSProperties => {
  try {
    // Парсим процентное значение
    const numericValue = parseInt(value.replace('%', '')) || 0;
    if (numericValue < 0 || numericValue > 100) return {};

    // Получаем настройки инверсии из CSS или используем false по умолчанию
    let inversion = false;
    if (question.data) {
      try {
        const parsedData = JSON.parse(question.data);
        const cssSettings = parsedData?.frontend?.css;
        inversion = cssSettings?.inversion || false;
      } catch {
        // Игнорируем ошибки парсинга, используем значение по умолчанию
      }
    }

    // Рассчитываем цвет фона (для процентов filled всегда = true)
    const backgroundColor = calculatePercentageGradientColor(
      numericValue,
      inversion
    );

    return { backgroundColor };
  } catch {
    return {};
  }
};
