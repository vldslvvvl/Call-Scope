import { useState, useCallback } from 'react';
import { postToApi, patchToApi, deleteFromApi, getFromApi } from '../services/apiClient';
import { logger } from '../utils/logger';
import {
  Parameter,
  ChartFilter,
  ChartApiResponse,
  ParameterApiResponse,
  FilterApiResponse,
  LoadedChartData,
  ModeQuestion,
} from '../types/chart';
import { getParameterDataType } from '../components/CreateChartModalNew/types';

/**
 * Хук для работы с API графиков
 *
 * Предоставляет функции для создания, обновления и загрузки графиков
 *
 * @example
 * const { isLoading, error, createChart, updateChart, loadChartData } = useChartApi();
 *
 * // Создание графика
 * const chartId = await createChart('График конверсии', 5, parameters, filters, 1);
 *
 * // Обновление графика
 * const success = await updateChart(chartId, 'Новое название', parameters, filters, [], []);
 *
 * // Загрузка данных для редактирования
 * const data = await loadChartData(chartId);
 */
export const useChartApi = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Создание нового графика с параметрами и фильтрами
   *
   * @param chartName - Название графика
   * @param reportId - ID отчёта
   * @param parameters - Массив параметров
   * @param filters - Массив общих фильтров
   * @param questions - Список вопросов для определения типов параметров
   * @param order - Порядок графика (опционально)
   * @returns ID созданного графика или null в случае ошибки
   */
  const createChart = useCallback(
    async (
      chartName: string,
      reportId: number,
      parameters: Parameter[],
      filters: ChartFilter[],
      questions: ModeQuestion[],
      order?: number
    ): Promise<number | null> => {
      if (!chartName.trim()) {
        setError('Название графика не может быть пустым');
        return null;
      }

      if (!reportId) {
        setError('Не выбран отчёт');
        return null;
      }

      const validParameters = parameters.filter((p) => p.selectedQuestionId);
      if (validParameters.length === 0) {
        setError('Нет валидных параметров для создания графика');
        return null;
      }

      setIsLoading(true);
      setError(null);

      try {
        // 1. Создаём график
        const chartResponse = await postToApi<ChartApiResponse>('/charts', {
          name: chartName.trim(),
          report_id: reportId,
          order,
        });

        const chartId = chartResponse.id;

        // 2. Создаём параметры
        for (const param of validParameters) {
          if (!param.selectedQuestionId) continue;

          // Находим вопрос для определения data_type
          const question = questions.find((q) => q.id === param.selectedQuestionId);
          if (!question) {
            logger.error(`Вопрос ${param.selectedQuestionId} не найден`);
            continue;
          }

          const dataType = getParameterDataType(question);
          if (!dataType) {
            logger.error(`Невозможно определить тип данных для вопроса ${param.selectedQuestionId}`);
            continue;
          }

          // Валидация: percentage_of_total требует выбора вариантов
          if (param.aggregation === 'percentage_of_total') {
            if (!param.selectedVariants || param.selectedVariants.length === 0) {
              logger.error(`percentage_of_total требует выбора вариантов для вопроса ${param.selectedQuestionId}`);
              continue;
            }
          }

          await postToApi<ParameterApiResponse>(
            `/charts/${chartId}/parameters`,
            {
              mode_question_id: param.selectedQuestionId,
              color: param.color,
              data_type: dataType,
              metric_operation: param.aggregation,
              // API контракт: metric_condition - JSON массив строк '["val1","val2"]'
              metric_condition:
                param.selectedVariants && param.selectedVariants.length > 0
                  ? JSON.stringify(param.selectedVariants)
                  : null,
              is_hidden: false,
            }
          );
        }

        // 3. Создаём общие фильтры
        const validFilters = filters.filter((f) => f.questionId && f.value);

        for (const filter of validFilters) {
          await postToApi<FilterApiResponse>(`/charts/${chartId}/filters`, {
            mode_question_id: filter.questionId!,
            operation: filter.operator,
            value: filter.value,
          });
        }

        return chartId;
      } catch (err) {
        logger.error('Ошибка создания графика:', err);
        setError(err instanceof Error ? err.message : 'Ошибка создания графика');
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Обновление существующего графика
   *
   * @param chartId - ID графика
   * @param chartName - Новое название
   * @param parameters - Массив параметров
   * @param filters - Массив фильтров
   * @param questions - Список вопросов для определения типов параметров
   * @param originalParameterIds - ID параметров из API (для diff)
   * @param originalFilterIds - ID фильтров из API (для diff)
   * @returns true если обновление успешно, false в случае ошибки
   */
  const updateChart = useCallback(
    async (
      chartId: number,
      chartName: string,
      parameters: Parameter[],
      filters: ChartFilter[],
      questions: ModeQuestion[],
      originalParameterIds: number[],
      originalFilterIds: number[]
    ): Promise<boolean> => {
      setIsLoading(true);
      setError(null);

      try {
        // 1. Обновляем название графика
        await patchToApi<ChartApiResponse>(`/charts/${chartId}`, {
          name: chartName.trim(),
        });

        // 2. Diff параметров
        const currentParamApiIds = parameters
          .filter((p) => p.apiId)
          .map((p) => p.apiId!);
        const paramsToDelete = originalParameterIds.filter(
          (id) => !currentParamApiIds.includes(id)
        );

        // Удаляем параметры
        for (const paramId of paramsToDelete) {
          await deleteFromApi(`/charts/${chartId}/parameters/${paramId}`);
        }

        // Обновляем/создаём параметры
        for (const param of parameters) {
          if (!param.selectedQuestionId) continue;

          // Находим вопрос для определения data_type
          const question = questions.find((q) => q.id === param.selectedQuestionId);
          if (!question) {
            logger.error(`Вопрос ${param.selectedQuestionId} не найден`);
            continue;
          }

          const dataType = getParameterDataType(question);
          if (!dataType) {
            logger.error(`Невозможно определить тип данных для вопроса ${param.selectedQuestionId}`);
            continue;
          }

          // Валидация: percentage_of_total требует выбора вариантов
          if (param.aggregation === 'percentage_of_total') {
            if (!param.selectedVariants || param.selectedVariants.length === 0) {
              logger.error(`percentage_of_total требует выбора вариантов для вопроса ${param.selectedQuestionId}`);
              continue;
            }
          }

          const payload = {
            mode_question_id: param.selectedQuestionId,
            color: param.color,
            data_type: dataType,
            metric_operation: param.aggregation,
            // API контракт: metric_condition - JSON массив строк '["val1","val2"]'
            metric_condition:
              param.selectedVariants && param.selectedVariants.length > 0
                ? JSON.stringify(param.selectedVariants)
                : null,
            is_hidden: false,
          };

          if (param.apiId) {
            // Обновляем существующий параметр
            await patchToApi(
              `/charts/${chartId}/parameters/${param.apiId}`,
              payload
            );
          } else {
            // Создаём новый параметр
            await postToApi(`/charts/${chartId}/parameters`, payload);
          }
        }

        // 3. Diff фильтров (упрощённый подход: удалить все + создать заново)
        for (const filterId of originalFilterIds) {
          await deleteFromApi(`/charts/${chartId}/filters/${filterId}`);
        }

        const validFilters = filters.filter((f) => f.questionId && f.value);
        for (const filter of validFilters) {
          await postToApi(`/charts/${chartId}/filters`, {
            mode_question_id: filter.questionId!,
            operation: filter.operator,
            value: filter.value,
          });
        }

        return true;
      } catch (err) {
        logger.error('Ошибка обновления графика:', err);
        setError(
          err instanceof Error ? err.message : 'Ошибка обновления графика'
        );
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Загрузка данных графика для редактирования
   *
   * @param chartId - ID графика
   * @returns Данные графика или null в случае ошибки
   */
  const loadChartData = useCallback(
    async (chartId: number): Promise<LoadedChartData | null> => {
      setIsLoading(true);
      setError(null);

      try {
        // Параллельная загрузка всех данных
        const [chart, parametersResponse, filtersResponse] = await Promise.all([
          getFromApi<ChartApiResponse>(`/charts/${chartId}`),
          getFromApi<ParameterApiResponse[] | { items: ParameterApiResponse[] }>(`/charts/${chartId}/parameters`),
          getFromApi<FilterApiResponse[] | { items: FilterApiResponse[] }>(`/charts/${chartId}/filters`),
        ]);

        // API может возвращать массив напрямую или объект с items
        const parameters = Array.isArray(parametersResponse)
          ? parametersResponse
          : (parametersResponse as { items: ParameterApiResponse[] }).items || [];

        const filters = Array.isArray(filtersResponse)
          ? filtersResponse
          : (filtersResponse as { items: FilterApiResponse[] }).items || [];

        return { chart, parameters, filters };
      } catch (err) {
        logger.error('Ошибка загрузки графика:', err);
        setError(err instanceof Error ? err.message : 'Ошибка загрузки графика');
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return {
    isLoading,
    error,
    createChart,
    updateChart,
    loadChartData,
  };
};
