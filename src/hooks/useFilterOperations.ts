/**
 * Хук для получения операций фильтров
 * Единый источник правды для всех компонентов, использующих фильтры
 */

import {
  FilterOperation,
  FilterDataType,
  DEFAULT_FILTER_OPERATIONS,
} from '../types/filters';

/**
 * Хук для получения операций фильтров
 *
 * Возвращает статические операции фильтров из константы.
 *
 * @returns Объект с операциями фильтров по типам данных
 *
 * @example
 * ```tsx
 * const { filterOperations } = useFilterOperations();
 *
 * // Получить операции для типа данных
 * const operations = filterOperations['integer'];
 * ```
 */
export function useFilterOperations() {
  return {
    /** Операции фильтров по типам данных */
    filterOperations: DEFAULT_FILTER_OPERATIONS as Record<string, FilterOperation[]>,
    /** Загружаются ли операции (всегда false - данные статические) */
    isLoading: false,
    /** Ошибка загрузки (всегда null - данные статические) */
    error: null,
  };
}

/**
 * Получить операции для конкретного типа данных
 * Использует загруженные операции или дефолтные если нет
 *
 * @param filterOperations - Объект операций фильтров
 * @param dataType - Тип данных
 * @returns Массив операций для типа данных
 */
export function getOperationsForDataType(
  filterOperations: Record<string, FilterOperation[]>,
  dataType: FilterDataType
): FilterOperation[] {
  return filterOperations[dataType] || DEFAULT_FILTER_OPERATIONS[dataType] || [];
}
