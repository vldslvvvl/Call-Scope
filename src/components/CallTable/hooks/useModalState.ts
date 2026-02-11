import { useState, useCallback } from 'react';

/**
 * Hook для управления всеми модальными окнами CallTable
 *
 * Консолидирует state для:
 * - Task Actions Modal (действия с задачами)
 * - Transcription Modal (транскрипция звонка)
 * - Report Select Modal (выбор отчета)
 * - Filter Panel (панель фильтров)
 * - Summarization Modal (создание суммаризации)
 * - Column Menu (контекстное меню колонки)
 * - Edit Column Modal (редактирование колонки)
 * - Create Column Modal (создание колонки)
 * - Limit Modal (лимиты)
 */

interface TaskActionsModalState {
  isOpen: boolean;
  position: { x: number; y: number } | null;
  taskIndex: number | null;
}

interface TranscriptionModalState {
  isOpen: boolean;
  callId: string | null;
  taskId: number | null;
  position: { x: number; y: number };
}

interface ColumnMenuState {
  isOpen: boolean;
  position: { x: number; y: number } | null;
  columnId: string | null;
}

interface EditingQuestionState {
  name: string;
  index: number;
  question: string;
  context?: string;
  answer_format?: string | null;
  answer_type?: string;
  answer_options?: string[];
  coloring_enabled?: boolean;
  variant_colors?: Record<string, string>;
  calc_type?: string | null;
  formula?: string;
  data?: {
    frontend: {
      css: {
        width: number;
        fixed: boolean;
        filled: boolean;
        inversion: boolean;
      };
    };
  };
}

interface SummarizationReport {
  id: number | string;
  name: string;
  description?: string;
  integration?: {
    id: number;
    service_name: string;
  };
  active?: boolean;
}

interface SummarizationFilter {
  mode_question_id: number;
  operation: string;
  value: string;
}

export function useModalState() {
  // Task Actions Modal
  const [taskActionsModal, setTaskActionsModal] = useState<TaskActionsModalState>({
    isOpen: false,
    position: null,
    taskIndex: null,
  });

  const openTaskActionsModal = useCallback((position: { x: number; y: number }, taskIndex: number) => {
    setTaskActionsModal({
      isOpen: true,
      position,
      taskIndex,
    });
  }, []);

  const closeTaskActionsModal = useCallback(() => {
    setTaskActionsModal({
      isOpen: false,
      position: null,
      taskIndex: null,
    });
  }, []);

  // Transcription Modal
  const [transcriptionModal, setTranscriptionModal] = useState<TranscriptionModalState>({
    isOpen: false,
    callId: null,
    taskId: null,
    position: { x: 100, y: 100 },
  });

  const openTranscriptionModal = useCallback((
    callId: string,
    taskId: number,
    position: { x: number; y: number }
  ) => {
    setTranscriptionModal({
      isOpen: true,
      callId,
      taskId,
      position,
    });
  }, []);

  const closeTranscriptionModal = useCallback(() => {
    setTranscriptionModal({
      isOpen: false,
      callId: null,
      taskId: null,
      position: { x: 100, y: 100 },
    });
  }, []);

  // Report Select Modal
  const [isReportSelectModalOpen, setIsReportSelectModalOpen] = useState(false);

  const openReportSelectModal = useCallback(() => {
    setIsReportSelectModalOpen(true);
  }, []);

  const closeReportSelectModal = useCallback(() => {
    setIsReportSelectModalOpen(false);
  }, []);

  // Filter Panel
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);

  const openFilterPanel = useCallback(() => {
    setIsFilterPanelOpen(true);
  }, []);

  const closeFilterPanel = useCallback(() => {
    setIsFilterPanelOpen(false);
  }, []);

  // Summarization Modal
  const [isSummarizationModalOpen, setIsSummarizationModalOpen] = useState(false);
  const [initialSummarizationReport, setInitialSummarizationReport] = useState<SummarizationReport | null>(null);
  const [initialSummarizationFilters, setInitialSummarizationFilters] = useState<SummarizationFilter[]>([]);
  const [initialSelectedColumnId, setInitialSelectedColumnId] = useState<number | null>(null);

  const openSummarizationModal = useCallback((
    report: SummarizationReport,
    filters: SummarizationFilter[],
    columnId: number | null
  ) => {
    setInitialSummarizationReport(report);
    setInitialSummarizationFilters(filters);
    setInitialSelectedColumnId(columnId);
    setIsSummarizationModalOpen(true);
  }, []);

  const closeSummarizationModal = useCallback(() => {
    setIsSummarizationModalOpen(false);
    setInitialSummarizationReport(null);
    setInitialSummarizationFilters([]);
    setInitialSelectedColumnId(null);
  }, []);

  // Column Menu
  const [columnMenu, setColumnMenu] = useState<ColumnMenuState>({
    isOpen: false,
    position: null,
    columnId: null,
  });

  const openColumnMenu = useCallback((position: { x: number; y: number }, columnId: string) => {
    setColumnMenu({
      isOpen: true,
      position,
      columnId,
    });
  }, []);

  const closeColumnMenu = useCallback(() => {
    setColumnMenu({
      isOpen: false,
      position: null,
      columnId: null,
    });
  }, []);

  // Edit Column Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<EditingQuestionState | null>(null);

  const openEditModal = useCallback((question: EditingQuestionState) => {
    setEditingQuestion(question);
    setIsEditModalOpen(true);
  }, []);

  const closeEditModal = useCallback(() => {
    setIsEditModalOpen(false);
    setEditingQuestion(null);
  }, []);

  // Create Column Modal
  const [isColumnModalOpen, setIsColumnModalOpen] = useState(false);

  const openColumnModal = useCallback(() => {
    setIsColumnModalOpen(true);
  }, []);

  const closeColumnModal = useCallback(() => {
    setIsColumnModalOpen(false);
  }, []);

  // Limit Modal
  const [isLimitModalOpen, setIsLimitModalOpen] = useState(false);

  const openLimitModal = useCallback(() => {
    setIsLimitModalOpen(true);
  }, []);

  const closeLimitModal = useCallback(() => {
    setIsLimitModalOpen(false);
  }, []);

  return {
    // Task Actions Modal
    taskActionsModal,
    openTaskActionsModal,
    closeTaskActionsModal,

    // Transcription Modal
    transcriptionModal,
    openTranscriptionModal,
    closeTranscriptionModal,

    // Report Select Modal
    isReportSelectModalOpen,
    openReportSelectModal,
    closeReportSelectModal,

    // Filter Panel
    isFilterPanelOpen,
    openFilterPanel,
    closeFilterPanel,

    // Summarization Modal
    isSummarizationModalOpen,
    initialSummarizationReport,
    initialSummarizationFilters,
    initialSelectedColumnId,
    openSummarizationModal,
    closeSummarizationModal,

    // Column Menu
    columnMenu,
    openColumnMenu,
    closeColumnMenu,

    // Edit Column Modal
    isEditModalOpen,
    editingQuestion,
    openEditModal,
    closeEditModal,

    // Create Column Modal
    isColumnModalOpen,
    openColumnModal,
    closeColumnModal,

    // Limit Modal
    isLimitModalOpen,
    openLimitModal,
    closeLimitModal,
  };
}
