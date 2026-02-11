import React, { useState, useEffect, useCallback } from 'react';
import { ChartWidgetConfig } from '../../../types/dashboard';
import {
  ChartDataDisplay,
  ChartDataResponse,
  ModeQuestion,
  ChartFilterData,
  ChartPointClickData,
} from '../../chart/ChartExample';
import { getFromApi, patchToApi } from '../../../services/apiClient';
import { StepMode } from '../../../utils/dateUtils';
import { logger } from '../../../utils/logger';

interface ChartWidgetProps {
  config: ChartWidgetConfig;
  dateRange: { from_date: string; to_date: string };
  stepMode: StepMode;
  onPointClick?: (data: ChartPointClickData) => void;
  refreshTrigger?: number;
  isEditing?: boolean;
}

export const ChartWidget: React.FC<ChartWidgetProps> = ({ config, dateRange, stepMode, onPointClick, refreshTrigger, isEditing = false }) => {
  const [chartData, setChartData] = useState<ChartDataResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modeQuestions, setModeQuestions] = useState<ModeQuestion[]>([]);
  const [chartName, setChartName] = useState<string>('');
  const [chartFilters, setChartFilters] = useState<ChartFilterData[]>([]);

  // Загрузка данных графика
  useEffect(() => {
    if (!dateRange.from_date || !dateRange.to_date) return;

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const data: ChartDataResponse = await getFromApi<ChartDataResponse>(
          `/charts/${config.chartId}/data?from_date=${dateRange.from_date}&to_date=${dateRange.to_date}`
        );
        setChartData(data);
        setChartName(data.chart?.name || '');

        if (data.chart?.report_id) {
          const questionsData = await getFromApi<{ items?: ModeQuestion[] }>(
            `/mode_questions?report_ids=${data.chart.report_id}&is_active=true&limit=100&offset=0`
          );
          setModeQuestions(questionsData.items || []);
        }

        const filtersData = await getFromApi<any[] | { items: any[] }>(`/charts/${config.chartId}/filters`);
        const rawFilters = Array.isArray(filtersData) ? filtersData : (filtersData as { items?: any[] })?.items || [];
        const filters: ChartFilterData[] = rawFilters.map((f: any) => ({
          mode_question_id: f.mode_question_id,
          operation: f.operation,
          value: f.value,
        }));
        setChartFilters(filters);
      } catch (err) {
        logger.error('Ошибка загрузки данных для виджета:', err);
        setError(err instanceof Error ? err.message : 'Неизвестная ошибка');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [config.chartId, dateRange.from_date, dateRange.to_date, refreshTrigger]);

  // Обработчик переключения параметров (is_hidden)
  const handleParameterToggle = useCallback(async (
    chartId: number,
    parameterId: number,
    isHidden: boolean
  ) => {
    try {
      setChartData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          parameters: prev.parameters.map(p =>
            p.id === parameterId ? { ...p, is_hidden: isHidden } : p
          )
        };
      });
      await patchToApi(`/charts/${chartId}/parameters/${parameterId}`, { is_hidden: isHidden });
    } catch (err) {
      logger.error('Ошибка переключения параметра:', err);
      setChartData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          parameters: prev.parameters.map(p =>
            p.id === parameterId ? { ...p, is_hidden: !isHidden } : p
          )
        };
      });
    }
  }, []);

  // Отступы для заголовка в режиме редактирования (место для drag-handle слева и меню справа)
  const titlePadding = isEditing ? 'pl-[40px] pr-[40px]' : '';

  return (
    <div className="h-full flex flex-col">
      {/* Заголовок графика */}
      <div className={`flex-shrink-0 mb-[20px] ${titlePadding}`}>
        {chartName ? (
          <h3 className="text-[14px] font-medium text-[#415170] truncate">{chartName}</h3>
        ) : (
          <div className="h-[20px] w-[120px] bg-[#F6F6F6] rounded animate-pulse" />
        )}
      </div>

      {/* График */}
      <div className="flex-1 min-h-0">
        <ChartDataDisplay
          chartId={config.chartId}
          chartName={chartName}
          chartData={chartData}
          error={error || undefined}
          isLoading={isLoading}
          modeQuestions={modeQuestions}
          onParameterToggle={handleParameterToggle}
          stepMode={stepMode}
          fillHeight
          chartFilters={chartFilters}
          onPointClick={onPointClick}
        />
      </div>
    </div>
  );
};
