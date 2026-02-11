/**
 * Утилиты для работы с metric_condition
 * Единый источник правды для парсинга и сериализации metric_condition
 *
 * API контракт:
 * - metric_condition — это JSON строка массива вариантов, например '["Да", "Нет"]'
 * - Для integer/percent параметров: null
 * - Для multiple_choice параметров с выбранными вариантами: '["val1", "val2"]'
 */

import { logger } from './logger';

/**
 * Тип metric_condition который может прийти с API
 * Поддерживает обратную совместимость со старым форматом { variants: [...] }
 */
export type MetricConditionInput =
  | string                    // JSON строка: '["Да", "Нет"]'
  | string[]                  // Уже распарсенный массив
  | { variants?: string[] }   // Легаси формат
  | null
  | undefined;

/**
 * Парсинг metric_condition из различных форматов в массив строк
 *
 * Поддерживает:
 * - JSON строка: '["Да", "Нет"]' -> ["Да", "Нет"]
 * - Массив: ["Да", "Нет"] -> ["Да", "Нет"]
 * - Легаси объект: { variants: ["Да", "Нет"] } -> ["Да", "Нет"]
 * - null/undefined -> []
 *
 * @param condition - metric_condition в любом формате
 * @returns Массив строк вариантов
 */
export function parseMetricCondition(condition: MetricConditionInput): string[] {
  if (!condition) return [];

  // Если строка - пробуем распарсить как JSON
  if (typeof condition === 'string') {
    try {
      const parsed = JSON.parse(condition);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is string => typeof item === 'string' && item.length > 0
        );
      }
      // Если распарсили объект с variants (легаси)
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.variants)) {
        return parsed.variants.filter(
          (item: unknown): item is string => typeof item === 'string' && (item as string).length > 0
        );
      }
      return [];
    } catch (e) {
      logger.warn('Ошибка парсинга metric_condition:', e, 'value:', condition);
      return [];
    }
  }

  // Если уже массив
  if (Array.isArray(condition)) {
    return condition.filter(
      (item): item is string => typeof item === 'string' && item.length > 0
    );
  }

  // Если объект с variants (легаси формат)
  if (typeof condition === 'object' && condition !== null) {
    const legacyCondition = condition as { variants?: string[] };
    if (Array.isArray(legacyCondition.variants)) {
      return legacyCondition.variants.filter(
        (item): item is string => typeof item === 'string' && item.length > 0
      );
    }
  }

  return [];
}

/**
 * Сериализация массива вариантов в metric_condition для API
 *
 * @param variants - Массив выбранных вариантов
 * @returns JSON строка или null если вариантов нет
 */
export function serializeMetricCondition(variants: string[]): string | null {
  if (!variants || variants.length === 0) {
    return null;
  }
  return JSON.stringify(variants);
}

/**
 * Проверить, нужно ли устанавливать metric_condition
 * metric_condition нужен только для multiple_choice с выбранными вариантами
 *
 * @param dataType - Тип данных метрики
 * @param variants - Массив выбранных вариантов
 * @returns true если нужен metric_condition
 */
export function needsMetricCondition(
  dataType: 'integer' | 'percent' | 'multiple_choice',
  variants: string[]
): boolean {
  return dataType === 'multiple_choice' && variants.length > 0;
}

/**
 * Получить metric_condition для API запроса
 * Учитывает тип данных и выбранные варианты
 *
 * @param dataType - Тип данных метрики
 * @param variants - Массив выбранных вариантов
 * @returns JSON строка или null
 */
export function getMetricConditionForApi(
  dataType: 'integer' | 'percent' | 'multiple_choice',
  variants: string[]
): string | null {
  if (needsMetricCondition(dataType, variants)) {
    return serializeMetricCondition(variants);
  }
  return null;
}
