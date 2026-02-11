import React, { useRef, useCallback, useEffect, useState } from 'react';
import GridLayout from 'react-grid-layout/legacy';
import type { Layout } from 'react-grid-layout/legacy';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import './DashboardGrid.css';
import { DashboardWidgetApi, DashboardWidgetUpdateApi, WIDGET_DEFAULTS, NumberWidgetConfigApi } from '../../types/dashboard';
import { WidgetContainer } from './WidgetContainer';
import { ChartWidget } from './widgets/ChartWidget';
import { NumberWidget } from './widgets/NumberWidget';
import { StepMode } from '../../utils/dateUtils';
import { ChartPointClickData } from '../chart/ChartExample';

interface DashboardGridProps {
  widgets: DashboardWidgetApi[];
  dateRange: { from_date: string; to_date: string };
  stepMode: StepMode;
  isEditing: boolean;
  onLayoutChange: (layouts: DashboardWidgetUpdateApi[]) => void;
  onRemoveWidget: (widgetId: number) => void;
  onEditWidget?: (widgetId: number, chartId?: number) => void;
  onChartPointClick?: (data: ChartPointClickData) => void;
  refreshTrigger?: number;
}

export const DashboardGrid: React.FC<DashboardGridProps> = ({
  widgets,
  dateRange,
  stepMode,
  isEditing,
  onLayoutChange,
  onRemoveWidget,
  onEditWidget,
  onChartPointClick,
  refreshTrigger,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Отслеживание ширины контейнера
  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.offsetWidth);
      }
    };

    updateWidth();

    const resizeObserver = new ResizeObserver(updateWidth);
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Конвертация виджетов в формат react-grid-layout
  const layout: Layout[] = widgets.map((widget) => {
    // Number widget - фиксированный размер (можно перетаскивать, но нельзя менять размер)
    if (widget.widget_type === 'number') {
      return {
        i: String(widget.id),
        x: widget.x,
        y: widget.y,
        w: widget.w,
        h: widget.h,
        minW: widget.w,  // Минимум = текущему размеру
        minH: widget.h,
        maxW: widget.w,  // Максимум = текущему размеру
        maxH: widget.h,
        static: !isEditing,
        isResizable: false,  // Запрет изменения размера
      };
    }

    // Chart widget - обычное поведение
    return {
      i: String(widget.id),
      x: widget.x,
      y: widget.y,
      w: widget.w,
      h: widget.h,
      minW: WIDGET_DEFAULTS.MIN_W,
      minH: WIDGET_DEFAULTS.MIN_H,
      static: !isEditing,
    };
  });

  // Обработка изменения layout с debounce
  const handleLayoutChange = useCallback(
    (newLayout: Layout[]) => {
      if (!isEditing) return;

      // Очищаем предыдущий timeout
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      // Сохраняем с задержкой 500ms
      saveTimeoutRef.current = setTimeout(() => {
        const layouts: DashboardWidgetUpdateApi[] = newLayout.map((item) => ({
          id: parseInt(item.i, 10),
          x: item.x,
          y: item.y,
          w: item.w,
          h: item.h,
        }));
        onLayoutChange(layouts);
      }, 500);
    },
    [isEditing, onLayoutChange]
  );

  // Очистка timeout при размонтировании
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  const renderWidgetContent = (widget: DashboardWidgetApi) => {
    switch (widget.widget_type) {
      case 'chart':
        return (
          <ChartWidget
            config={{ chartId: widget.widget_ref_id! }}
            dateRange={dateRange}
            stepMode={stepMode}
            onPointClick={onChartPointClick}
            refreshTrigger={refreshTrigger}
            isEditing={isEditing}
          />
        );
      case 'number':
        if (!widget.config) {
          return (
            <div className="flex items-center justify-center h-full text-red-500 text-[14px]">
              Ошибка конфигурации виджета
            </div>
          );
        }
        return (
          <NumberWidget
            config={{
              widgetId: widget.id,
              config: widget.config as NumberWidgetConfigApi,
            }}
            dateRange={dateRange}
            isEditing={isEditing}
            refreshTrigger={refreshTrigger}
          />
        );
      default:
        return (
          <div className="flex items-center justify-center h-full text-[14px] text-[#7F8899]">
            Неизвестный тип виджета: {widget.widget_type}
          </div>
        );
    }
  };

  // Не рендерим GridLayout пока не знаем ширину
  if (containerWidth === 0) {
    return <div ref={containerRef} className="w-full h-full" />;
  }

  return (
    <div ref={containerRef} className="w-full">
      <GridLayout
        className="layout"
        layout={layout}
        cols={WIDGET_DEFAULTS.COLS}
        rowHeight={30}
        width={containerWidth}
        onLayoutChange={handleLayoutChange}
        isDraggable={isEditing}
        isResizable={isEditing}
        draggableHandle=".widget-drag-handle"
        resizeHandles={['se']}
        margin={[16, 16]}
        containerPadding={[0, 0]}
        compactType="horizontal"
      >
        {widgets.map((widget) => (
          <div key={String(widget.id)}>
            <WidgetContainer
              widget={widget}
              isEditing={isEditing}
              onDelete={() => onRemoveWidget(widget.id)}
              onEdit={
                onEditWidget
                  ? () => onEditWidget(widget.id, widget.widget_ref_id ?? undefined)
                  : undefined
              }
            >
              {renderWidgetContent(widget)}
            </WidgetContainer>
          </div>
        ))}
      </GridLayout>
    </div>
  );
};
