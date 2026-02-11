import React, { useState, useEffect } from 'react';
import { NumberWidgetConfig, MetricValueResponseApi } from '../../../types/dashboard';
import { fetchMetricValue } from '../../../services/dashboardApiService';
import { parseMetricCondition, serializeMetricCondition } from '../../../utils/metricCondition';
import { logger } from '../../../utils/logger';

interface NumberWidgetProps {
  config: NumberWidgetConfig;
  dateRange: { from_date: string; to_date: string };
  isEditing?: boolean;
  refreshTrigger?: number;
}

/**
 * Форматирует значение метрики в зависимости от типа данных и операции
 */
const formatMetricValue = (
  value: number | null,
  dataType: string,
  metricOperation: string
): string => {
  if (value === null) {
    return '—';
  }

  // Определяем нужен ли знак процента
  const needsPercentSign = dataType === 'percent' || metricOperation === 'percentage_of_total';

  // Убираем .0 для целых чисел
  const isWholeNumber = value % 1 === 0;
  const formattedNumber = isWholeNumber
    ? Math.round(value).toString()
    : value.toFixed(1);

  // Добавляем % если нужно
  return needsPercentSign ? `${formattedNumber}%` : formattedNumber;
};

/**
 * Виджет "Цифра" - отображает одно агрегированное значение метрики
 * Дизайн: Вариант 1 (классический) из прототипа
 */
export const NumberWidget: React.FC<NumberWidgetProps> = ({
  config,
  dateRange,
  isEditing = false,
  refreshTrigger = 0,
}) => {
  const [metric, setMetric] = useState<MetricValueResponseApi | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Отступы для заголовка в режиме редактирования (место для drag-handle слева и меню справа)
  const titlePadding = isEditing ? 'pl-[40px] pr-[40px]' : '';

  useEffect(() => {
    const loadMetricValue = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const params: Parameters<typeof fetchMetricValue>[0] = {
          mode_question_id: config.config.mode_question_id,
          data_type: config.config.data_type,
          metric_operation: config.config.metric_operation,
          date_from: dateRange.from_date,
          date_to: dateRange.to_date,
          widget_id: config.widgetId,
        };

        // Добавляем metric_condition если указан (нормализуем из любого формата в массив)
        if (config.config.metric_condition) {
          const variants = parseMetricCondition(config.config.metric_condition);
          const serialized = serializeMetricCondition(variants);
          if (serialized) {
            params.metric_condition = serialized;
          }
        }

        const data = await fetchMetricValue(params);
        setMetric(data);
      } catch (err) {
        logger.error('Ошибка загрузки метрики number widget:', err);
        setError('Не удалось загрузить данные');
      } finally {
        setIsLoading(false);
      }
    };

    loadMetricValue();
  }, [
    config.config.mode_question_id,
    config.config.data_type,
    config.config.metric_operation,
    config.config.metric_condition,
    config.widgetId,
    dateRange.from_date,
    dateRange.to_date,
    refreshTrigger,
  ]);

  // Состояние загрузки
  if (isLoading) {
    return (
      <div className="h-full flex flex-col">
        <div className={`font-['Montserrat'] text-[14px] text-[#7F8899] mb-[12px] ${titlePadding}`}>
          {config.config.title}
        </div>
        <div className="font-['Montserrat'] font-bold text-[40px] text-[#415170] leading-none animate-pulse">
          —
        </div>
        <div className="font-['Montserrat'] text-[12px] text-[#BCBCBC] mt-auto">
          Загрузка...
        </div>
      </div>
    );
  }

  // Состояние ошибки
  if (error) {
    return (
      <div className="h-full flex flex-col">
        <div className={`font-['Montserrat'] text-[14px] text-[#7F8899] mb-[12px] ${titlePadding}`}>
          {config.config.title}
        </div>
        <div className="font-['Montserrat'] font-bold text-[40px] text-[#EF4444] leading-none">
          —
        </div>
        <div className="font-['Montserrat'] text-[12px] text-[#EF4444] mt-auto">
          {error}
        </div>
      </div>
    );
  }

  // Успешное отображение
  const formattedValue = formatMetricValue(
    metric?.value ?? null,
    config.config.data_type,
    config.config.metric_operation
  );

  const tasksCountText = metric
    ? `на основе ${metric.tasks_count} звонков`
    : '';

  return (
    <div className="h-full flex flex-col">
      {/* Label (заголовок) */}
      <div className={`font-['Montserrat'] text-[14px] text-[#7F8899] mb-[12px] ${titlePadding}`}>
        {config.config.title}
      </div>

      {/* Number (основная цифра) */}
      <div className="font-['Montserrat'] font-bold text-[40px] text-[#415170] leading-none">
        {formattedValue}
      </div>

      {/* Description (подпись) */}
      <div className="font-['Montserrat'] text-[12px] text-[#BCBCBC] mt-auto">
        {tasksCountText}
      </div>
    </div>
  );
};
