import { useState, useCallback } from "react";

/**
 * Состояние пагинации
 */
export interface PaginationState {
  /** Текущая страница (начинается с 1) */
  currentPage: number;
  /** Количество элементов на странице */
  limit: number;
  /** Общее количество страниц */
  totalPages: number;
  /** Общее количество элементов */
  totalCount: number;
  /** Показывать архивированные элементы */
  showArchived: boolean;

  /** Установить текущую страницу */
  setCurrentPage: (page: number) => void;
  /** Установить лимит элементов на странице */
  setLimit: (limit: number) => void;
  /** Установить общее количество страниц */
  setTotalPages: (pages: number) => void;
  /** Установить общее количество элементов */
  setTotalCount: (count: number) => void;
  /** Установить флаг показа архивированных */
  setShowArchived: (show: boolean) => void;
  /** Сбросить пагинацию к начальным значениям */
  reset: () => void;
}

/**
 * Хук для управления состоянием пагинации
 *
 * Устраняет дублирование кода между view mode и edit mode пагинацией.
 * Автоматически сохраняет limit и showArchived в localStorage.
 *
 * @param storageKey - Базовый ключ для localStorage (например, "reportView" или "reportSettings")
 * @param defaultLimit - Начальное значение лимита (по умолчанию 10)
 *
 * @example
 * // View mode pagination
 * const viewPagination = usePaginationState("reportView");
 *
 * // Edit mode / Dashboard pagination
 * const dashboardPagination = usePaginationState("reportSettings");
 *
 * // Использование с usePaginationHandlers
 * const handlers = usePaginationHandlers({
 *   currentPage: viewPagination.currentPage,
 *   totalPages: viewPagination.totalPages,
 *   limit: viewPagination.limit,
 *   setCurrentPage: viewPagination.setCurrentPage,
 *   setLimit: viewPagination.setLimit,
 *   clearResults: () => setAnalysisResults([]),
 *   storageKey: "reportView_limit"
 * });
 */
export function usePaginationState(
  storageKey: string,
  defaultLimit = 10
): PaginationState {
  const limitKey = `${storageKey}_limit`;
  const archivedKey = `${storageKey}_showArchived`;

  const [currentPage, setCurrentPage] = useState<number>(1);

  const [limit, setLimitState] = useState<number>(() => {
    const saved = localStorage.getItem(limitKey);
    return saved ? Number(saved) : defaultLimit;
  });

  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalCount, setTotalCount] = useState<number>(0);

  const [showArchived, setShowArchivedState] = useState<boolean>(() => {
    const saved = localStorage.getItem(archivedKey);
    return saved ? JSON.parse(saved) : false;
  });

  // Обёртка для setLimit с сохранением в localStorage
  const setLimit = useCallback(
    (newLimit: number) => {
      setLimitState(newLimit);
      localStorage.setItem(limitKey, String(newLimit));
    },
    [limitKey]
  );

  // Обёртка для setShowArchived с сохранением в localStorage
  const setShowArchived = useCallback(
    (show: boolean) => {
      setShowArchivedState(show);
      localStorage.setItem(archivedKey, JSON.stringify(show));
    },
    [archivedKey]
  );

  // Сброс пагинации к начальным значениям
  const reset = useCallback(() => {
    setCurrentPage(1);
    setTotalPages(0);
    setTotalCount(0);
  }, []);

  return {
    currentPage,
    limit,
    totalPages,
    totalCount,
    showArchived,
    setCurrentPage,
    setLimit,
    setTotalPages,
    setTotalCount,
    setShowArchived,
    reset,
  };
}
