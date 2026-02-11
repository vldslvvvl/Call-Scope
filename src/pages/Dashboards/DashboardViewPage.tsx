import React, { useState, useCallback, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import { DashboardGrid } from '../../components/dashboards/DashboardGrid';
import { ReportItem } from '../../components/CreateChartModal';
import { SelectWidgetTypeModal } from '../../components/dashboards/SelectWidgetTypeModal';
import { CreateNumberWidgetModalNew } from '../../components/dashboards/CreateNumberWidgetModalNew';
import { CreateChartModalNew } from '../../components/CreateChartModalNew';
import DateTabSelector from '../../components/chart/DateTabSelector';
import StepModeSelector from '../../components/chart/StepModeSelector';
import { useDashboard } from '../../hooks/useDashboards';
import { DashboardWidgetApi, DashboardWidgetUpdateApi, WidgetType } from '../../types/dashboard';
import Toast from '../../components/ui/Toast';
import ConfirmationModal from '../../components/modals/ConfirmationModal';
import { useAuth } from '../../utils/AuthContext';
import { fetchReports } from '../../services/demo/reportsService';
import { StepMode, getAvailableStepModes, shouldShowStepModeSelector, getValidStepMode } from '../../utils/dateUtils';
import { ChartPointClickData } from '../../components/chart/ChartExample';
import { logger } from '../../utils/logger';

const styles = {
  container: {
    display: 'flex',
    height: '100vh',
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    overflow: 'hidden',
  },
};

// Валидные значения для URL параметров
const VALID_TABS = ['today', 'yesterday', 'week', 'month', 'quarter', 'custom'];
const VALID_STEPS: StepMode[] = ['days', 'weeks', 'months'];

export const DashboardViewPage: React.FC = () => {
  const { dashboardId: dashboardIdParam } = useParams<{ dashboardId: string }>();
  const dashboardId = dashboardIdParam ? parseInt(dashboardIdParam, 10) : null;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { userData } = useAuth();
  const {
    dashboard,
    widgets,
    isLoading,
    error,
    addWidget,
    addCreatedWidget,
    updateWidgetInList,
    removeWidget,
    updateWidgetsLayout,
  } = useDashboard(dashboardId);

  const [isEditing, setIsEditing] = useState(false);
  const [isWidgetTypeModalOpen, setIsWidgetTypeModalOpen] = useState(false);
  const [isCreateChartModalNewOpen, setIsCreateChartModalNewOpen] = useState(false);
  const [isCreateNumberWidgetModalOpen, setIsCreateNumberWidgetModalOpen] = useState(false);
  const [editingChartId, setEditingChartId] = useState<number | null>(null);
  const [editingNumberWidget, setEditingNumberWidget] = useState<DashboardWidgetApi | null>(null);
  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [deletingWidgetId, setDeletingWidgetId] = useState<number | null>(null);

  // Читаем начальные значения из URL
  const urlTab = searchParams.get('tab');
  const urlFrom = searchParams.get('from');
  const urlTo = searchParams.get('to');
  const urlStep = searchParams.get('step');

  // Состояния для DateTabSelector (инициализация из URL)
  const [selectedDateTab, setSelectedDateTab] = useState<string>(() => {
    if (urlTab && VALID_TABS.includes(urlTab)) {
      return urlTab;
    }
    return 'month';
  });
  const [dateRange, setDateRange] = useState({ from_date: '', to_date: '' });

  // Начальные даты для custom периода (из URL)
  const [initialCustomDates] = useState(() => {
    if (urlTab === 'custom' && urlFrom && urlTo) {
      return { from: urlFrom, to: urlTo };
    }
    return undefined;
  });

  // Состояние для StepModeSelector (инициализация из URL)
  const [stepMode, setStepMode] = useState<StepMode>(() => {
    if (urlStep && VALID_STEPS.includes(urlStep as StepMode)) {
      return urlStep as StepMode;
    }
    return 'days';
  });

  // Состояния для отчётов
  const [userReports, setUserReports] = useState<ReportItem[]>([]);

  // Функция загрузки отчётов (демо: из localStorage через reportsService)
  const fetchUserReports = useCallback(async (_companyId: string) => {
    try {
      const data = await fetchReports(100, 0, _companyId);
      const reportsList: ReportItem[] = data.items && Array.isArray(data.items)
        ? data.items
        : data.reports && Array.isArray(data.reports)
        ? data.reports
        : [];

      const processedReports = reportsList.map((report) => {
        let reportType: ReportItem['type'] = 'custom';
        if (report.integration && report.integration.service_name) {
          reportType = report.integration.service_name;
        }
        return { ...report, type: reportType };
      });

      setUserReports(processedReports);
    } catch (err) {
      logger.error('Ошибка при загрузке отчетов:', err);
      setUserReports([]);
    }
  }, []);

  // Загружаем отчёты при монтировании и изменении компании
  useEffect(() => {
    const companyId = userData?.company_id;
    if (companyId) {
      fetchUserReports(companyId.toString());
    }
  }, [userData?.company_id, fetchUserReports]);

  const handleLayoutChange = useCallback(
    async (layouts: DashboardWidgetUpdateApi[]) => {
      await updateWidgetsLayout(layouts);
    },
    [updateWidgetsLayout]
  );

  // Обработчик создания/редактирования графика
  const handleChartCreated = useCallback(
    async (chartId: number) => {
      // Если редактируем существующий график — просто перезагружаем данные
      if (editingChartId) {
        setIsCreateChartModalNewOpen(false);
        setEditingChartId(null);
        setRefreshTrigger(prev => prev + 1);
        setToastMessage('График обновлён');
        setToastVisible(true);
        return;
      }
      // Если создаём новый — добавляем виджет
      try {
        await addWidget(chartId);
        setIsCreateChartModalNewOpen(false);
        setToastMessage('Виджет добавлен');
        setToastVisible(true);
      } catch {
        setToastMessage('Ошибка при добавлении виджета');
        setToastVisible(true);
      }
    },
    [addWidget, editingChartId]
  );

  const handleRemoveWidget = useCallback(
    (widgetId: number) => {
      setDeletingWidgetId(widgetId);
    },
    []
  );

  const confirmRemoveWidget = useCallback(async () => {
    if (deletingWidgetId === null) return;
    const success = await removeWidget(deletingWidgetId);
    setToastMessage(success ? 'Виджет удален' : 'Ошибка при удалении');
    setToastVisible(true);
    setDeletingWidgetId(null);
  }, [deletingWidgetId, removeWidget]);

  // Обработчик редактирования виджета
  const handleEditWidget = useCallback(
    (widgetId: number, chartId?: number) => {
      // Находим виджет
      const widget = widgets.find(w => w.id === widgetId);
      if (!widget) return;

      if (widget.widget_type === 'chart' && chartId) {
        // Редактирование chart виджета
        setEditingChartId(chartId);
        setIsCreateChartModalNewOpen(true);
      } else if (widget.widget_type === 'number') {
        // Редактирование number виджета
        setEditingNumberWidget(widget);
        setIsCreateNumberWidgetModalOpen(true);
      }
    },
    [widgets]
  );

  // Обработчик выбора типа виджета
  const handleWidgetTypeSelect = useCallback((type: WidgetType) => {
    setIsWidgetTypeModalOpen(false);
    if (type === 'chart') {
      setIsCreateChartModalNewOpen(true);
    } else {
      setIsCreateNumberWidgetModalOpen(true);
    }
  }, []);

  // Обработчик создания/редактирования number widget
  const handleNumberWidgetCreated = useCallback(
    (widget: DashboardWidgetApi) => {
      if (editingNumberWidget) {
        // Режим редактирования: обновляем виджет в списке (PUT сохраняет ID)
        updateWidgetInList(widget);
      } else {
        // Режим создания: добавляем новый виджет
        addCreatedWidget(widget);
      }

      setIsCreateNumberWidgetModalOpen(false);
      setEditingNumberWidget(null);
      setToastMessage(editingNumberWidget ? 'Виджет обновлён' : 'Виджет добавлен');
      setToastVisible(true);
      setRefreshTrigger((prev) => prev + 1);
    },
    [addCreatedWidget, editingNumberWidget, updateWidgetInList]
  );

  // Закрытие модалок редактирования
  const handleCloseEditModal = useCallback(() => {
    setIsCreateChartModalNewOpen(false);
    setEditingChartId(null);
  }, []);

  const handleCloseNumberWidgetModal = useCallback(() => {
    setIsCreateNumberWidgetModalOpen(false);
    setEditingNumberWidget(null);
  }, []);

  // Обработчик клика на точке графика — переход на таблицу звонков с фильтром по дате
  const handleChartPointClick = useCallback(
    (data: ChartPointClickData) => {
      // chartFilters уже в формате TempFilter (без даты)
      const chartFilters = data.chartFilters || [];

      // Даты для Task.created (ISO формат YYYY-MM-DD)
      const createdFrom = data.periodStart || data.date;
      const createdTo = data.periodEnd || data.date;

      navigate(`/reports/${data.reportId}`, {
        state: {
          tempFilters: chartFilters, // только НЕдатовые фильтры
          chartDateRange: {          // отдельно даты для Task.created
            from: createdFrom,       // '2025-10-05'
            to: createdTo,           // '2025-10-05'
          },
          fromDashboard: {
            id: dashboardId,
            name: dashboard?.name,
            selectedDateTab: selectedDateTab,
            dateRange: dateRange,
            stepMode: stepMode,
          },
        },
      });
    },
    [navigate, dashboardId, dashboard?.name, selectedDateTab, dateRange, stepMode]
  );

  const handleBack = () => {
    navigate('/dashboards');
  };

  const handleDateTabSelect = useCallback((tab: string) => {
    setSelectedDateTab(tab);
    // URL обновляется в handleDateRangeChange, который вызывается из DateTabSelector
  }, []);

  const handleDateRangeChange = useCallback((fromDate: string, toDate: string) => {
    setDateRange({ from_date: fromDate, to_date: toDate });

    // Обновляем URL
    setSearchParams(prev => {
      const newParams = new URLSearchParams(prev);
      newParams.set('tab', selectedDateTab);

      if (selectedDateTab === 'custom') {
        newParams.set('from', fromDate);
        newParams.set('to', toDate);
      } else {
        newParams.delete('from');
        newParams.delete('to');
      }

      return newParams;
    }, { replace: true });
  }, [selectedDateTab, setSearchParams]);

  // Сбрасываем stepMode если новый диапазон не поддерживает текущий режим
  useEffect(() => {
    if (dateRange.from_date && dateRange.to_date) {
      const validMode = getValidStepMode(stepMode, dateRange.from_date, dateRange.to_date);
      if (validMode !== stepMode) {
        setStepMode(validMode);
        // Обновляем URL с новым stepMode
        setSearchParams(prev => {
          const newParams = new URLSearchParams(prev);
          newParams.set('step', validMode);
          return newParams;
        }, { replace: true });
      }
    }
  }, [dateRange.from_date, dateRange.to_date, stepMode, setSearchParams]);

  const handleStepModeChange = useCallback((mode: StepMode) => {
    setStepMode(mode);

    // Обновляем URL
    setSearchParams(prev => {
      const newParams = new URLSearchParams(prev);
      newParams.set('step', mode);
      return newParams;
    }, { replace: true });
  }, [setSearchParams]);

  if (isLoading) {
    return (
      <div style={styles.container}>
        <Sidebar activeMenu="dashboards" />
        <div style={styles.content}>
          <div className="flex items-center justify-center h-full">
            <svg
              className="animate-spin h-8 w-8 text-[#0177FB]"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          </div>
        </div>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div style={styles.container}>
        <Sidebar activeMenu="dashboards" />
        <div style={styles.content}>
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <p className="text-[#415170] text-[16px]">
              {error || 'Дашборд не найден'}
            </p>
            <button
              onClick={handleBack}
              className="px-4 py-2 bg-[#0177FB] text-white rounded-[8px] hover:bg-[#0159C7] transition-colors"
            >
              Вернуться к списку
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <Sidebar activeMenu="dashboards" />
      <div style={styles.content}>
        <div className="px-[16px] pt-[10px] bg-[#F6F6F6] min-h-screen flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between h-[46px] mb-[10px] pl-[10px] pr-[4px] bg-white rounded-[8px]">
            <div className="flex items-center gap-[2px]">
              <span className="font-['Montserrat'] font-semibold text-[12px] text-[#415170]">
                {dashboard.name}
              </span>
            </div>
            <div className="flex items-center gap-[4px]">
              <button
                onClick={() => setIsWidgetTypeModalOpen(true)}
                className="flex items-center gap-[4px] h-[38px] px-[14px] py-[10px] bg-[#0177fb] text-white rounded-[8px] hover:bg-[#0164D1] transition-colors font-['Montserrat'] font-semibold text-[12px]"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path
                    d="M10 4.16667V15.8333M4.16667 10H15.8333"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Добавить виджет
              </button>
              <button
                onClick={() => setIsEditing(!isEditing)}
                className={`flex items-center gap-[4px] h-[38px] px-[14px] py-[10px] rounded-[8px] transition-colors font-['Montserrat'] font-semibold text-[12px] ${
                  isEditing
                    ? 'bg-[#EFF6FF] text-[#0177FB] border border-[#0177FB]'
                    : 'bg-[#F6F6F6] text-[#415170] hover:bg-[#EBEDF1]'
                }`}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M11 4H4C3.46957 4 2.96086 4.21071 2.58579 4.58579C2.21071 4.96086 2 5.46957 2 6V20C2 20.5304 2.21071 21.0391 2.58579 21.4142C2.96086 21.7893 3.46957 22 4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M18.5 2.50001C18.8978 2.10219 19.4374 1.87869 20 1.87869C20.5626 1.87869 21.1022 2.10219 21.5 2.50001C21.8978 2.89784 22.1213 3.4374 22.1213 4.00001C22.1213 4.56262 21.8978 5.10219 21.5 5.50001L12 15L8 16L9 12L18.5 2.50001Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {isEditing ? 'Готово' : 'Редактировать'}
              </button>
            </div>
          </div>

          {/* DateTabSelector и StepModeSelector */}
          <div className="flex items-center gap-[10px] h-[46px] mb-[10px] pl-[10px] pr-[4px] bg-white rounded-[8px]">
            <DateTabSelector
              selectedTab={selectedDateTab}
              onTabSelect={handleDateTabSelect}
              onDateRangeChange={handleDateRangeChange}
              initialCustomDateRange={initialCustomDates}
            />
            <StepModeSelector
              stepMode={stepMode}
              onStepModeChange={handleStepModeChange}
              availableOptions={getAvailableStepModes(dateRange.from_date, dateRange.to_date)}
              visible={shouldShowStepModeSelector(dateRange.from_date, dateRange.to_date)}
            />
          </div>

          {/* Grid */}
          <div className="flex-1 overflow-auto p-[2px]">
            {widgets.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-4">
                <p className="text-[#7F8899] text-[14px]">
                  Дашборд пуст. Добавьте первый виджет.
                </p>
                <button
                  onClick={() => setIsWidgetTypeModalOpen(true)}
                  className="flex items-center gap-[6px] px-[16px] py-[10px] bg-[#0177FB] text-white rounded-[8px] hover:bg-[#0159C7] transition-colors text-[14px] font-medium"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 5V19M5 12H19"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                  Добавить виджет
                </button>
              </div>
            ) : (
              <DashboardGrid
                widgets={widgets}
                dateRange={dateRange}
                stepMode={stepMode}
                isEditing={isEditing}
                onLayoutChange={handleLayoutChange}
                onRemoveWidget={handleRemoveWidget}
                onEditWidget={handleEditWidget}
                onChartPointClick={handleChartPointClick}
                refreshTrigger={refreshTrigger}
              />
            )}
          </div>
        </div>
      </div>

      <SelectWidgetTypeModal
        isOpen={isWidgetTypeModalOpen}
        onClose={() => setIsWidgetTypeModalOpen(false)}
        onSelectType={handleWidgetTypeSelect}
      />

      <CreateChartModalNew
        isOpen={isCreateChartModalNewOpen}
        onClose={handleCloseEditModal}
        onSuccess={handleChartCreated}
        editingChartId={editingChartId}
      />

      <CreateNumberWidgetModalNew
        isOpen={isCreateNumberWidgetModalOpen}
        onClose={handleCloseNumberWidgetModal}
        onSuccess={handleNumberWidgetCreated}
        userReports={userReports}
        dashboardId={dashboardId!}
        editingWidget={editingNumberWidget ?? undefined}
      />

      <Toast
        message={toastMessage}
        visible={toastVisible}
        onClose={() => setToastVisible(false)}
      />

      <ConfirmationModal
        isOpen={deletingWidgetId !== null}
        onClose={() => setDeletingWidgetId(null)}
        onConfirm={confirmRemoveWidget}
        title="Удаление виджета"
        message="Вы уверены, что хотите удалить этот виджет?"
        confirmText="Удалить"
        cancelText="Отмена"
        type="delete"
      />
    </div>
  );
};
