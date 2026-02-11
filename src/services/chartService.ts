import { getFromApi } from './apiClient';
import { DateRange } from '../utils/dateUtils';
import { logger } from '../utils/logger';

export interface ChartDataPoint {
  [key: string]: any; // Структура данных может варьироваться в зависимости от типа графика
}

export interface ChartDataResponse {
  data: ChartDataPoint[];
  metadata?: {
    total?: number;
    period?: string;
    [key: string]: any;
  };
}

/**
 * Получает данные для конкретного графика
 */
export const fetchChartData = async (
  chartId: number,
  dateRange: DateRange
): Promise<ChartDataResponse> => {
  const responseData = await getFromApi<any>(
    `/charts/${chartId}/data?from_date=${dateRange.from_date}&to_date=${dateRange.to_date}`
  );
  return {
    ...responseData,
    parameters: responseData.parameters || responseData.items || []
  };
};

/**
 * Получает данные для всех графиков в списке
 */
export const fetchMultipleChartsData = async (
  charts: Array<{ id: number; name: string }>,
  dateRange: DateRange
): Promise<Array<{ chartId: number; chartName: string; data: ChartDataResponse | null; error?: string }>> => {
  const promises = charts.map(async (chart) => {
    try {
      const data = await fetchChartData(chart.id, dateRange);
      return {
        chartId: chart.id,
        chartName: chart.name,
        data,
      };
    } catch (error) {
      logger.error(`Ошибка при получении данных для графика ${chart.name} (ID: ${chart.id}):`, error);
      return {
        chartId: chart.id,
        chartName: chart.name,
        data: null,
        error: error instanceof Error ? error.message : 'Неизвестная ошибка',
      };
    }
  });

  return Promise.all(promises);
};

