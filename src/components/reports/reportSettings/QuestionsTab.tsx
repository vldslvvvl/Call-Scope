import React, { useRef, useEffect, useState } from "react";
import CallTable from "../../CallTable";
import AudioSelectionModal from "../../AudioSelectionModal";
import CreateColumnPanel from "../../CreateColumnPanel";
import arrowDownIcon from "../../../assets/icons/menu/arrow.svg";
import recordIcon from "../../../assets/icons/reports/Record.svg";

// Интерфейсы
interface CallAnalysisResult {
  id: number;
  call_report: Record<string, string>;
  transcript: string | null;
  timestamp: string;
  is_archived: boolean;
}

interface Question {
  name: string;
  index: number;
  question: string;
  context?: string;
  answer_format?: string;
  answer_type?: string;
  answer_options?: string[];
  coloring_enabled?: boolean;
  variant_colors?: Record<string, string>;
  data?: {
    frontend?: {
      css?: {
        width?: number;
        fixed?: boolean;
        filled?: boolean;
        inversion?: boolean;
      };
    };
  };
}

interface QuestionsTabProps {
  // Состояния для аудио
  selectedAudioFile: File | null;
  selectedAudioFileId: string | null;
  selectedAudioFileUrl: string | null;
  selectedTranscriptId: string | null;
  setSelectedAudioFile: React.Dispatch<React.SetStateAction<File | null>>;
  setSelectedAudioFileId: React.Dispatch<React.SetStateAction<string | null>>;
  setSelectedAudioFileUrl: React.Dispatch<React.SetStateAction<string | null>>;
  setSelectedTranscriptId: React.Dispatch<React.SetStateAction<string | null>>;

  // Состояния для анализа
  isAnalyzing: boolean;
  isPollingAnalysis: boolean;
  analysisResults: CallAnalysisResult[];
  setAnalysisResults: React.Dispatch<React.SetStateAction<CallAnalysisResult[]>>;

  // Состояния для таблицы
  isTableFilled: boolean;
  setIsTableFilled: React.Dispatch<React.SetStateAction<boolean>>;
  showArchived: boolean;
  setShowArchived: React.Dispatch<React.SetStateAction<boolean>>;

  // Состояния для пагинации
  currentPage: number;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  limit: number;
  setLimit: React.Dispatch<React.SetStateAction<number>>;
  totalPages: number;
  setTotalPages: React.Dispatch<React.SetStateAction<number>>;
  totalCount: number;
  setTotalCount: React.Dispatch<React.SetStateAction<number>>;

  // Состояния для загрузки
  isLoadingExistingTasks: boolean;
  setIsLoadingExistingTasks: React.Dispatch<React.SetStateAction<boolean>>;
  existingTasksError: string | null;
  setExistingTasksError: React.Dispatch<React.SetStateAction<string | null>>;

  // Состояния для вопросов
  questions: Question[];
  setQuestions: React.Dispatch<React.SetStateAction<Question[]>>;

  // Состояния для модальных окон
  isAudioModalOpen: boolean;
  setIsAudioModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isColumnModalOpen: boolean;
  setIsColumnModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isEditModalOpen: boolean;
  setIsEditModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  editingQuestion: Question | null;
  setEditingQuestion: React.Dispatch<React.SetStateAction<Question | null>>;

  // Состояния для меню колонок
  columnMenuOpen: number | null;
  setColumnMenuOpen: (index: number | null) => void;

  // Данные отчета
  reportData: {
    id: number;
    mode_id?: number;
  } | null;

  // Контекст отчета
  context?: string;
  onUpdateContext?: (context: string) => void;

  // Функции
  handleAnalyzeCall: () => void;
  handleOpenAudioModal: () => void;
  handleCloseAudioModal: () => void;
  handleConfirmAudio: (data: {
    type: "file" | "transcript";
    value: File | string;
    uploadedFileId?: string;
    uploadedFileUrl?: string;
  }) => void;
  handleOpenColumnModal: () => void;
  handleCloseColumnModal: () => void;
  handleCreateColumn: (data: any) => void;
  handleDeleteColumn: (index: number) => void;
  handleEditColumn: (index: number) => void;
  handleUpdateColumn: (data: any) => void;
  handleCancelColumnEdit: () => void;
  handleShowArchivedChange: (checked: boolean) => void;
  handlePageChange: (page: number) => void;
  handlePreviousPage: () => void;
  handleNextPage: () => void;
  handleLimitChange: (newLimit: number) => void;
  handleArchiveTask: (
    taskId: number,
    newArchivedStatus: boolean
  ) => Promise<boolean>;
  getExistingIndexes: () => number[];
  getTextColor: (backgroundColor: string) => string;
  showToast: (message: string) => void;
  fetchExistingTasks: (reportId: string) => Promise<void>;
}

const QuestionsTab: React.FC<QuestionsTabProps> = ({
  // Аудио состояния
  selectedAudioFile,
  selectedAudioFileId,
  selectedAudioFileUrl,
  selectedTranscriptId,
  
  // Анализ состояния
  isAnalyzing,
  isPollingAnalysis,
  analysisResults,
  
  showArchived,
  
  // Пагинация состояния
  currentPage,
  limit,
  totalPages,
  totalCount,
  
  // Загрузка состояния
  isLoadingExistingTasks,
  
  
  // Модальные окна состояние
  isAudioModalOpen,
  isColumnModalOpen,
  isEditModalOpen,
  editingQuestion,
  
  // Меню колонок состояние
  columnMenuOpen,
  setColumnMenuOpen,

  // Данные отчета
  reportData,

  // Контекст отчета
  context,
  onUpdateContext,

  // Функции
  handleAnalyzeCall,
  handleOpenAudioModal,
  handleCloseAudioModal,
  handleConfirmAudio,
  handleCloseColumnModal,
  handleCreateColumn,
  handleUpdateColumn,
  handleCancelColumnEdit,
  handleShowArchivedChange,
  handlePageChange,
  handlePreviousPage,
  handleNextPage,
  handleLimitChange,
  handleArchiveTask,
  getExistingIndexes,
}) => {
  // Refs
  const audioButtonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Состояние для модального окна редактирования контекста
  const [isContextModalOpen, setIsContextModalOpen] = useState<boolean>(false);
  const [editingContext, setEditingContext] = useState<string>("");

  // Обработчики для модального окна контекста
  const handleOpenContextModal = () => {
    setEditingContext(context || "");
    setIsContextModalOpen(true);
  };

  const handleCloseContextModal = () => {
    setIsContextModalOpen(false);
    setEditingContext("");
  };

  const handleSaveContext = () => {
    if (onUpdateContext) {
      onUpdateContext(editingContext);
    }
    setIsContextModalOpen(false);
  };

  // Функция для форматирования названия файла
  const formatFileName = (fileName: string, maxLength: number = 20) => {
    if (fileName.length <= maxLength) {
      return fileName;
    }

    const extension = fileName.split(".").pop() || "";
    const nameWithoutExtension = fileName.substring(
      0,
      fileName.lastIndexOf(".")
    );

    const maxNameLength = maxLength - extension.length - 4; // 4 символа для "..." и точки
    const halfLength = Math.floor(maxNameLength / 2);

    return `${nameWithoutExtension.substring(
      0,
      halfLength
    )}...${nameWithoutExtension.substring(
      nameWithoutExtension.length - halfLength
    )}.${extension}`;
  };

  // Закрытие dropdown меню колонки при клике вне его области
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        columnMenuOpen !== null &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setColumnMenuOpen(null);
      }
    };

    if (columnMenuOpen !== null) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [columnMenuOpen, setColumnMenuOpen]);


  return (
    <div className="h-full flex flex-col">
      {/* Шапка с переключателем */}
      <div className="p-[10px] mb-[10px] flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-[12px]">
            {/* Контейнер с контекстом отчета */}
            <div className="w-[450px] flex items-center gap-[8px] pl-[10px] py-[15px] bg-[#F6F6F6] rounded-[8px] border border-[#0177FB]">
              <span 
                className="font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#415170] truncate flex-1"
                title={context || "Контекст не задан"}
              >
                {context || "Контекст не задан"}
              </span>
              <button
                onClick={handleOpenContextModal}
                className="flex-shrink-0 px-[8px] py-[4px] bg-[#EFF6FF] text-[#0177FB] rounded-[6px] hover:bg-[#D9E7FF] transition-colors font-['Montserrat'] font-medium text-[11px] leading-[100%]"
              >
                Изм
              </button>
            </div>

            {/* Кнопка "Выбрать аудио" */}
            <div className="relative">
              <button
                onClick={handleOpenAudioModal}
                ref={audioButtonRef}
                className="flex items-center gap-[6px] px-[12px] py-[9px] bg-[#EFF6FF] text-[#415170] rounded-[8px] hover:bg-[#D9E7FF] transition-colors max-w-[200px]"
              >
                <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%] truncate">
                  {selectedAudioFile
                    ? formatFileName(selectedAudioFile.name, 25)
                    : selectedTranscriptId
                    ? `Транскрипт: ${selectedTranscriptId}`
                    : "Выбрать аудио"}
                </span>
                <img
                  src={arrowDownIcon}
                  alt="Record"
                  className="w-[20px] h-[20px] flex-shrink-0"
                />
              </button>

              {/* Модальное окно выбора аудио */}
              <AudioSelectionModal
                isOpen={isAudioModalOpen}
                onClose={handleCloseAudioModal}
                onConfirm={handleConfirmAudio}
                anchorElement={audioButtonRef.current}
                initialSelectedFile={selectedAudioFile}
                initialUploadedFileId={selectedAudioFileId}
                initialUploadedFileUrl={selectedAudioFileUrl}
              />
            </div>

            {/* Кнопка "Анализировать" с иконкой Record */}
            <button
              onClick={handleAnalyzeCall}
              disabled={
                (!selectedAudioFileUrl && !selectedTranscriptId) ||
                isAnalyzing ||
                isPollingAnalysis
              }
              className={`flex items-center gap-[6px] px-[12px] py-[9px] rounded-[8px] transition-colors ${
                (!selectedAudioFileUrl && !selectedTranscriptId) ||
                isAnalyzing ||
                isPollingAnalysis
                  ? "bg-[#E0E0E0] text-[#BCBCBC] cursor-not-allowed"
                  : "bg-[#0177FB] text-white hover:bg-[#0159C7]"
              }`}
            >
              {isAnalyzing || isPollingAnalysis ? (
                <svg
                  className="animate-spin h-5 w-5"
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
              ) : (
                <img
                  src={recordIcon}
                  alt="Record"
                  className="w-[20px] h-[20px]"
                />
              )}
              <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%]">
                {isPollingAnalysis
                  ? "Идет анализ..."
                  : isAnalyzing
                  ? "Запуск анализа..."
                  : "Анализировать"}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-[16px]">
            {/* Чекбокс "Показывать архивированные" */}
            <div className="flex items-center gap-[8px]">
              <label className="flex items-center gap-[6px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showArchived}
                  onChange={(e) => handleShowArchivedChange(e.target.checked)}
                  className="w-[14px] h-[14px] accent-[#0177FB] cursor-pointer"
                />
                <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#67758F]">
                  Показать архивированные
                </span>
              </label>
            </div>

            {/* Разделитель */}
            <div className="w-[1px] h-[16px] bg-[#E0E0E0]"></div>
          </div>
        </div>
      </div>

      {/* Контент таблицы */}
      <div className="flex-1 flex flex-col overflow-hidden min-h-0">
        {isLoadingExistingTasks ? (
          <div className="flex justify-center items-center h-[200px]">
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
                Загрузка существующих звонков...
              </span>
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col">
            <div className="flex-1 overflow-hidden">
              <CallTable
                showAddColumnButtons={true}
                hideHeader={true}
                hideEmptyState={true}
                analysisResults={analysisResults}
                reportId={reportData?.id}
                selectedReportId={reportData?.id}
                limit={limit}
                onLimitChange={handleLimitChange}
                currentPage={currentPage}
                totalPages={totalPages}
                totalCount={totalCount}
                onPageChange={handlePageChange}
                onPreviousPage={handlePreviousPage}
                onNextPage={handleNextPage}
                onArchiveTask={handleArchiveTask}
                isLoading={isLoadingExistingTasks}
              />
            </div>
          </div>
        )}
      </div>

      {/* Панели создания и редактирования колонок */}
      <CreateColumnPanel
        isOpen={isColumnModalOpen}
        onClose={handleCloseColumnModal}
        onConfirm={handleCreateColumn}
        existingIndexes={getExistingIndexes()}
        reportId={reportData?.id}
      />

      {/* Панель редактирования колонки */}
      {editingQuestion && (
        <CreateColumnPanel
          isOpen={isEditModalOpen}
          onClose={handleCancelColumnEdit}
          onConfirm={handleUpdateColumn}
          existingIndexes={getExistingIndexes().filter(
            (idx) => idx !== editingQuestion.index
          )}
          editingData={editingQuestion}
          reportId={reportData?.id}
        />
      )}

      {/* Модальное окно редактирования контекста */}
      {isContextModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-[10px] w-[500px] max-h-[80vh] overflow-hidden flex flex-col">
            {/* Заголовок */}
            <div className="px-[20px] py-[12px] border-b border-[#EBEDF1] flex items-center justify-between">
              <h3 className="font-['Montserrat'] font-semibold text-[16px] leading-[100%] text-[#415170]">
                Редактирование контекста
              </h3>
              <button
                onClick={handleCloseContextModal}
                className="w-[24px] h-[24px] flex items-center justify-center hover:bg-[#F6F6F6] rounded-[4px] transition-colors"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M13 1L1 13M1 1L13 13"
                    stroke="#67758F"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            {/* Содержимое */}
            <div className="flex-1 overflow-y-auto p-[20px]">
              <textarea
                value={editingContext}
                onChange={(e) => setEditingContext(e.target.value)}
                placeholder="Введите контекст отчета"
                rows={8}
                className="w-full px-[12px] py-[12px] rounded-[8px] bg-[#F6F6F6] text-[#415170] placeholder-[#BCBCBC] font-['Montserrat'] text-[14px] leading-[140%] focus:border-[#0177FB] focus:outline-none transition-colors resize-y border border-transparent focus:border-[#0177FB]"
              />
            </div>

            {/* Кнопки */}
            <div className="px-[20px] py-[12px] border-t border-[#EBEDF1] flex justify-end gap-[12px]">
              <button
                onClick={handleCloseContextModal}
                className="px-[16px] py-[8px] bg-[#EFF6FF] text-[#415170] font-['Montserrat'] font-medium text-[12px] leading-[100%] rounded-[6px] hover:bg-[#D9E7FF] transition-colors"
              >
                Отмена
              </button>
              <button
                onClick={handleSaveContext}
                className="px-[16px] py-[8px] bg-[#0177FB] text-white font-['Montserrat'] font-medium text-[12px] leading-[100%] rounded-[6px] hover:bg-[#0159C7] transition-colors"
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionsTab;