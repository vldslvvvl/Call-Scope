/**
 * Hook для управления пагинацией
 *
 * Централизует логику навигации по страницам и изменения лимита результатов.
 * Устраняет дублирование кода между main view и dashboard пагинацией.
 *
 * @example
 * const { handlePageChange, handlePreviousPage, handleNextPage, handleLimitChange } =
 *   usePaginationHandlers({
 *     currentPage,
 *     totalPages,
 *     limit,
 *     setCurrentPage,
 *     setLimit,
 *     clearResults: () => setAnalysisResults([]),
 *     storageKey: 'reportView_limit'
 *   });
 */

export interface UsePaginationHandlersParams {
  /** Текущая страница */
  currentPage: number;

  /** Общее количество страниц */
  totalPages: number;

  /** Текущий лимит результатов на странице */
  limit: number;

  /** Функция для установки текущей страницы */
  setCurrentPage: (page: number) => void;

  /** Функция для установки лимита */
  setLimit: (limit: number) => void;

  /** Функция для очистки результатов (вызывается перед сменой страницы) */
  clearResults: () => void;

  /** Ключ для сохранения лимита в localStorage (опционально) */
  storageKey?: string;
}

export interface UsePaginationHandlersResult {
  /** Обработчик перехода на конкретную страницу */
  handlePageChange: (page: number) => void;

  /** Обработчик перехода на предыдущую страницу */
  handlePreviousPage: () => void;

  /** Обработчик перехода на следующую страницу */
  handleNextPage: () => void;

  /** Обработчик изменения лимита результатов */
  handleLimitChange: (newLimit: number) => void;
}

/**
 * Создает обработчики для пагинации
 *
 * @param params - Параметры пагинации
 * @returns Объект с обработчиками пагинации
 */
export function usePaginationHandlers(
  params: UsePaginationHandlersParams
): UsePaginationHandlersResult {
  const {
    currentPage,
    totalPages,
    setCurrentPage,
    setLimit,
    clearResults,
    storageKey,
  } = params;

  /**
   * Переход на конкретную страницу
   */
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages && totalPages > 0 && page !== currentPage) {
      clearResults();
      setCurrentPage(page);
    }
  };

  /**
   * Переход на предыдущую страницу
   */
  const handlePreviousPage = () => {
    if (currentPage > 1) {
      const newPage = currentPage - 1;
      clearResults();
      setCurrentPage(newPage);
    }
  };

  /**
   * Переход на следующую страницу
   */
  const handleNextPage = () => {
    if (currentPage < totalPages && totalPages > 0) {
      const newPage = currentPage + 1;
      clearResults();
      setCurrentPage(newPage);
    }
  };

  /**
   * Изменение лимита результатов на странице
   *
   * При изменении лимита сбрасывает страницу на первую и сохраняет значение в localStorage.
   */
  const handleLimitChange = (newLimit: number) => {
    if (newLimit > 0) {
      setLimit(newLimit);
      setCurrentPage(1);
      clearResults();

      // Сохраняем в localStorage если указан ключ
      if (storageKey) {
        localStorage.setItem(storageKey, newLimit.toString());
      }
    }
  };

  return {
    handlePageChange,
    handlePreviousPage,
    handleNextPage,
    handleLimitChange,
  };
}
