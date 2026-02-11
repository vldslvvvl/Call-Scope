import React from "react";

// Интерфейс для результата анализа звонка
export interface CallAnalysisResult {
  id: number;
  call_report: Record<string, string>;
  transcript: string | null;
  timestamp: string;
  is_archived: boolean;
}

// Интерфейс для отчета
export interface ReportItem {
  id: number;
  name: string;
  description?: string;
  created?: string;
  type?: string;
  integration?: {
    id: number;
    service_name: "bitrix24" | "amocrm" | "beeline" | "sipuni" | "mango" | "zoom" | "onlinepbx" | "telegram" | "custom";
  };
}

// Интерфейс для вопроса в режиме
export interface ModeQuestion {
  id: number;
  report_id: number;
  short_name: string;
  question_text: string;
  context: string;
  answer_format?:
    | "answer_variant"
    | "percentage"
    | "number"
    | "число"
    | "text"
    | "rating"
    | "numbered_list"
    | "unordered_list"
    | null
    | undefined;
  answer_type?: string | undefined;
  answer_options?: string | null;
  column_index: number;
  variant_colors?: string | null;
  is_active: boolean;
  created: string;
  updated_at: string;
  data?: string | null; // JSON строка с CSS настройками
  calc_type?: string | null;
  formula?: string | null;
}

// Интерфейс для ответа в режиме
export interface ModeAnswer {
  id: number;
  task_id: number;
  question_id: number;
  answer_text: string;
}

// Интерфейс для данных строки таблицы
export interface TableRowData {
  task_id: number;
  is_archived: boolean;
  answers: Record<number, string>; // question_id -> answer_text
  timestamp: string;
}

// Интерфейс для порядка колонок
export interface ColumnOrder {
  id: string;
  title: string;
  width: React.CSSProperties;
}

// Основные пропсы компонента CallTable
export interface CallTableProps {
  showAddColumnButtons?: boolean;
  hideHeader?: boolean;
  hideEmptyState?: boolean;
  analysisResults?: CallAnalysisResult[];
  reportId?: number;
  limit?: number;
  onLimitChange?: (newLimit: number) => void;
  currentPage?: number;
  totalPages?: number;
  totalCount?: number;
  companyId?: string;

  onPageChange?: (page: number) => void;
  onPreviousPage?: () => void;
  onNextPage?: () => void;
  onArchiveTask?: (taskId: number, isArchived: boolean) => Promise<boolean>;
  isLoading?: boolean;
  reportName?: string;
  allReports?: ReportItem[];
  selectedReportId?: number;
  onReportSelect?: (reportId: number) => void;
  showArchived?: boolean;
  onShowArchivedChange?: (checked: boolean) => void;
  onColumnVisibilitySettingsChange?: (
    settings: Record<string, boolean>
  ) => void;
  selectedViewId?: number | null;
  onViewSelect?: (viewId: number | null, isCurrentPlus: boolean) => void;
  isMain?: boolean;
  onRefreshData?: () => void;
  onViewSaved?: () => void;
  onViewSettingsLoaded?: () => void;
  columnVisibilitySettings?: Record<string, boolean> | null;
  onEditModeToggle?: () => void;
  showEditButton?: boolean;
  onBackClick?: () => void;
  searchQuery?: string;
  onSearchQueryChange?: (query: string) => void;
  onFiltersUpdated?: (validFilters: Array<{ mode_question_id: number; operation: string; value: string }>) => void;
  integrationServiceName?: string;
  isSummarizationMode?: boolean; // Режим просмотра саммаризации (read-only)
  batchQuestions?: ModeQuestion[];
  batchTableRows?: TableRowData[];
  initialViews?: Array<{ id: number; name: string; report_id: number; user_id: number; user_name: string | null }>; // Виды из reportFull - используются вместо загрузки с API
  initialFilters?: Array<{ id: number; mode_question_id: number; operation: string; value: string }>; // Фильтры из reportFull - используются вместо загрузки с API
  initialColumnDisplays?: Array<{ id: number; mode_question_id: number; is_on: boolean }>; // Column displays из reportFull - используются вместо загрузки с API
}
