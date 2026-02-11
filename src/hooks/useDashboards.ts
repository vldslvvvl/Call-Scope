import { useState, useCallback, useEffect } from 'react';
import { DashboardApi, DashboardWidgetApi, DashboardWidgetUpdateApi, WIDGET_DEFAULTS } from '../types/dashboard';
import * as dashboardApiService from '../services/dashboardApiService';
import { logger } from '../utils/logger';

/**
 * Рассчитывает позицию для нового виджета.
 * Логика: добавляем виджет ПОСЛЕ существующих.
 * Если на текущей строке есть место — ставим рядом.
 * Если нет — переходим на следующую строку.
 */
function calculateNewWidgetPosition(
  widgets: DashboardWidgetApi[],
  newWidth: number = WIDGET_DEFAULTS.DEFAULT_W
): { x: number; y: number } {
  if (widgets.length === 0) {
    return { x: 0, y: 0 };
  }

  // Найти нижнюю строку (максимальный y)
  const maxY = Math.max(...widgets.map(w => w.y));

  // Виджеты на нижней строке
  const bottomRowWidgets = widgets.filter(w => w.y === maxY);

  // Найти правый край последнего виджета в нижней строке
  const rightEdge = Math.max(...bottomRowWidgets.map(w => w.x + w.w));

  // Если помещается на этой строке
  if (rightEdge + newWidth <= WIDGET_DEFAULTS.COLS) {
    return { x: rightEdge, y: maxY };
  }

  // Иначе — на следующую строку (под всеми виджетами)
  const maxBottom = Math.max(...widgets.map(w => w.y + w.h));
  return { x: 0, y: maxBottom };
}

interface UseDashboardsOptions {
  companyId: number | undefined;
}

export const useDashboards = ({ companyId }: UseDashboardsOptions) => {
  const [dashboards, setDashboards] = useState<DashboardApi[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboards = useCallback(async () => {
    if (!companyId) {
      setDashboards([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await dashboardApiService.fetchDashboards(companyId);
      setDashboards(response.items);
    } catch (err) {
      logger.error('Ошибка загрузки дашбордов:', err);
      setError(err instanceof Error ? err.message : 'Ошибка загрузки');
      setDashboards([]);
    } finally {
      setIsLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    loadDashboards();
  }, [loadDashboards]);

  const createDashboard = useCallback(async (name: string): Promise<DashboardApi | null> => {
    if (!companyId) return null;

    try {
      const newDashboard = await dashboardApiService.createDashboard({
        name,
        company_id: companyId,
      });
      setDashboards((prev) => [...prev, newDashboard]);
      return newDashboard;
    } catch (err) {
      logger.error('Ошибка создания дашборда:', err);
      throw err;
    }
  }, [companyId]);

  const updateDashboard = useCallback(async (id: number, name: string): Promise<boolean> => {
    try {
      const updated = await dashboardApiService.updateDashboard(id, { name });
      setDashboards((prev) =>
        prev.map((d) => (d.id === id ? updated : d))
      );
      return true;
    } catch (err) {
      logger.error('Ошибка обновления дашборда:', err);
      return false;
    }
  }, []);

  const deleteDashboard = useCallback(async (id: number): Promise<boolean> => {
    try {
      await dashboardApiService.deleteDashboard(id);
      setDashboards((prev) => prev.filter((d) => d.id !== id));
      return true;
    } catch (err) {
      logger.error('Ошибка удаления дашборда:', err);
      return false;
    }
  }, []);

  return {
    dashboards,
    isLoading,
    error,
    loadDashboards,
    createDashboard,
    updateDashboard,
    deleteDashboard,
  };
};

export const useDashboard = (id: number | null) => {
  const [dashboard, setDashboard] = useState<DashboardApi | null>(null);
  const [widgets, setWidgets] = useState<DashboardWidgetApi[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (id === null) {
      setDashboard(null);
      setWidgets([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const [dashboardData, widgetsData] = await Promise.all([
        dashboardApiService.fetchDashboard(id),
        dashboardApiService.fetchDashboardWidgets(id),
      ]);
      setDashboard(dashboardData);
      setWidgets(widgetsData);
    } catch (err) {
      logger.error('Ошибка загрузки дашборда:', err);
      setError(err instanceof Error ? err.message : 'Ошибка загрузки');
      setDashboard(null);
      setWidgets([]);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const addWidget = useCallback(async (chartId: number): Promise<DashboardWidgetApi | null> => {
    if (id === null) return null;

    try {
      // Рассчитать позицию для нового виджета
      const position = calculateNewWidgetPosition(widgets);

      const newWidget = await dashboardApiService.createDashboardWidget(id, {
        widget_type: 'chart',
        widget_ref_id: chartId,
        x: position.x,
        y: position.y,
        w: WIDGET_DEFAULTS.DEFAULT_W,  // 12 — половина строки
        h: WIDGET_DEFAULTS.DEFAULT_H,  // 6 — минимальная высота
      });
      setWidgets((prev) => [...prev, newWidget]);
      return newWidget;
    } catch (err) {
      logger.error('Ошибка добавления виджета:', err);
      throw err;
    }
  }, [id, widgets]);

  const removeWidget = useCallback(async (widgetId: number): Promise<boolean> => {
    if (id === null) return false;

    try {
      await dashboardApiService.deleteDashboardWidget(id, widgetId);
      setWidgets((prev) => prev.filter((w) => w.id !== widgetId));
      return true;
    } catch (err) {
      logger.error('Ошибка удаления виджета:', err);
      return false;
    }
  }, [id]);

  const updateWidgetsLayout = useCallback(async (
    layouts: DashboardWidgetUpdateApi[]
  ): Promise<boolean> => {
    if (id === null) return false;

    try {
      const updated = await dashboardApiService.updateDashboardWidgets(id, layouts);
      setWidgets(updated);
      return true;
    } catch (err) {
      logger.error('Ошибка обновления позиций виджетов:', err);
      return false;
    }
  }, [id]);

  /**
   * Добавляет уже созданный виджет в локальное состояние
   * Используется когда виджет был создан вне хука (например, в CreateNumberWidgetModal)
   */
  const addCreatedWidget = useCallback((widget: DashboardWidgetApi) => {
    setWidgets((prev) => [...prev, widget]);
  }, []);

  /**
   * Обновляет виджет в локальном состоянии (для редактирования без перезагрузки)
   */
  const updateWidgetInList = useCallback((widget: DashboardWidgetApi) => {
    setWidgets((prev) => prev.map((w) => (w.id === widget.id ? widget : w)));
  }, []);

  return {
    dashboard,
    widgets,
    isLoading,
    error,
    loadDashboard,
    addWidget,
    addCreatedWidget,
    updateWidgetInList,
    removeWidget,
    updateWidgetsLayout,
  };
};
