import React from "react";
import CallTable from "../../../components/CallTable";
import type { ModeQuestion, TableRowData } from "../../../components/CallTable/types";
import type { ReportApiResponse, CallAnalysisResult } from "../types";

// Интерфейс для spinner компонента (переиспользуемый)
const LoadingSpinner: React.FC<{ message: string }> = ({ message }) => (
  <div className="mx-[20px] mt-[20px]">
    <div className="p-5 bg-white rounded-lg shadow flex justify-center items-center min-h-[200px]">
      <div className="flex flex-col items-center gap-[12px]">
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
        <span className="font-['Montserrat'] text-[14px] text-[#67758F]">
          {message}
        </span>
      </div>
    </div>
  </div>
);

// Компонент для отображения ошибки
const ErrorMessage: React.FC<{ error: string }> = ({ error }) => (
  <div className="mx-[20px] mt-[20px]">
    <div className="p-5 bg-white rounded-lg shadow">
      <div className="bg-[#FFF0F0] border border-[#FF4B55] rounded-[8px] p-[15px]">
        <p className="text-[#FF4B55] text-[14px] font-medium">
          Ошибка
        </p>
        <p className="text-[#FF4B55] text-[14px] mt-[5px]">
          {error}
        </p>
      </div>
    </div>
  </div>
);

// Компонент для состояния "Отчет не найден"
const ReportNotFound: React.FC = () => (
  <div className="mx-[20px] mt-[20px]">
    <div className="p-5 bg-white rounded-lg shadow flex justify-center items-center min-h-[200px]">
      <div className="flex flex-col items-center gap-[12px]">
        <span className="font-['Montserrat'] text-[14px] text-[#67758F]">
          Отчет не найден
        </span>
      </div>
    </div>
  </div>
);

// Props для ViewMode
export interface ViewModeProps {
  // Состояния загрузки и ошибок
  isLoadingReports: boolean;
  isLoadingUserData: boolean;
  reportsError: string | null;
  isLoadingViewFromUrl: boolean;
  isLoadingTasks: boolean;

  // Данные отчета
  selectedReport: ReportApiResponse | null;
  analysisResults: CallAnalysisResult[];

  // Пагинация
  limit: number;
  currentPage: number;
  totalPages: number;
  totalCount: number;

  // Настройки отображения
  showArchived: boolean;
  selectedViewId: number | null;
  searchQuery: string;
  columnVisibilitySettings: Record<string, boolean> | null;

  // Batch данные
  batchQuestions?: ModeQuestion[];
  batchTableRows?: TableRowData[];
  initialViews?: Array<{ id: number; name: string; report_id: number; user_id: number; user_name: string | null }>;
  initialFilters?: Array<{ id: number; mode_question_id: number; operation: string; value: string }>;
  initialColumnDisplays?: Array<{ id: number; mode_question_id: number; is_on: boolean }>;

  // Дополнительные данные
  companyId?: string;
  integrationServiceName?: string;

  // Режимы просмотра
  isSummarizationMode: boolean;
  isChartViewMode: boolean;
  hasEditAccess: boolean;

  // Обработчики пагинации
  onPageChange: (page: number) => void;
  onPreviousPage: () => void;
  onNextPage: () => void;
  onLimitChange: (newLimit: number) => void;

  // Обработчики для таблицы
  onArchiveTask: (taskId: number, newArchivedStatus: boolean) => Promise<boolean>;
  onShowArchivedChange: (checked: boolean) => void;
  onViewSelect?: (viewId: number | null, isCurrentPlus: boolean) => void;
  onRefreshData: () => void;
  onViewSaved: () => void;
  onViewSettingsLoaded: () => void;
  onColumnVisibilitySettingsChange: (settings: Record<string, boolean>) => void;
  onFiltersUpdated?: (filters: Array<{
    mode_question_id: number;
    operation: string;
    value: string;
  }>) => void;

  // Навигация
  onEditModeToggle?: () => void;
  onBackClick: () => void;
  onSearchQueryChange: (query: string) => void;
}

// Компонент режима просмотра отчета
const ViewMode: React.FC<ViewModeProps> = ({
  isLoadingReports,
  isLoadingUserData,
  reportsError,
  isLoadingViewFromUrl,
  isLoadingTasks,
  selectedReport,
  analysisResults,
  limit,
  currentPage,
  totalPages,
  totalCount,
  showArchived,
  selectedViewId,
  searchQuery,
  columnVisibilitySettings,
  batchQuestions,
  batchTableRows,
  initialViews,
  initialFilters,
  initialColumnDisplays,
  companyId,
  integrationServiceName,
  isSummarizationMode,
  isChartViewMode,
  hasEditAccess,
  onPageChange,
  onPreviousPage,
  onNextPage,
  onLimitChange,
  onArchiveTask,
  onShowArchivedChange,
  onViewSelect,
  onRefreshData,
  onViewSaved,
  onViewSettingsLoaded,
  onColumnVisibilitySettingsChange,
  onFiltersUpdated,
  onEditModeToggle,
  onBackClick,
  onSearchQueryChange,
}) => {
  // Показываем загрузку
  if (isLoadingReports || isLoadingUserData) {
    return <LoadingSpinner message="Загрузка отчета..." />;
  }

  // Показываем ошибку
  if (reportsError) {
    return <ErrorMessage error={reportsError} />;
  }

  // Отчет не найден
  if (!selectedReport) {
    return <ReportNotFound />;
  }

  // Загрузка настроек вида
  if (isLoadingViewFromUrl) {
    return <LoadingSpinner message="Загрузка настроек вида..." />;
  }

  // Основной рендер с CallTable
  return (
    <div className="h-full">
      <CallTable
        hideHeader={false}
        analysisResults={analysisResults}
        reportId={selectedReport.id}
        limit={limit}
        onLimitChange={onLimitChange}
        currentPage={currentPage}
        totalPages={totalPages}
        totalCount={totalCount}
        onPageChange={onPageChange}
        onPreviousPage={onPreviousPage}
        onNextPage={onNextPage}
        onArchiveTask={onArchiveTask}
        isLoading={isLoadingTasks}
        reportName={selectedReport.name || ""}
        showArchived={showArchived}
        onShowArchivedChange={onShowArchivedChange}
        allReports={[]}
        selectedReportId={selectedReport.id}
        onReportSelect={() => {}}
        hideEmptyState={false}
        companyId={companyId}
        selectedViewId={(isSummarizationMode || isChartViewMode) ? null : selectedViewId}
        onViewSelect={(isSummarizationMode || isChartViewMode) ? undefined : onViewSelect}
        isMain={true}
        onRefreshData={onRefreshData}
        onViewSaved={onViewSaved}
        onViewSettingsLoaded={onViewSettingsLoaded}
        onColumnVisibilitySettingsChange={onColumnVisibilitySettingsChange}
        columnVisibilitySettings={columnVisibilitySettings}
        onEditModeToggle={(isSummarizationMode || isChartViewMode) ? undefined : (hasEditAccess ? onEditModeToggle : undefined)}
        showEditButton={!(isSummarizationMode || isChartViewMode) && hasEditAccess}
        onBackClick={onBackClick}
        searchQuery={searchQuery}
        onSearchQueryChange={onSearchQueryChange}
        onFiltersUpdated={(isSummarizationMode || isChartViewMode) ? undefined : onFiltersUpdated}
        integrationServiceName={integrationServiceName}
        isSummarizationMode={isSummarizationMode || isChartViewMode}
        batchQuestions={batchQuestions}
        batchTableRows={batchTableRows}
        initialViews={initialViews}
        initialFilters={initialFilters}
        initialColumnDisplays={initialColumnDisplays}
      />
    </div>
  );
};

export default ViewMode;
