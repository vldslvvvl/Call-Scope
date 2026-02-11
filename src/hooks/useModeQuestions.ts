import { useState, useEffect, useCallback } from 'react';
import { getFromApi } from '../services/apiClient';
import { logger } from '../utils/logger';
import {
  ModeQuestion,
  ModeQuestionsApiResponse,
} from '../components/CreateChartModalNew/types';
import { UseModeQuestionsOptions } from '../types/chart';

/**
 * Хук для загрузки вопросов отчёта (mode_questions) с кэшированием
 *
 * @param options.reportId - ID отчёта для загрузки вопросов
 * @param options.enabled - Флаг условной загрузки (по умолчанию true)
 *
 * @example
 * const { questions, isLoading, error, refetch } = useModeQuestions({
 *   reportId: selectedReportId,
 *   enabled: !!selectedReportId,
 * });
 */
export const useModeQuestions = ({
  reportId,
  enabled = true,
}: UseModeQuestionsOptions) => {
  const [questions, setQuestions] = useState<ModeQuestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Кэш для избежания повторных запросов к API
  const [cache] = useState(new Map<number, ModeQuestion[]>());

  /**
   * Функция загрузки вопросов из API
   */
  const fetchQuestions = useCallback(
    async (id: number) => {
      // Проверяем кэш - если данные уже загружены, возвращаем из кэша
      if (cache.has(id)) {
        setQuestions(cache.get(id)!);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const data = await getFromApi<ModeQuestionsApiResponse>(
          `/mode_questions?report_ids=${id}&limit=100&offset=0`
        );

        const items = data.items || [];

        // Сохраняем в кэш
        cache.set(id, items);
        setQuestions(items);
      } catch (err) {
        logger.error('Ошибка загрузки параметров отчёта:', err);
        setError(err instanceof Error ? err.message : 'Ошибка загрузки');
        setQuestions([]);
      } finally {
        setIsLoading(false);
      }
    },
    [cache]
  );

  /**
   * Эффект для автоматической загрузки при смене reportId
   */
  useEffect(() => {
    if (enabled && reportId) {
      fetchQuestions(reportId);
    } else {
      setQuestions([]);
      setError(null);
    }
  }, [reportId, enabled, fetchQuestions]);

  /**
   * Функция для принудительной перезагрузки (очистка кэша + загрузка)
   */
  const refetch = useCallback(() => {
    if (reportId) {
      cache.delete(reportId); // Очищаем кэш
      fetchQuestions(reportId);
    }
  }, [reportId, cache, fetchQuestions]);

  return {
    questions,
    isLoading,
    error,
    refetch,
  };
};
