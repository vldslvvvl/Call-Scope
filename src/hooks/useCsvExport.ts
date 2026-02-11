/**
 * Hook для управления CSV-экспортом в FilterPanel
 *
 * Управляет:
 * - Состоянием модального окна экспорта
 * - Загрузкой totalCount для вида
 * - Пагинированной загрузкой задач и ответов
 * - Генерацией и скачиванием CSV-файла
 */

import { useState, useCallback } from 'react';
import { exportApi } from '../services/filterPanelService';
import { generateCsvContent, createCsvBlob, downloadCsvFile, type Task } from '../utils/csvExport';
import { logger } from '../utils/logger';
import type { ExportModalState, TempFilter } from '../types/filterPanel';
import type { ModeQuestion, ModeAnswer } from '../components/CallTable';

// ==================== TYPES ====================

/**
 * Параметры для хука useCsvExport
 *
 * Использует generic тип TFilter для совместимости с разными
 * типами фильтров (FilterItem, etc.)
 */
export interface UseCsvExportParams<TFilter = unknown> {
  reportId?: number;
  modeQuestions?: ModeQuestion[];
  filters: TFilter[];
  selectedViewId: number | null;
  isCurrentViewPlus: boolean;
  convertFiltersToTempFilters: (filters: TFilter[]) => TempFilter[];
}

/** Возвращаемое значение хука useCsvExport */
export interface UseCsvExportReturn {
  exportModal: ExportModalState;
  handleExportView: (viewId: number, viewName: string | null) => Promise<void>;
  handleExport: (fileName: string) => Promise<void>;
  handleCloseExportModal: () => void;
  handleExportFileNameChange: (value: string) => void;
}

// ==================== CONSTANTS ====================

const INITIAL_EXPORT_MODAL_STATE: ExportModalState = {
  isOpen: false,
  fileName: '',
  isLoading: false,
  totalCount: 0,
  viewId: null,
  viewName: null,
  isExporting: false,
  exportProgress: 0,
  exportSuccess: false,
  exportedFileUrl: null,
};

const TASKS_PER_PAGE = 20;

// ==================== HOOK ====================

export function useCsvExport<TFilter = unknown>({
  reportId,
  modeQuestions,
  filters,
  selectedViewId,
  isCurrentViewPlus,
  convertFiltersToTempFilters,
}: UseCsvExportParams<TFilter>): UseCsvExportReturn {
  const [exportModal, setExportModal] = useState<ExportModalState>(INITIAL_EXPORT_MODAL_STATE);

  /**
   * Получает totalCount для вида
   */
  const fetchViewTotalCount = useCallback(async (
    viewId: number | null,
    isCurrentPlus: boolean = false
  ): Promise<number> => {
    if (!reportId) return 0;

    try {
      const currentValidFilters = convertFiltersToTempFilters(filters);
      const hasTempFilters = currentValidFilters && currentValidFilters.length > 0;
      const useTempFilters = hasTempFilters && (isCurrentPlus || !viewId);

      const response = await exportApi.fetchTasks({
        reportId,
        limit: 1,
        offset: 0,
        status: 'done',
        isArchived: false,
        source: 'main',
        tableSettingsId: !useTempFilters && viewId && !isCurrentPlus ? viewId : null,
        tempFilters: useTempFilters ? currentValidFilters : null,
      });

      return response.total_count || 0;
    } catch (error) {
      logger.error('[useCsvExport] ❌ Ошибка при получении totalCount для вида:', error);
      return 0;
    }
  }, [reportId, filters, convertFiltersToTempFilters]);

  /**
   * Открывает модальное окно экспорта и загружает totalCount
   */
  const handleExportView = useCallback(async (viewId: number, viewName: string | null) => {
    const isActiveCurrentPlus = isCurrentViewPlus && viewId === selectedViewId;

    // Открываем модальное окно экспорта с загрузкой
    setExportModal({
      isOpen: true,
      fileName: '',
      isLoading: true,
      totalCount: 0,
      viewId,
      viewName,
      isExporting: false,
      exportProgress: 0,
      exportSuccess: false,
      exportedFileUrl: null,
    });

    // Загружаем totalCount для активного или неактивного вида
    const fetchedTotalCount = await fetchViewTotalCount(
      isActiveCurrentPlus ? null : viewId,
      isActiveCurrentPlus
    );

    setExportModal((prev: ExportModalState) => ({
      ...prev,
      isLoading: false,
      totalCount: fetchedTotalCount,
    }));
  }, [isCurrentViewPlus, selectedViewId, fetchViewTotalCount]);

  /**
   * Закрывает модальное окно и очищает blob URL
   */
  const handleCloseExportModal = useCallback(() => {
    setExportModal((prev: ExportModalState) => {
      // Очищаем URL если был создан
      if (prev.exportedFileUrl) {
        URL.revokeObjectURL(prev.exportedFileUrl);
      }
      return INITIAL_EXPORT_MODAL_STATE;
    });
  }, []);

  /**
   * Обновляет имя файла
   */
  const handleExportFileNameChange = useCallback((value: string) => {
    setExportModal((prev: ExportModalState) => ({
      ...prev,
      fileName: value,
    }));
  }, []);

  /**
   * Выполняет экспорт в CSV
   */
  const handleExport = useCallback(async (fileName: string) => {
    // Устанавливаем состояние экспорта
    setExportModal((prev: ExportModalState) => ({
      ...prev,
      isExporting: true,
      exportProgress: 0,
      exportSuccess: false,
    }));

    try {
      if (!reportId) {
        throw new Error('ID репорта не найден');
      }

      if (!modeQuestions || modeQuestions.length === 0) {
        throw new Error('Вопросы режима не загружены');
      }

      // Определяем параметры для запроса
      const isActiveCurrentPlus = isCurrentViewPlus && exportModal.viewId === selectedViewId;
      const useTableSettingsId = exportModal.viewId && !isActiveCurrentPlus;

      // Получаем temp_filters если это "Текущий +" или новый локальный вид с фильтрами
      const hasTempFilters = isActiveCurrentPlus && filters.length > 0;
      const tempFiltersToUse = hasTempFilters ? convertFiltersToTempFilters(filters) : null;

      // Шаг 1: Загружаем задачи и их ответы пачками
      const allTasks: Task[] = [];
      const allAnswers: ModeAnswer[] = [];

      const totalPages = Math.ceil(exportModal.totalCount / TASKS_PER_PAGE);

      for (let page = 0; page < totalPages; page++) {
        const offset = page * TASKS_PER_PAGE;

        // Загружаем задачи через API сервис
        const tasksResponse = await exportApi.fetchTasks({
          reportId,
          limit: TASKS_PER_PAGE,
          offset,
          status: 'done',
          isArchived: false,
          source: 'main',
          tableSettingsId: useTableSettingsId ? exportModal.viewId : null,
          tempFilters: tempFiltersToUse,
        });

        const tasks = tasksResponse.items || [];

        // Добавляем задачи к общему списку
        const batchTasks: Task[] = [];
        for (const task of tasks) {
          const taskObj = {
            id: task.id,
            created: task.created,
            is_archived: task.is_archived || false,
          };
          allTasks.push(taskObj);
          batchTasks.push(taskObj);
        }

        // Загружаем ответы для текущей пачки задач
        if (batchTasks.length > 0) {
          const batchTaskIds = batchTasks.map((t) => t.id);
          const batchAnswers = await exportApi.fetchAllModeAnswersForTasks(batchTaskIds);
          // API возвращает данные уже в формате ModeAnswer (question_id, answer_text)
          // Преобразуем, учитывая оба возможных формата API
          const transformedAnswers: ModeAnswer[] = batchAnswers.map((item) => ({
            id: item.id,
            task_id: item.task_id,
            // API может возвращать question_id или mode_question_id
            question_id: (item as unknown as ModeAnswer).question_id ?? item.mode_question_id,
            // API может возвращать answer_text или answer
            answer_text: (item as unknown as ModeAnswer).answer_text ?? item.answer,
          }));
          allAnswers.push(...transformedAnswers);
        }

        // Обновляем прогресс
        const progress = ((page + 1) / totalPages) * 100;
        setExportModal((prev: ExportModalState) => ({
          ...prev,
          exportProgress: Math.min(progress, 100),
        }));
      }

      if (allTasks.length === 0) {
        throw new Error('Не найдено задач для экспорта');
      }

      // Шаг 2: Генерируем CSV
      const csvContent = generateCsvContent(modeQuestions, allTasks, allAnswers);
      const csvUrl = createCsvBlob(csvContent);

      // Автоматически скачиваем файл
      downloadCsvFile(csvUrl, fileName);

      // Устанавливаем состояние успешного экспорта
      setExportModal((prev: ExportModalState) => ({
        ...prev,
        isExporting: false,
        exportProgress: 100,
        exportSuccess: true,
        exportedFileUrl: csvUrl,
      }));
    } catch (error) {
      logger.error('[useCsvExport] ❌ Ошибка при экспорте:', error);

      // Сбрасываем состояние экспорта при ошибке
      setExportModal((prev: ExportModalState) => ({
        ...prev,
        isExporting: false,
        exportProgress: 0,
        exportSuccess: false,
      }));

      // Показываем ошибку пользователю
      alert(`Ошибка при экспорте: ${error instanceof Error ? error.message : 'Неизвестная ошибка'}`);
    }
  }, [
    reportId,
    modeQuestions,
    filters,
    selectedViewId,
    isCurrentViewPlus,
    exportModal.viewId,
    exportModal.totalCount,
    convertFiltersToTempFilters,
  ]);

  return {
    exportModal,
    handleExportView,
    handleExport,
    handleCloseExportModal,
    handleExportFileNameChange,
  };
}
