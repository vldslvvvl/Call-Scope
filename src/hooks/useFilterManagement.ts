/**
 * Hook для управления фильтрами в FilterPanel
 *
 * Управляет:
 * - Состоянием фильтров (filters, loadedBackendFilters, deletedFilters)
 * - CRUD операциями (load, save, update, delete)
 * - Персистенцией в localStorage
 * - Отправкой temp_filters при изменениях
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import type { Dispatch, SetStateAction, RefObject } from 'react';
import { logger } from '../utils/logger';
import { filtersApi } from '../services/filterPanelService';
import { getFilterDataType } from '../types/filters';
import type { ModeQuestion } from '../components/CallTable/types';
import type { TempFilter, CreateFilterResponse } from '../types/filterPanel';
import type { BaseFilter } from '../types/filters';
import type {
  FilterItem,
  LoadedFilter,
  DeletedFilter,
  FilterChange,
  FilterFromBatch,
} from '../components/FilterPanel/types';
import {
  formatFilterValueForBackend,
  transformBackendFilterToLocal,
} from '../utils/filterUtils';

// ==================== TYPES ====================

/** Параметры хука useFilterManagement */
export interface UseFilterManagementParams {
  reportId?: number;
  isOpen: boolean;
  modeQuestions?: ModeQuestion[];
  selectedViewId: number | null;
  isCurrentViewPlus: boolean;
  onFiltersUpdated?: (filters: TempFilter[]) => void;
  onFiltersChanged?: () => void;
  // Callbacks от useResizablePanels
  checkIfFiltersOverflow: (count: number) => boolean;
  increaseHeightForNewFilter: () => void;
  decreaseHeightForRemovedFilter: () => void;
}

/** Возвращаемое значение хука useFilterManagement */
export interface UseFilterManagementReturn {
  // Состояния
  filters: FilterItem[];
  setFilters: Dispatch<SetStateAction<FilterItem[]>>;
  loadedBackendFilters: LoadedFilter[];
  setLoadedBackendFilters: Dispatch<SetStateAction<LoadedFilter[]>>;
  deletedFilters: DeletedFilter[];
  setDeletedFilters: Dispatch<SetStateAction<DeletedFilter[]>>;
  isSendingFilters: boolean;
  isLoadingViewFilters: boolean;

  // Refs
  filtersRef: RefObject<FilterItem[]>;
  previousValidFiltersRef: RefObject<TempFilter[] | null>;

  // API-действия
  loadViewFilters: (tableSettingsId: number) => Promise<void>;
  applyFiltersFromBatch: (filters: FilterFromBatch[], tableSettingsId: number) => void;
  saveAllFilterChanges: (tableSettingsId: number, skipReload?: boolean) => Promise<void>;

  // UI-обработчики
  handleAddFilter: () => void;
  handleRemoveFilter: (filterId: string) => void;
  handleFilterRowUpdate: (filterId: string, field: keyof BaseFilter, value: string | number | null) => void;

  // Проверки
  hasFilterChanges: () => boolean;
  hasInvalidFilters: () => boolean;
  hasDefaultViewFilters: () => boolean;
  getFilterChanges: () => FilterChange[];

  // Утилиты
  convertFiltersToTempFilters: (filters: FilterItem[]) => TempFilter[];
  filterItemToBaseFilter: (filter: FilterItem, index: number) => BaseFilter;

  // localStorage
}

// ==================== HOOK ====================

export function useFilterManagement({
  reportId,
  isOpen,
  modeQuestions,
  selectedViewId,
  isCurrentViewPlus,
  onFiltersUpdated,
  onFiltersChanged,
  checkIfFiltersOverflow,
  increaseHeightForNewFilter,
  decreaseHeightForRemovedFilter,
}: UseFilterManagementParams): UseFilterManagementReturn {
  // ==================== STATE ====================

  const [filters, setFilters] = useState<FilterItem[]>([]);
  const [loadedBackendFilters, setLoadedBackendFilters] = useState<LoadedFilter[]>([]);
  const [deletedFilters, setDeletedFilters] = useState<DeletedFilter[]>([]);
  const [isSendingFilters, setIsSendingFilters] = useState(false);
  const [isLoadingViewFilters, setIsLoadingViewFilters] = useState(false);

  // ==================== REFS ====================

  const filtersRef = useRef<FilterItem[]>([]);
  const previousValidFiltersRef = useRef<TempFilter[] | null>(null);
  const filterInitCounterRef = useRef(0);
  const onFiltersUpdatedRef = useRef(onFiltersUpdated);

  // Обновляем ref при изменении callback
  useEffect(() => {
    onFiltersUpdatedRef.current = onFiltersUpdated;
  }, [onFiltersUpdated]);

  // Синхронизируем filtersRef с состоянием
  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  // ==================== LOCALSTORAGE ====================

  // УДАЛЕНО: localStorage-функции для фильтров
  // Сервер — единственный источник правды. Несохранённые изменения живут в React state.

  // ==================== UTILITIES ====================

  const normalizeFilters = useCallback((tempFilters: TempFilter[]): string => {
    const sorted = [...tempFilters].sort((a, b) => a.mode_question_id - b.mode_question_id);
    return JSON.stringify(sorted);
  }, []);

  // Конвертация даты из YYYY-MM-DD (DatePickerModal) в DD.MM.YYYY (бэкенд)
  const convertDateToBackendFormat = useCallback((dateStr: string): string | null => {
    const isoRegex = /^(\d{4})-(\d{2})-(\d{2})$/;
    const dotRegex = /^(\d{2})\.(\d{2})\.(\d{4})$/;

    const isoMatch = dateStr.match(isoRegex);
    if (isoMatch) {
      return `${isoMatch[3]}.${isoMatch[2]}.${isoMatch[1]}`;
    }
    if (dotRegex.test(dateStr)) {
      return dateStr;
    }
    return null;
  }, []);

  const convertFiltersToTempFilters = useCallback((localFilters: FilterItem[]): TempFilter[] => {
    const validFilters: TempFilter[] = [];

    localFilters.forEach((filter) => {
      if (!filter.questionId) return;

      const question = modeQuestions?.find(q => q.id === filter.questionId);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const dataType = question ? getFilterDataType(question as any) : 'string';

      // Для диапазона дат
      if (dataType === 'date' && filter.operator === 'range') {
        if (!filter.value || !filter.valueTo) return;
        const convertedFrom = convertDateToBackendFormat(filter.value);
        const convertedTo = convertDateToBackendFormat(filter.valueTo);
        if (convertedFrom && convertedTo) {
          validFilters.push({
            mode_question_id: filter.questionId,
            operation: filter.operator,
            value: `${convertedFrom}-${convertedTo}`,
          });
        }
        return;
      }

      // Для last_x_days
      if (dataType === 'date' && filter.operator === 'last_x_days') {
        if (!filter.value || isNaN(parseInt(filter.value))) return;
        validFilters.push({
          mode_question_id: filter.questionId,
          operation: filter.operator,
          value: filter.value,
        });
        return;
      }

      // Для exact_date
      if (dataType === 'date' && filter.operator === 'exact_date') {
        if (!filter.value) return;
        const converted = convertDateToBackendFormat(filter.value);
        if (converted) {
          validFilters.push({
            mode_question_id: filter.questionId,
            operation: filter.operator,
            value: converted,
          });
        }
        return;
      }

      // Для greater_than / less_than по дате
      if (dataType === 'date' && (filter.operator === 'greater_than' || filter.operator === 'less_than')) {
        if (!filter.value) return;
        const converted = convertDateToBackendFormat(filter.value);
        if (converted) {
          validFilters.push({
            mode_question_id: filter.questionId,
            operation: filter.operator,
            value: converted,
          });
        }
        return;
      }

      // Проверяем наличие значения
      if (!filter.value || (typeof filter.value === 'string' && filter.value.trim() === '')) {
        return;
      }

      // Проверка multiple_choice
      let isMultipleChoice = question?.answer_type === 'multiple_choice';
      if (!isMultipleChoice && filter.value) {
        try {
          const parsed = JSON.parse(filter.value);
          isMultipleChoice = Array.isArray(parsed);
        } catch {
          // Не JSON массив
        }
      }

      if (isMultipleChoice) {
        try {
          const parsed = JSON.parse(filter.value);
          if (Array.isArray(parsed) && parsed.length > 0) {
            validFilters.push({
              mode_question_id: filter.questionId,
              operation: filter.operator,
              value: filter.value,
            });
          }
        } catch {
          // Невалидный JSON
        }
        return;
      }

      // Обычные фильтры
      validFilters.push({
        mode_question_id: filter.questionId,
        operation: filter.operator,
        value: filter.value,
      });
    });

    return validFilters;
  }, [modeQuestions, convertDateToBackendFormat]);

  const filterItemToBaseFilter = useCallback((filter: FilterItem, index: number): BaseFilter => ({
    id: index,
    questionId: filter.questionId || null,
    operator: filter.operator,
    value: filter.value,
    valueTo: filter.valueTo,
  }), []);

  // ==================== CHECKS ====================

  const hasInvalidFilters = useCallback((): boolean => {
    return filters.some((filter) => {
      if (filter.filterType === 'date' && filter.operator === 'range') {
        return !filter.value || !filter.valueTo;
      }

      if (!filter.value || !filter.questionId) {
        return true;
      }

      const question = modeQuestions?.find((q) => q.id === filter.questionId);
      let isMultipleChoice = question?.answer_type === 'multiple_choice';

      if (!isMultipleChoice) {
        try {
          const parsed = JSON.parse(filter.value);
          isMultipleChoice = Array.isArray(parsed);
        } catch {
          // Не JSON массив
        }
      }

      if (isMultipleChoice) {
        try {
          const parsed = JSON.parse(filter.value);
          return !Array.isArray(parsed) || parsed.length === 0;
        } catch {
          return true;
        }
      }

      return false;
    });
  }, [filters, modeQuestions]);

  const hasDefaultViewFilters = useCallback((): boolean => {
    return filters.some((filter) => {
      return filter.questionId && filter.value && filter.value.trim() !== '';
    });
  }, [filters]);

  const getFilterChanges = useCallback((): FilterChange[] => {
    const changes: FilterChange[] = [];

    // Проверяем обновления существующих фильтров
    loadedBackendFilters.forEach((backendFilter) => {
      if (deletedFilters.some((df) => df.id === backendFilter.id)) {
        return;
      }

      const localFilter = filters.find(
        (f) => f.questionId === backendFilter.mode_question_id
      );

      if (localFilter) {
        let hasChanges = false;
        let localValue = localFilter.value;

        if (
          localFilter.filterType === 'date' &&
          localFilter.operator === 'range' &&
          localFilter.valueTo
        ) {
          localValue = `${localFilter.value}-${localFilter.valueTo}`;
        }

        // Сравнение для multiple_choice
        let valuesEqual = localValue === backendFilter.value;
        if (localFilter.questionId) {
          const question = modeQuestions?.find((q) => q.id === localFilter.questionId);
          let isMultipleChoice = question?.answer_type === 'multiple_choice';

          if (!isMultipleChoice) {
            try {
              const parsed = JSON.parse(localValue);
              isMultipleChoice = Array.isArray(parsed);
            } catch {
              // Не JSON массив
            }
          }

          if (isMultipleChoice) {
            try {
              const localArray = JSON.parse(localValue);
              const backendArray = JSON.parse(backendFilter.value);
              if (Array.isArray(localArray) && Array.isArray(backendArray)) {
                const sortedLocal = [...localArray].sort();
                const sortedBackend = [...backendArray].sort();
                valuesEqual = JSON.stringify(sortedLocal) === JSON.stringify(sortedBackend);
              }
            } catch {
              valuesEqual = localValue === backendFilter.value;
            }
          }
        }

        if (localFilter.operator !== backendFilter.operation || !valuesEqual) {
          hasChanges = true;
        }

        if (hasChanges) {
          changes.push({
            type: 'update',
            filter: localFilter,
            originalFilter: backendFilter,
            backendId: backendFilter.id,
          });
        }
      } else {
        changes.push({
          type: 'delete',
          filter: {
            id: 'deleted',
            name: 'Удаленный фильтр',
            filterType: 'text',
            operator: backendFilter.operation,
            value: backendFilter.value,
            questionId: backendFilter.mode_question_id,
          },
          originalFilter: backendFilter,
          backendId: backendFilter.id,
        });
      }
    });

    // Проверяем новые фильтры
    filters.forEach((localFilter) => {
      const existingBackendFilter = loadedBackendFilters.find(
        (bf) => bf.mode_question_id === localFilter.questionId
      );

      if (!existingBackendFilter) {
        changes.push({
          type: 'create',
          filter: localFilter,
        });
      }
    });

    return changes;
  }, [filters, loadedBackendFilters, deletedFilters, modeQuestions]);

  const hasFilterChanges = useCallback((): boolean => {
    if (isCurrentViewPlus || !selectedViewId) {
      return false;
    }

    const changes = getFilterChanges();

    const hasNewFilters = filters.some((filter) => {
      if (!filter.questionId) return false;
      const existingBackendFilter = loadedBackendFilters.find(
        (bf) => bf.mode_question_id === filter.questionId
      );
      return !existingBackendFilter;
    });

    const filtersCountChanged = filters.length > loadedBackendFilters.length;

    return changes.length > 0 || deletedFilters.length > 0 || hasNewFilters || filtersCountChanged;
  }, [filters, loadedBackendFilters, deletedFilters, isCurrentViewPlus, selectedViewId, getFilterChanges]);

  const hasValidFiltersChanged = useCallback((): boolean => {
    const currentValidFilters = convertFiltersToTempFilters(filters);
    const previousValidFilters = previousValidFiltersRef.current;

    if (currentValidFilters.length === 0) {
      const result = previousValidFilters !== null && previousValidFilters.length > 0;
      return result;
    }

    if (previousValidFilters === null || previousValidFilters.length === 0) {
      return true;
    }

    const currentNormalized = normalizeFilters(currentValidFilters);
    const previousNormalized = normalizeFilters(previousValidFilters);

    const result = currentNormalized !== previousNormalized;
    return result;
  }, [filters, convertFiltersToTempFilters, normalizeFilters]);

  // ==================== API ACTIONS ====================

  const sendFiltersToBackend = useCallback(async (
    tableSettingsId: number
  ): Promise<CreateFilterResponse[]> => {
    try {
      setIsSendingFilters(true);

      const validFilters = filters.filter((filter) => {
        if (filter.filterType === 'date' && filter.operator === 'range') {
          return filter.value && filter.valueTo;
        }
        return filter.value && filter.questionId;
      });

      if (validFilters.length === 0) {
        return [];
      }

      const changes = getFilterChanges();
      const newFilters = changes
        .filter((change) => change.type === 'create')
        .map((change) => change.filter);

      if (newFilters.length === 0) {
        return [];
      }

      const filterPayloads = newFilters.map((filter) => {
        const filterValue = formatFilterValueForBackend(filter, modeQuestions);
        return {
          mode_question_id: filter.questionId!,
          operation: filter.operator,
          value: filterValue,
        };
      });

      const createdFilters = await filtersApi.createBatchFilters(tableSettingsId, filterPayloads);
      return createdFilters;
    } finally {
      setIsSendingFilters(false);
    }
  }, [filters, modeQuestions, getFilterChanges]);

  const updateExistingFilters = useCallback(async (
    _tableSettingsId: number,
    changes: FilterChange[]
  ): Promise<void> => {
    const updateChanges = changes.filter((change) => change.type === 'update');

    if (updateChanges.length === 0) {
      return;
    }

    for (const change of updateChanges) {
      const filterValue = formatFilterValueForBackend(change.filter, modeQuestions);
      await filtersApi.updateFilter(change.backendId!, {
        mode_question_id: change.filter.questionId!,
        operation: change.filter.operator,
        value: filterValue,
      });
    }
  }, [modeQuestions]);

  const deleteFiltersOnBackend = useCallback(async (): Promise<void> => {
    if (deletedFilters.length === 0) {
      return;
    }

    const filterIds = deletedFilters.map((f) => f.id);
    await filtersApi.deleteBatchFilters(filterIds);
    setDeletedFilters([]);
  }, [deletedFilters]);

  const loadViewFilters = useCallback(async (
    tableSettingsId: number,
  ): Promise<void> => {
    try {
      filterInitCounterRef.current += 1;
      setIsLoadingViewFilters(true);

      let loadedFiltersData: LoadedFilter[];
      try {
        loadedFiltersData = await filtersApi.fetchViewFilters(tableSettingsId) as LoadedFilter[];
      } catch (error: unknown) {
        if (error instanceof Error && (error as { status?: number }).status === 404) {
          setFilters([]);
          return;
        }
        throw error;
      }

      setLoadedBackendFilters(loadedFiltersData);
      setDeletedFilters([]);

      const transformedFilters: FilterItem[] = loadedFiltersData.map(
        (loadedFilter, index) => transformBackendFilterToLocal(loadedFilter, index, modeQuestions)
      );

      setFilters(transformedFilters);

      const loadedValidFilters = convertFiltersToTempFilters(transformedFilters);
      previousValidFiltersRef.current = loadedValidFilters.length > 0 ? [...loadedValidFilters] : null;

    } catch (error) {
      logger.error('[useFilterManagement] loadViewFilters: ошибка', error);
      setFilters([]);
      previousValidFiltersRef.current = null;
    } finally {
      setIsLoadingViewFilters(false);
    }
  }, [modeQuestions, reportId, convertFiltersToTempFilters]);

  const applyFiltersFromBatch = useCallback((
    batchFilters: FilterFromBatch[],
    tableSettingsId: number
  ): void => {
    filterInitCounterRef.current += 1;
    const loadedFiltersData: LoadedFilter[] = batchFilters.map((f) => ({
      id: f.id,
      table_settings_id: tableSettingsId,
      mode_question_id: f.mode_question_id,
      operation: f.operation,
      value: f.value,
    }));

    setLoadedBackendFilters(loadedFiltersData);
    setDeletedFilters([]);

    const transformedFilters: FilterItem[] = loadedFiltersData.map(
      (loadedFilter, index) => transformBackendFilterToLocal(loadedFilter, index, modeQuestions)
    );

    setFilters(transformedFilters);

    const loadedValidFilters = convertFiltersToTempFilters(transformedFilters);
    previousValidFiltersRef.current = loadedValidFilters.length > 0 ? [...loadedValidFilters] : null;

  }, [modeQuestions, convertFiltersToTempFilters]);

  const saveAllFilterChanges = useCallback(async (
    tableSettingsId: number,
    skipReload: boolean = false
  ): Promise<void> => {
    try {
      setIsSendingFilters(true);

      const changes = getFilterChanges();

      if (changes.length === 0 && deletedFilters.length === 0) {
        return;
      }

      // 1. Обновляем существующие
      const updateChanges = changes.filter((c) => c.type === 'update');
      if (updateChanges.length > 0) {
        await updateExistingFilters(tableSettingsId, changes);
      }

      // 2. Создаем новые
      const createChanges = changes.filter((c) => c.type === 'create');
      if (createChanges.length > 0) {
        await sendFiltersToBackend(tableSettingsId);
      }

      // 3. Удаляем
      if (deletedFilters.length > 0) {
        await deleteFiltersOnBackend();
      }

      // 4. Перезагружаем
      if (!skipReload) {
        await loadViewFilters(tableSettingsId);
        onFiltersChanged?.();
      } else {
        // При skipReload просто обновляем локальное состояние loadedBackendFilters
        // НЕ вызываем onFiltersChanged — данные уже актуальны
        const newLoadedFilters: LoadedFilter[] = filters
          .filter(f => f.questionId)
          .map(f => ({
            id: 0,
            table_settings_id: tableSettingsId,
            mode_question_id: f.questionId!,
            operation: f.operator,
            value: f.value,
          }));
        setLoadedBackendFilters(newLoadedFilters);
      }

    } catch (error) {
      logger.error('[useFilterManagement] saveAllFilterChanges: ошибка', error);
      throw error;
    } finally {
      setIsSendingFilters(false);
    }
  }, [filters, deletedFilters, getFilterChanges, updateExistingFilters, sendFiltersToBackend, deleteFiltersOnBackend, loadViewFilters, onFiltersChanged]);

  // ==================== UI HANDLERS ====================

  const handleAddFilter = useCallback(() => {
    const newFilter: FilterItem = {
      id: `filter${Date.now()}`,
      name: '',
      filterType: 'question',
      operator: 'contains',
      value: '',
      valueTo: '',
      questionId: undefined,
    };

    const updatedFilters = [...filters, newFilter];
    setFilters(updatedFilters);

    if (checkIfFiltersOverflow(updatedFilters.length)) {
      increaseHeightForNewFilter();
    }
  }, [filters, checkIfFiltersOverflow, increaseHeightForNewFilter]);

  const handleRemoveFilter = useCallback((filterId: string) => {
    const filterToRemove = filters.find((filter) => filter.id === filterId);

    if (filterToRemove && filterToRemove.questionId) {
      const backendFilter = loadedBackendFilters.find(
        (bf) => bf.mode_question_id === filterToRemove.questionId
      );

      if (backendFilter) {
        setDeletedFilters((prev) => [
          ...prev,
          {
            id: backendFilter.id,
            mode_question_id: backendFilter.mode_question_id,
            operation: backendFilter.operation,
            value: backendFilter.value,
          },
        ]);
      }
    }

    const updatedFilters = filters.filter((filter) => filter.id !== filterId);
    setFilters(updatedFilters);
    decreaseHeightForRemovedFilter();
  }, [filters, loadedBackendFilters, decreaseHeightForRemovedFilter]);

  const handleFilterRowUpdate = useCallback(
    (filterStringId: string, field: keyof BaseFilter, value: string | number | null) => {
      setFilters(prev => prev.map(f => {
        if (f.id !== filterStringId) return f;
        switch (field) {
          case 'questionId': {
            const qId = typeof value === 'number' ? value : undefined;
            const question = modeQuestions?.find(q => q.id === qId);
            return {
              ...f,
              questionId: qId,
              name: question?.short_name || '',
              filterType: 'question' as const,
            };
          }
          case 'operator':
            return { ...f, operator: String(value ?? '') };
          case 'value':
            return { ...f, value: String(value ?? '') };
          case 'valueTo':
            return { ...f, valueTo: String(value ?? '') };
          default:
            return f;
        }
      }));
    },
    [modeQuestions]
  );

  // ==================== EFFECTS ====================

  // Сбрасываем previousValidFiltersRef при закрытии панели
  useEffect(() => {
    if (!isOpen) {
      previousValidFiltersRef.current = null;
    }
  }, [isOpen]);

  // УДАЛЕНО: автосохранение фильтров в localStorage
  // Сервер — единственный источник правды. Несохранённые изменения живут в React state.

  // Отправка temp_filters при изменении фильтров
  useEffect(() => {
    const currentOnFiltersUpdated = onFiltersUpdatedRef.current;

    if (
      !currentOnFiltersUpdated ||
      !isOpen ||
      isLoadingViewFilters
    ) {
      return;
    }

    if (!hasValidFiltersChanged()) {
      return;
    }

    const initCounterAtStart = filterInitCounterRef.current;

    const timer = setTimeout(() => {
      // Если фильтры были переинициализированы (смена вида, загрузка) — пропускаем эмиссию
      if (filterInitCounterRef.current !== initCounterAtStart) {
        return;
      }

      const currentValidFilters = convertFiltersToTempFilters(filters);

      // Оба пустых ([] и null) считаем одинаковыми — нет фильтров
      const currentIsEmpty = currentValidFilters.length === 0;
      const previousIsEmpty = !previousValidFiltersRef.current || previousValidFiltersRef.current.length === 0;

      // Если оба пустые — не нужно обновлять
      if (currentIsEmpty && previousIsEmpty) {
        return;
      }

      const currentNormalized = normalizeFilters(currentValidFilters);
      const previousNormalized = previousValidFiltersRef.current
        ? normalizeFilters(previousValidFiltersRef.current)
        : null;

      if (currentNormalized !== previousNormalized) {
        const callback = onFiltersUpdatedRef.current;
        if (callback) {
          callback(currentValidFilters);
          previousValidFiltersRef.current = currentValidFilters.length > 0 ? [...currentValidFilters] : null;
        }
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [
    filters,
    // isOpen убран: эффект реагирует только на изменение filters, не на открытие/закрытие панели
    isLoadingViewFilters,
    hasValidFiltersChanged,
    normalizeFilters,
    convertFiltersToTempFilters,
  ]);

  // ==================== RETURN ====================

  return {
    // Состояния
    filters,
    setFilters,
    loadedBackendFilters,
    setLoadedBackendFilters,
    deletedFilters,
    setDeletedFilters,
    isSendingFilters,
    isLoadingViewFilters,

    // Refs
    filtersRef,
    previousValidFiltersRef,

    // API-действия
    loadViewFilters,
    applyFiltersFromBatch,
    saveAllFilterChanges,

    // UI-обработчики
    handleAddFilter,
    handleRemoveFilter,
    handleFilterRowUpdate,

    // Проверки
    hasFilterChanges,
    hasInvalidFilters,
    hasDefaultViewFilters,
    getFilterChanges,

    // Утилиты
    convertFiltersToTempFilters,
    filterItemToBaseFilter,
  };
}
