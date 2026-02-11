/**
 * Hook для управления архивированием задач
 *
 * Централизует логику архивирования/разархивирования задач.
 * Устраняет дублирование кода между main view и dashboard.
 *
 * @example
 * const handleArchiveTask = useArchiveTask(
 *   setAnalysisResults,
 *   () => selectedReport && fetchReportTasks(selectedReport.id)
 * );
 */

import { Dispatch, SetStateAction } from "react";
import { patchToApi } from "../services/apiClient";

/**
 * Интерфейс для результата анализа звонка (минимальные поля для hook)
 */
export interface ArchivableTask {
  id: number;
  is_archived: boolean;
  [key: string]: any;
}

/**
 * Создает обработчик для архивирования/разархивирования задач
 *
 * @param setResults - Функция для обновления списка результатов
 * @param onRefresh - Опциональный callback для перезагрузки данных после архивирования
 * @returns Функция-обработчик архивирования
 */
export function useArchiveTask<T extends ArchivableTask>(
  setResults: Dispatch<SetStateAction<T[]>>,
  onRefresh?: () => void
): (taskId: number, newArchivedStatus: boolean) => Promise<boolean> {
  /**
   * Архивировать или разархивировать задачу
   *
   * @param taskId - ID задачи
   * @param newArchivedStatus - Новый статус архивирования (true = архивировать, false = разархивировать)
   * @returns true при успешном выполнении, false при ошибке
   */
  const handleArchiveTask = async (
    taskId: number,
    newArchivedStatus: boolean
  ): Promise<boolean> => {
    try {
      // Делаем API запрос на обновление статуса архивирования
      await patchToApi(`/tasks/${taskId}`, {
        is_archived: newArchivedStatus,
      });

      // Обновляем локальное состояние
      setResults((prev) =>
        prev.map((result) =>
          result.id === taskId
            ? { ...result, is_archived: newArchivedStatus }
            : result
        )
      );

      // Вызываем callback для перезагрузки данных если он указан
      if (onRefresh) {
        onRefresh();
      }

      return true;
    } catch (err) {
      return false;
    }
  };

  return handleArchiveTask;
}
