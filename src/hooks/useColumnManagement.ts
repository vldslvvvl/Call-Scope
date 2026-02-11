/**
 * Hook для управления колонками в FilterPanel
 *
 * Управляет:
 * - Состоянием колонок (columns, columnDisplays, originalColumnDisplays)
 * - CRUD операциями (load, save, update)
 * - Drag & drop перестановкой
 * - Кэшированием настроек
 * - Переключением видимости
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import type { Dispatch, SetStateAction, RefObject } from 'react';
import type { DragEndEvent } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { logger } from '../utils/logger';
import { columnDisplaysApi, modeQuestionsApi } from '../services/filterPanelService';
import type { ModeQuestion } from '../components/CallTable/types';
import type {
  ColumnItem,
  ColumnDisplay,
  ColumnDisplayFromBatch,
  FilterItem,
  LoadedFilter,
  FilterFromBatch,
} from '../components/FilterPanel/types';
import {
  createDefaultColumns,
  createColumnsPreservingVisibility,
  buildVisibilitySettings,
  reorderColumnsFromQuestions,
  detectColumnStructureChanges,
} from '../utils/columnUtils';

// ==================== TYPES ====================

/** Параметры хука useColumnManagement */
export interface UseColumnManagementParams {
  modeQuestions?: ModeQuestion[];
  selectedViewId: number | null;
  isCurrentViewPlus: boolean;
  initialColumnDisplays?: ColumnDisplayFromBatch[];
  initialFilters?: FilterFromBatch[];
  // Callbacks
  onColumnVisibilityChange?: (columnId: string, isVisible: boolean) => void;
  onColumnVisibilitySettingsChange?: (settings: Record<string, boolean>) => void;
  onColumnOrderChanged?: (questionIds: number[]) => void;
  onFiltersChanged?: () => void;
  onViewSettingsLoaded?: () => void;
  // Cross-hook (из useFilterManagement)
  loadViewFilters: (tableSettingsId: number, skipLocalRestore?: boolean) => Promise<void>;
  applyFiltersFromBatch: (filters: FilterFromBatch[], tableSettingsId: number) => void;
  saveAllFilterChanges: (tableSettingsId: number, skipReload?: boolean) => Promise<void>;
  // Состояния фильтров для очистки при загрузке (передаём setters)
  setFilters: Dispatch<SetStateAction<FilterItem[]>>;
  setLoadedBackendFilters: Dispatch<SetStateAction<LoadedFilter[]>>;
  reportId?: number;
}

/** Возвращаемое значение хука useColumnManagement */
export interface UseColumnManagementReturn {
  // Состояния
  columns: ColumnItem[];
  setColumns: Dispatch<SetStateAction<ColumnItem[]>>;
  columnDisplays: ColumnDisplay[];
  setColumnDisplays: Dispatch<SetStateAction<ColumnDisplay[]>>;
  originalColumnDisplays: ColumnDisplay[];
  setOriginalColumnDisplays: Dispatch<SetStateAction<ColumnDisplay[]>>;
  columnSearchQuery: string;
  setColumnSearchQuery: Dispatch<SetStateAction<string>>;
  isLoadingColumns: boolean;
  isSavingColumnDisplays: boolean;
  isColumnDisplaysLoaded: boolean;
  setIsColumnDisplaysLoaded: Dispatch<SetStateAction<boolean>>;

  // Refs
  columnsRef: RefObject<ColumnItem[]>;
  columnDisplaysCacheRef: RefObject<Map<number, ColumnDisplay[]>>;

  // API-действия
  fetchColumnDisplays: (tableSettingsId: number, skipLoadFilters?: boolean, useCache?: boolean) => Promise<void>;
  applyColumnDisplays: (columnDisplaysData: ColumnDisplay[], tableSettingsId: number, forceOverwrite?: boolean) => Record<string, boolean>;
  saveColumnDisplaysChanges: () => Promise<void>;
  updateColumnDisplaysForNewView: (tableSettingsId: number) => Promise<void>;

  // UI-обработчики
  handleColumnToggle: (columnId: string) => void;
  handleDragEnd: (event: DragEndEvent) => Promise<void>;

  // Проверки
  hasColumnChanges: () => boolean;
  hasDefaultViewColumnChanges: () => boolean;

  // Computed
  filteredColumns: ColumnItem[];
}

// ==================== HOOK ====================

export function useColumnManagement({
  modeQuestions,
  selectedViewId,
  isCurrentViewPlus,
  initialColumnDisplays,
  initialFilters,
  onColumnVisibilityChange,
  onColumnVisibilitySettingsChange,
  onColumnOrderChanged,
  onFiltersChanged,
  onViewSettingsLoaded,
  loadViewFilters,
  applyFiltersFromBatch,
  saveAllFilterChanges,
  setFilters,
  setLoadedBackendFilters,
  reportId,
}: UseColumnManagementParams): UseColumnManagementReturn {

  // ==================== STATE ====================

  const [columns, setColumns] = useState<ColumnItem[]>([]);
  const [columnDisplays, setColumnDisplays] = useState<ColumnDisplay[]>([]);
  const [originalColumnDisplays, setOriginalColumnDisplays] = useState<ColumnDisplay[]>([]);
  const [columnSearchQuery, setColumnSearchQuery] = useState<string>('');
  const [isLoadingColumns, setIsLoadingColumns] = useState(false);
  const [isSavingColumnDisplays, setIsSavingColumnDisplays] = useState(false);
  const [isColumnDisplaysLoaded, setIsColumnDisplaysLoaded] = useState(false);

  // ==================== REFS ====================

  const columnsRef = useRef<ColumnItem[]>([]);
  const columnDisplaysCacheRef = useRef<Map<number, ColumnDisplay[]>>(new Map());

  // Sync columnsRef
  useEffect(() => {
    columnsRef.current = columns;
  }, [columns]);

  // ==================== CHECKS ====================

  const hasColumnChanges = useCallback((): boolean => {
    if (isCurrentViewPlus || !selectedViewId) {
      return false;
    }

    // Проверяем изменения в существующих columnDisplays
    const hasExistingChanges = columnDisplays.some((display) => {
      if (display.id < 0) {
        return !display.is_on;
      }
      const originalDisplay = originalColumnDisplays.find(
        (original) => original.id === display.id
      );
      return originalDisplay && originalDisplay.is_on !== display.is_on;
    });

    if (hasExistingChanges) {
      return true;
    }

    // Проверяем колонки без записей в columnDisplays
    const hasNewChanges = columns.some((column) => {
      if (!column.questionId) return false;

      const existingDisplay = columnDisplays.find(
        (display) => display.mode_question_id === column.questionId
      );

      if (!existingDisplay) {
        if (!column.isVisible) {
          return true;
        }
        return false;
      }

      if (existingDisplay.id < 0) {
        if (existingDisplay.is_on !== column.isVisible) {
          return true;
        }
        return false;
      }

      const originalDisplay = originalColumnDisplays.find(
        (original) => original.id === existingDisplay.id
      );

      if (originalDisplay) {
        if (originalDisplay.is_on !== column.isVisible) {
          return true;
        }
      } else {
        if (existingDisplay.is_on !== column.isVisible) {
          return true;
        }
      }

      return false;
    });

    return hasExistingChanges || hasNewChanges;
  }, [isCurrentViewPlus, selectedViewId, columnDisplays, originalColumnDisplays, columns]);

  const hasDefaultViewColumnChanges = useCallback((): boolean => {
    return columns.some((column) => !column.isVisible);
  }, [columns]);

  // ==================== API ACTIONS ====================

  /**
   * Применяет настройки columnDisplays к колонкам
   */
  const applyColumnDisplays = useCallback((
    columnDisplaysData: ColumnDisplay[],
    _tableSettingsId: number,
    forceOverwrite: boolean = false
  ): Record<string, boolean> => {
    let finalVisibilitySettings: Record<string, boolean> = {};

    setOriginalColumnDisplays((prevOriginal) => {
      const newOriginal = columnDisplaysData || [];
      setColumnDisplays(newOriginal);

      if (forceOverwrite) {

        setColumns((prevColumns) => {
          const updatedColumns = prevColumns.map((column) => {
            if (column.questionId) {
              const displaySetting = newOriginal.find(
                (display) => display.mode_question_id === column.questionId
              );
              if (displaySetting) {
                return { ...column, isVisible: displaySetting.is_on };
              } else {
                return { ...column, isVisible: true };
              }
            }
            return column;
          });

          const visibilitySettings: Record<string, boolean> = {};
          modeQuestions?.forEach((question) => {
            const columnId = `col-question-${question.id}`;
            const updatedColumn = updatedColumns.find((col) => col.id === columnId);
            if (updatedColumn) {
              visibilitySettings[columnId] = updatedColumn.isVisible;
            } else {
              const displaySetting = newOriginal.find(
                (display) => display.mode_question_id === question.id
              );
              visibilitySettings[columnId] = displaySetting
                ? displaySetting.is_on
                : true;
            }
          });

          finalVisibilitySettings = visibilitySettings;
          return updatedColumns;
        });

        return newOriginal;
      }

      // Non-force: сохраняем локальные изменения
      setColumns((prevColumns) => {
        const updatedColumns = prevColumns.map((column) => {
          if (column.questionId) {
            const displaySetting = newOriginal.find(
              (display) => display.mode_question_id === column.questionId
            );

            const prevOriginalSetting = prevOriginal.find(
              (display) => display.mode_question_id === column.questionId
            );

            const wasHiddenLocally = column.isVisible === false;
            const shouldBeVisible = !displaySetting || displaySetting.is_on;
            const wasVisibleBefore = !prevOriginalSetting || prevOriginalSetting.is_on;

            if (wasHiddenLocally && wasVisibleBefore && shouldBeVisible) {
              return column;
            }

            if (!wasHiddenLocally && displaySetting && !displaySetting.is_on && wasVisibleBefore) {
              return column;
            }

            if (displaySetting) {
              return { ...column, isVisible: displaySetting.is_on };
            } else {
              return wasHiddenLocally && wasVisibleBefore ? column : { ...column, isVisible: true };
            }
          }
          return column;
        });

        const visibilitySettings: Record<string, boolean> = {};
        modeQuestions?.forEach((question) => {
          const columnId = `col-question-${question.id}`;
          const updatedColumn = updatedColumns.find((col) => col.id === columnId);
          if (updatedColumn) {
            visibilitySettings[columnId] = updatedColumn.isVisible;
          } else {
            const displaySetting = newOriginal.find(
              (display) => display.mode_question_id === question.id
            );
            visibilitySettings[columnId] = displaySetting
              ? displaySetting.is_on
              : true;
          }
        });

        finalVisibilitySettings = visibilitySettings;
        return updatedColumns;
      });

      return newOriginal;
    });

    if (onColumnVisibilitySettingsChange && Object.keys(finalVisibilitySettings).length > 0) {
      onColumnVisibilitySettingsChange(finalVisibilitySettings);
    }

    return finalVisibilitySettings;
  }, [modeQuestions, onColumnVisibilitySettingsChange]);

  /**
   * Загружает настройки отображения колонок (с кэшированием и batch данными)
   */
  const fetchColumnDisplays = useCallback(async (
    tableSettingsId: number,
    skipLoadFilters: boolean = false,
    useCache: boolean = true
  ) => {
    try {
      // 1. Кэш
      if (useCache && columnDisplaysCacheRef.current.has(tableSettingsId)) {
        const cachedData = columnDisplaysCacheRef.current.get(tableSettingsId)!;

        applyColumnDisplays(cachedData, tableSettingsId, false);

        if (!skipLoadFilters) {
          if (initialFilters !== undefined) {
            if (initialFilters.length > 0) {
              applyFiltersFromBatch(initialFilters, tableSettingsId);
            } else {
              setFilters([]);
              setLoadedBackendFilters([]);
            }
          } else {
            await loadViewFilters(tableSettingsId);
          }
        }

        setIsColumnDisplaysLoaded(true);

        if (onViewSettingsLoaded) {
          setTimeout(() => {
            onViewSettingsLoaded();
          }, 100);
        }

        return;
      }

      // 2. Batch данные (initialColumnDisplays из ReportPage)
      if (initialColumnDisplays !== undefined) {

        const columnDisplaysData: ColumnDisplay[] = initialColumnDisplays.map((cd) => ({
          id: cd.id,
          table_settings_id: tableSettingsId,
          mode_question_id: cd.mode_question_id,
          is_on: cd.is_on,
        }));

        columnDisplaysCacheRef.current.set(tableSettingsId, columnDisplaysData);
        applyColumnDisplays(columnDisplaysData, tableSettingsId, !useCache);

        if (!skipLoadFilters) {
          if (initialFilters !== undefined) {
            if (initialFilters.length > 0) {
              applyFiltersFromBatch(initialFilters, tableSettingsId);
            } else {
              setFilters([]);
              setLoadedBackendFilters([]);
            }
          } else {
            await loadViewFilters(tableSettingsId);
          }
        }

        setIsColumnDisplaysLoaded(true);

        if (onViewSettingsLoaded) {
          setTimeout(() => {
            onViewSettingsLoaded();
          }, 100);
        }

        return;
      }

      // 3. Сервер
      setIsLoadingColumns(true);

      const columnDisplaysData: ColumnDisplay[] = await columnDisplaysApi.fetchColumnDisplays({
        tableSettingsId,
      });
      if (!Array.isArray(columnDisplaysData)) {
        if (onViewSettingsLoaded) {
          onViewSettingsLoaded();
        }
        return;
      }

      columnDisplaysCacheRef.current.set(tableSettingsId, columnDisplaysData);

      applyColumnDisplays(columnDisplaysData, tableSettingsId, !useCache);

      if (!skipLoadFilters) {
        if (initialFilters !== undefined) {
          if (initialFilters.length > 0) {
            applyFiltersFromBatch(initialFilters, tableSettingsId);
          } else {
            setFilters([]);
            setLoadedBackendFilters([]);
          }
        } else {
          await loadViewFilters(tableSettingsId);
        }
      }

      setIsColumnDisplaysLoaded(true);

      if (onViewSettingsLoaded) {
        setTimeout(() => {
          onViewSettingsLoaded();
        }, 100);
      }

    } catch (error) {
      logger.error("[FilterPanel] ❌ fetchColumnDisplays: ошибка", error);
      setColumns((prev) => prev.map((col) => ({ ...col, isVisible: true })));

      if (onViewSettingsLoaded) {
        onViewSettingsLoaded();
      }
    } finally {
      setIsLoadingColumns(false);
    }
  }, [
    selectedViewId, isCurrentViewPlus,
    initialColumnDisplays, initialFilters,
    applyColumnDisplays, applyFiltersFromBatch, loadViewFilters,
    setFilters, setLoadedBackendFilters, onViewSettingsLoaded,
  ]);

  /**
   * Сохраняет изменения в column_displays на бэкенд
   */
  const saveColumnDisplaysChanges = useCallback(async () => {
    if (!selectedViewId || isCurrentViewPlus) {
      return;
    }

    setIsSavingColumnDisplays(true);
    try {
      const backendDisplays: ColumnDisplay[] = await columnDisplaysApi.fetchColumnDisplays({
        tableSettingsId: selectedViewId,
      });

      // Колонки для создания (скрыты и нет записи на бэке)
      const columnsToCreate = columns.filter((column) => {
        if (!column.questionId || column.isVisible) return false;
        const existingOnBackend = backendDisplays.find(
          (display) => display.mode_question_id === column.questionId
        );
        return !existingOnBackend;
      });

      // Колонки для обновления (есть на бэке, значение изменилось)
      const columnsToUpdate = backendDisplays.filter((display) => {
        const column = columns.find((col) => col.questionId === display.mode_question_id);
        if (!column) return false;

        const shouldUpdate = column.isVisible !== display.is_on;
        return shouldUpdate;
      });

      // Создаём
      const createPayloads = columnsToCreate.map((column) => ({
        table_settings_id: selectedViewId,
        mode_question_id: column.questionId!,
        is_on: column.isVisible,
      }));
      const createdDisplays = await columnDisplaysApi.createBatchColumnDisplays(createPayloads);

      // Обновляем
      const updatePayloads = columnsToUpdate.map((display) => {
        const column = columns.find((col) => col.questionId === display.mode_question_id);
        const isOn = column ? column.isVisible : display.is_on;
        return { id: display.id, payload: { is_on: isOn } };
      });
      await columnDisplaysApi.updateBatchColumnDisplays(updatePayloads);

      // Обновляем состояние
      if (columnsToCreate.length > 0 || columnsToUpdate.length > 0) {
        if (columnDisplaysCacheRef.current.has(selectedViewId)) {
          columnDisplaysCacheRef.current.delete(selectedViewId);
        }

        const updatedDisplays: ColumnDisplay[] = backendDisplays.map((display) => {
          const column = columns.find((col) => col.questionId === display.mode_question_id);
          if (column) {
            return { ...display, is_on: column.isVisible };
          }
          return display;
        });

        updatedDisplays.push(...createdDisplays);

        setOriginalColumnDisplays(updatedDisplays);
        setColumnDisplays(updatedDisplays);

        columnDisplaysCacheRef.current.set(selectedViewId, updatedDisplays);
      }

      // Сохраняем фильтры
      try {
        await saveAllFilterChanges(selectedViewId || 0, true);
        await loadViewFilters(selectedViewId);
      } catch (_filterError) {
        // Не прерываем сохранение колонок
      }
    } catch (error) {
      logger.error("[FilterPanel] ❌ saveColumnDisplaysChanges: ошибка", error);
    } finally {
      setIsSavingColumnDisplays(false);
    }
  }, [
    selectedViewId, isCurrentViewPlus, columnDisplays, columns,
    saveAllFilterChanges, loadViewFilters, reportId,
  ]);

  /**
   * Создаёт column_displays для скрытых колонок при создании нового вида
   */
  const updateColumnDisplaysForNewView = useCallback(async (
    tableSettingsId: number
  ): Promise<void> => {
    const currentColumns = columnsRef.current;

    const inactiveColumns = currentColumns.filter((column) => !column.isVisible && column.questionId);

    if (inactiveColumns.length === 0) {
      return;
    }

    const createPayloads = inactiveColumns.map((column) => ({
      table_settings_id: tableSettingsId,
      mode_question_id: column.questionId!,
      is_on: false,
    }));

    await columnDisplaysApi.createBatchColumnDisplays(createPayloads);
  }, []);

  // ==================== UI HANDLERS ====================

  /**
   * Переключает видимость колонки
   */
  const handleColumnToggle = useCallback((columnId: string) => {
    const updatedColumns = columns.map((col) =>
      col.id === columnId ? { ...col, isVisible: !col.isVisible } : col
    );

    setColumns(updatedColumns);

    const column = updatedColumns.find((col) => col.id === columnId);
    if (column && onColumnVisibilityChange) {
      onColumnVisibilityChange(columnId, column.isVisible);
    }

    if (onColumnVisibilitySettingsChange && modeQuestions) {
      const visibilitySettings: Record<string, boolean> = {};
      modeQuestions.forEach((question) => {
        const questionColumnId = `col-question-${question.id}`;
        const columnData = updatedColumns.find(
          (col) => col.id === questionColumnId
        );
        visibilitySettings[questionColumnId] = columnData
          ? columnData.isVisible
          : true;
      });
      onColumnVisibilitySettingsChange(visibilitySettings);
    }

    if (column && column.questionId) {
      setColumnDisplays((prevDisplays) => {
        const existingDisplay = prevDisplays.find(
          (display) => display.mode_question_id === column.questionId
        );

        if (existingDisplay) {
          return prevDisplays.map((display) => {
            if (display.mode_question_id === column.questionId) {
              return { ...display, is_on: column.isVisible };
            }
            return display;
          });
        } else {
          if (selectedViewId && column.questionId) {
            const tempId = -(prevDisplays.length + 1);
            return [
              ...prevDisplays,
              {
                id: tempId,
                table_settings_id: selectedViewId,
                mode_question_id: column.questionId,
                is_on: column.isVisible,
              },
            ];
          }
          return prevDisplays;
        }
      });
    }

  }, [columns, modeQuestions, selectedViewId, isCurrentViewPlus,
      onColumnVisibilityChange, onColumnVisibilitySettingsChange]);

  /**
   * Обработчик drag & drop колонок
   */
  const handleDragEnd = useCallback(async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const oldIndex = columns.findIndex((col) => col.id === active.id);
    const newIndex = columns.findIndex((col) => col.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const newColumns = arrayMove(columns, oldIndex, newIndex);
    setColumns(newColumns);

    // Синхронизируем columnDisplays с текущей видимостью колонок после DnD
    // (аналогично handleColumnToggle, который тоже обновляет columnDisplays)
    setColumnDisplays((prevDisplays) => {
      return prevDisplays.map((display) => {
        const column = newColumns.find(col => col.questionId === display.mode_question_id);
        if (column) {
          return { ...display, is_on: column.isVisible };
        }
        return display;
      });
    });

    try {
      const newQuestionIds = newColumns
        .map((col) => col.questionId || parseInt(col.id.replace('col-question-', '')))
        .filter((id) => !isNaN(id)) as number[];

      if (onColumnVisibilitySettingsChange && modeQuestions) {
        const visibilitySettings = buildVisibilitySettings(newColumns);
        onColumnVisibilitySettingsChange(visibilitySettings);
      }

      if (onColumnOrderChanged && newQuestionIds.length > 0) {
        onColumnOrderChanged(newQuestionIds);
      } else if (onFiltersChanged) {
        onFiltersChanged();
      }

      // Сохраняем индексы на бэке в фоне
      const saveIndexesToBackend = async () => {
        try {
          const columnsToUpdate = newColumns
            .map((col, index) => {
              const colQuestionId = col.questionId || parseInt(col.id.replace('col-question-', ''));
              if (!colQuestionId || isNaN(colQuestionId)) return null;

              const expectedIndex = index + 1;
              const question = modeQuestions?.find((q) => q.id === colQuestionId);
              if (question && question.column_index !== expectedIndex) {
                return { questionId: colQuestionId, columnIndex: expectedIndex };
              }
              return null;
            })
            .filter((item): item is { questionId: number; columnIndex: number } => item !== null);

          await modeQuestionsApi.updateBatchColumnIndexes(columnsToUpdate);
        } catch (error) {
          logger.error("[FilterPanel] ❌ Ошибка сохранения индексов на бэке:", error);
        }
      };

      saveIndexesToBackend();

    } catch (error) {
      setColumns(columns);
      logger.error("[FilterPanel] ❌ Ошибка при перетаскивании колонки:", error);
    }
  }, [columns, modeQuestions, isCurrentViewPlus,
      onColumnVisibilitySettingsChange, onColumnOrderChanged, onFiltersChanged]);

  // ==================== EFFECTS ====================

  // Обновляем колонки при изменении modeQuestions
  useEffect(() => {
    if (modeQuestions && modeQuestions.length > 0) {
      if (columns.length === 0) {
        const dynamicColumns = createDefaultColumns(modeQuestions);
        setColumns(dynamicColumns);
        return;
      }

      const { hasNewColumns, hasRemovedColumns } = detectColumnStructureChanges(modeQuestions, columns);

      if (hasNewColumns || hasRemovedColumns) {
        const dynamicColumns = createColumnsPreservingVisibility(modeQuestions, columns);
        setColumns(dynamicColumns);

        if (onColumnVisibilitySettingsChange && modeQuestions) {
          const visibilitySettings = buildVisibilitySettings(dynamicColumns);
          setTimeout(() => {
            onColumnVisibilitySettingsChange(visibilitySettings);
          }, 50);
        }
      } else {
        const reorderedColumns = reorderColumnsFromQuestions(modeQuestions, columns);

        const currentOrder = columns.map(c => c.id).join(',');
        const newOrder = reorderedColumns.map(c => c.id).join(',');
        if (currentOrder !== newOrder) {
          // Сохраняем visibility при переупорядочивании для ВСЕХ типов видов
          const currentVisibilityMap = new Map(columns.map(col => [col.id, col.isVisible]));
          const finalColumns = reorderedColumns.map((col) => {
            const savedVisibility = currentVisibilityMap.get(col.id);
            if (savedVisibility !== undefined) {
              return { ...col, isVisible: savedVisibility };
            }
            return col;
          });

          setColumns(finalColumns);

          if (onColumnVisibilitySettingsChange && modeQuestions) {
            const visibilitySettings = buildVisibilitySettings(finalColumns);
            onColumnVisibilitySettingsChange(visibilitySettings);
          }
        }
      }
    } else {
      if (columns.length > 0) {
        setColumns([]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modeQuestions]);

  // Применяем загруженные настройки columnDisplays
  useEffect(() => {
    if (selectedViewId && !isCurrentViewPlus && columnDisplays.length > 0 && columns.length > 0) {
      const hasLocalChanges = columns.some((column) => {
        if (!column.questionId) return false;
        const displaySetting = columnDisplays.find(
          (display) => display.mode_question_id === column.questionId
        );
        const originalSetting = originalColumnDisplays.find(
          (display) => display.mode_question_id === column.questionId
        );

        if (displaySetting && originalSetting) {
          return column.isVisible !== displaySetting.is_on;
        }
        if (!displaySetting && column.isVisible === false) {
          return true;
        }
        return false;
      });

      if (hasLocalChanges) {
        return;
      }

      const updatedColumns = columns.map((column) => {
        if (column.questionId) {
          const displaySetting = columnDisplays.find(
            (display) => display.mode_question_id === column.questionId
          );
          if (displaySetting) {
            return { ...column, isVisible: displaySetting.is_on };
          }
        }
        return column;
      });

      setColumns(updatedColumns);

      if (onColumnVisibilitySettingsChange) {
        const visibilitySettings = buildVisibilitySettings(updatedColumns);
        onColumnVisibilitySettingsChange(visibilitySettings);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columnDisplays, selectedViewId, isCurrentViewPlus]);

  // Загрузка columnDisplays оркестрируется из FilterPanel через fetchColumnDisplays.
  // Init useEffect удалён — FilterPanel реагирует на initialColumnDisplays props.

  // ==================== COMPUTED ====================

  const filteredColumns = columnSearchQuery.trim()
    ? columns.filter((column) =>
        column.name.toLowerCase().includes(columnSearchQuery.toLowerCase())
      )
    : columns;

  // ==================== RETURN ====================

  return {
    // Состояния
    columns,
    setColumns,
    columnDisplays,
    setColumnDisplays,
    originalColumnDisplays,
    setOriginalColumnDisplays,
    columnSearchQuery,
    setColumnSearchQuery,
    isLoadingColumns,
    isSavingColumnDisplays,
    isColumnDisplaysLoaded,
    setIsColumnDisplaysLoaded,

    // Refs
    columnsRef,
    columnDisplaysCacheRef,

    // API-действия
    fetchColumnDisplays,
    applyColumnDisplays,
    saveColumnDisplaysChanges,
    updateColumnDisplaysForNewView,

    // UI-обработчики
    handleColumnToggle,
    handleDragEnd,

    // Проверки
    hasColumnChanges,
    hasDefaultViewColumnChanges,

    // Computed
    filteredColumns,
  };
}
