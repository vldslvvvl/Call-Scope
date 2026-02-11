import { useState, useRef, useCallback, useEffect } from "react";

/**
 * Результат обработки polling итерации
 */
export type PollingProcessResult<R> =
  | { done: true; value: R }
  | { done: false }
  | { error: Error };

/**
 * Результат хука usePolling
 */
export interface UsePollingResult {
  /** Идёт ли polling в данный момент */
  isPolling: boolean;

  /**
   * Запустить polling
   *
   * @param fetchFn - Функция для получения данных (вызывается каждый интервал)
   * @param processResult - Функция обработки результата:
   *   - Вернуть `{ done: true, value: R }` чтобы завершить с результатом
   *   - Вернуть `{ done: false }` чтобы продолжить polling
   *   - Вернуть `{ error: Error }` чтобы завершить с ошибкой
   * @returns Promise с результатом polling
   *
   * @example
   * const result = await poll(
   *   () => getFromApi<TaskStatus>(`/tasks/${taskId}`),
   *   async (status) => {
   *     if (status.status === 'done') {
   *       return { done: true, value: status.result };
   *     }
   *     if (status.status === 'error') {
   *       return { error: new Error(status.message) };
   *     }
   *     return { done: false }; // продолжить polling
   *   }
   * );
   */
  poll: <T, R>(
    fetchFn: () => Promise<T>,
    processResult: (result: T) => Promise<PollingProcessResult<R>>
  ) => Promise<R>;

  /** Остановить polling */
  stopPolling: () => void;
}

/**
 * Хук для polling с интервалом
 *
 * Управляет lifecycle polling: запуск, остановка, cleanup при unmount.
 * Бизнес-логика (проверка статуса, обработка данных) остаётся в компоненте.
 *
 * @param interval - Интервал между запросами в мс (по умолчанию 5000)
 *
 * @example
 * // В компоненте
 * const { isPolling, poll, stopPolling } = usePolling(5000);
 *
 * const handleAnalyze = async () => {
 *   setIsAnalyzing(true);
 *   try {
 *     const result = await poll(
 *       () => getFromApi<TaskStatus>(`/tasks/${taskId}`),
 *       async (status) => {
 *         if (status.done) return { done: true, value: status.data };
 *         if (status.error) return { error: new Error(status.message) };
 *         return { done: false };
 *       }
 *     );
 *     // Обработка результата
 *   } catch (error) {
 *     // Обработка ошибки
 *   } finally {
 *     setIsAnalyzing(false);
 *   }
 * };
 */
export function usePolling(interval = 5000): UsePollingResult {
  const [isPolling, setIsPolling] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isMountedRef = useRef(true);

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (isMountedRef.current) {
      setIsPolling(false);
    }
  }, []);

  const poll = useCallback(
    async <T, R>(
      fetchFn: () => Promise<T>,
      processResult: (result: T) => Promise<PollingProcessResult<R>>
    ): Promise<R> => {
      setIsPolling(true);

      return new Promise<R>((resolve, reject) => {
        const doFetch = async () => {
          try {
            const result = await fetchFn();
            const processed = await processResult(result);

            if ("error" in processed) {
              stopPolling();
              reject(processed.error);
            } else if (processed.done) {
              stopPolling();
              resolve(processed.value);
            }
            // если done: false — продолжаем polling (ничего не делаем)
          } catch (error) {
            stopPolling();
            reject(error);
          }
        };

        // Запускаем интервал
        intervalRef.current = setInterval(doFetch, interval);
      });
    },
    [interval, stopPolling]
  );

  // Cleanup при unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopPolling();
    };
  }, [stopPolling]);

  return { isPolling, poll, stopPolling };
}
