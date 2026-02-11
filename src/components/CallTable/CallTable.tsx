import React, { useRef, useEffect, useState, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import plusIcon from "../../assets/icons/plus.svg";
import recoveryIcon from "../../assets/icons/recovery.svg";
import blueArrowIcon from "../../assets/icons/blue-arrow.svg";
import arrowIcon from "../../assets/icons/arrow.svg";
import transcriptionIcon from "../../assets/icons/transcription.svg";
import dragIcon from "../../assets/drag.svg";
import dotsIcon from "../../assets/icons/dots.svg";
import CreateColumnPanel from "../CreateColumnPanel";
import FilterPanel from "../FilterPanel";
import TranscriptionModal from "../TranscriptionModal";
import ReportSelector from "../ReportSelector";
import CreateSummarizationModal from "../summarization/CreateSummarizationModal";
import { getFromApi, patchToApi } from "../../services/apiClient";
import { logger } from "../../utils/logger";
import { limits } from "../../config/limits";
import { useAuth } from "../../utils/AuthContext";
import "./CallTable.css";
import {
  DndContext,
  closestCenter,
  DragOverlay,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// Импорты из модульной структуры CallTable
import {
  Toast,
  TaskActionsModal,
  ColumnContextMenu,
  TableHeader,
  TableHeaderComponent,
  PaginationButton,
} from "./ui";
import {
  AnswerVariant,
  PercentageValue,
  NumberValue,
  SaleChance,
  LinkValue,
  DurationCell,
  DateTimeCell,
} from "./cells";
import {
  isEmptyValue,
  normalizeAnswerFormat,
  processAnswerValue,
  isPercentageValue,
  isLinkValue,
  extractNumberRange,
  getCellGradientStyle,
  getPercentageCellGradientStyle,
} from "./utils";
import { useTableScroll, useColumnResize, useTableSearch, useTableDragDrop, useModalState } from "./hooks";
import {
  fetchModeQuestions,
  fetchModeAnswersForTasks,
  updateQuestionIndex as updateQuestionIndexApi,
  createQuestion as createQuestionApi,
  updateQuestion as updateQuestionApi,
} from "./services";
import type {
  CallAnalysisResult,
  ReportItem,
  ModeQuestion,
  ModeAnswer,
  TableRowData,
  ColumnOrder,
  CallTableProps,
} from "./types";

// Базовые встроенные стили для гарантии отображения
const styles = {
  container: {
    height: "100%",
    display: "flex",
    flexDirection: "column" as const,
    padding: "10px 0px 0 10px",
    overflow: "hidden",
  },
  tableWrapper: {
    overflowY: "auto" as const,
    overflowX: "auto" as const,
    borderRadius: "6px 6px 0 0",
    backgroundColor: "transparent",
    boxShadow: "none",
    flex: 1, // Занимает все доступное пространство
    minHeight: 0, // Позволяет flex-элементу сжиматься
  },
  table: {
    width: "auto",
    minWidth: "max-content",
    borderCollapse: "collapse" as const,
    border: "none",
    borderSpacing: 0,
    tableLayout: "fixed" as const,
  },
  th: {
    position: "sticky" as const,
    top: 0,
    zIndex: 10,
  },
  firstCol: {
    position: "sticky" as const,
    left: 0,
    zIndex: 5,
    width: "58px",
    minWidth: "58px",
    maxWidth: "58px",
  },
  footer: {
    zIndex: 40,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    height: "42px",
    borderTop: "1px solid #EBEDF1",
    backgroundColor: "white",
  },
  scrollbar: {
    height: "5px",
    backgroundColor: "#E0E0E0",
    borderRadius: "2.5px",
    position: "relative" as const,
    marginLeft: "10px",
    flex: 1,
  },
  scrollThumb: {
    position: "absolute" as const,
    height: "100%",
    backgroundColor: "#0177FB",
    borderRadius: "2.5px",
    cursor: "pointer",
  },
  divider: {
    width: "2px",
    height: "22px",
    backgroundColor: "#F6F6F6",
    margin: "0 10px",
  },
  explanationColumn: {
    width: "220px",
    minWidth: "220px",
    maxWidth: "220px",
    wordWrap: "break-word" as const,
  },
  dateColumn: {
    width: "160px",
    minWidth: "160px",
    maxWidth: "160px",
    wordWrap: "break-word" as const,
  },
  durationColumn: {
    width: "160px",
    minWidth: "160px",
    maxWidth: "160px",
    wordWrap: "break-word" as const,
  },
  crmColumn: {
    width: "180px",
    minWidth: "180px",
    maxWidth: "180px",
    wordWrap: "break-word" as const,
  },
  saleChanceColumn: {
    width: "180px",
    minWidth: "180px",
    maxWidth: "180px",
    wordWrap: "break-word" as const,
  },
  ratingColumn: {
    width: "80px",
    minWidth: "80px",
    maxWidth: "80px",
    wordWrap: "break-word" as const,
  },
};

// Компонент кнопки пагинации
// PaginationButton и ColumnOrder уже импортированы из ./CallTable

// Компонент сортируемого заголовка таблицы
const SortableTableHeader = ({
  column,
  hoveredColumnId,
  setHoveredColumnId,
  updateDragIconPosition,
  onColumnDotsClick,
  handleColumnHeaderMouseLeave,
  hoveredResizeColumn,
  resizeZoneActiveOnColumn,
  handleResizeStart,
  isResizing,
  resizeLinePosition,
  resizeColumnId,
  resizeVisualColumnId,
}: {
  column: ColumnOrder;
  hoveredColumnId: string | null;
  setHoveredColumnId: (id: string | null) => void;
  updateDragIconPosition: (
    element: HTMLElement | null,
    columnId: string | null
  ) => void;
  onColumnDotsClick?: (columnId: string, event?: React.MouseEvent) => void;
  handleColumnHeaderMouseLeave?: () => void;
  hoveredResizeColumn?: string | null;
  resizeZoneActiveOnColumn?: string | null;
  handleResizeStart?: (
    event: React.MouseEvent,
    columnId: string,
    fromLeftEdge?: boolean
  ) => void;
  isResizing?: boolean;
  resizeLinePosition?: { x: number; columnId: string | null };
  resizeColumnId?: string | null;
  resizeVisualColumnId?: string | null;
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useSortable({ id: column.id });

  // При ресайзе показываем hover на:
  // - resizeVisualColumnId (колонка Б) — если resize через левый край Б
  // - resizeColumnId (колонка А) — если resize через правый край А
  const isVisualColumnDuringResize = isResizing && (
    resizeVisualColumnId !== null
      ? resizeVisualColumnId === column.id  // Через левый край — hover на Б
      : resizeColumnId === column.id         // Через правый край — hover на А
  );
  // Во время resize игнорируем hoveredColumnId — показываем hover только через resize логику
  const isHovered = (!isResizing && hoveredColumnId === column.id) || isVisualColumnDuringResize;
  const isResizeHovered = hoveredResizeColumn === column.id;
  const isResizeZoneActive = resizeZoneActiveOnColumn === column.id;
  const isCurrentlyResizing = isResizing && resizeColumnId === column.id;

  // Определяем, нужно ли показывать полоску ресайза
  const shouldShowResizeLine =
    (isResizeHovered || isCurrentlyResizing) &&
    resizeLinePosition?.columnId === column.id;

  // Определяем класс курсора (когда мышь в зоне resize на этой колонке)
  const getCursorClass = () => {
    if (isResizeZoneActive) {
      return "resize-cursor-right";
    }
    return "";
  };

  // Состояние для позиции TH элемента
  const [thTop, setThTop] = useState<number>(0);
  const [thLeft, setThLeft] = useState<number>(0);
  const [thWidth, setThWidth] = useState<number>(0);
  const [thHeight, setThHeight] = useState<number>(0);
  const [columnHeight, setColumnHeight] = useState<number>(0);
  const thElementRef = useRef<HTMLTableCellElement | null>(null);

  // Функция для вычисления высоты колонки (th + все соответствующие td в tbody, но не включая пагинацию)
  const calculateColumnHeight = useCallback(() => {
    if (thElementRef.current) {
      // Находим table элемент, поднимаясь вверх по DOM
      let tableElement: HTMLElement | null = thElementRef.current;
      while (tableElement && tableElement.tagName !== 'TABLE') {
        tableElement = tableElement.parentElement;
      }
      
      if (!tableElement) {
        // Fallback: используем только высоту th
        const thRect = thElementRef.current.getBoundingClientRect();
        setColumnHeight(thRect.height);
        return;
      }
      
      // Находим tbody
      const tbody = tableElement.querySelector('tbody');
      
      const thRect = thElementRef.current.getBoundingClientRect();
      
      if (!tbody) {
        // Если нет tbody, используем только высоту th
        setColumnHeight(thRect.height);
        return;
      }
      
      // Вычисляем высоту от верха th до низа tbody
      const tbodyRect = tbody.getBoundingClientRect();
      
      // Высота = расстояние от верха th до низа tbody
      // Если tbody пустой, используем только высоту th
      const tbodyBottom = tbodyRect.bottom;
      const thTop = thRect.top;
      
      // Высота колонки = расстояние от верха th до низа tbody (или до низа последней ячейки, если она ниже)
      let totalHeight = Math.max(thRect.height, tbodyBottom - thTop);
      
      // Проверяем, есть ли ячейки в tbody для этой колонки
      const cells = tbody.querySelectorAll(
        `td[data-column-id="${column.id}"]`
      );
      
      if (cells.length === 0) {
        // Если нет ячеек, используем только высоту th
        totalHeight = thRect.height;
      } else {
        // Находим последнюю ячейку и проверяем её нижнюю границу
        const lastCell = cells[cells.length - 1] as HTMLElement;
        if (lastCell) {
          const lastCellRect = lastCell.getBoundingClientRect();
          const lastCellBottom = lastCellRect.bottom;
          // Высота = от верха th до низа последней ячейки
          totalHeight = Math.max(thRect.height, lastCellBottom - thTop);
        }
      }
      
      setColumnHeight(totalHeight);
    }
  }, [column.id]);

  // Функция для обновления позиции TH
  const updateThTop = useCallback(() => {
    if (thElementRef.current) {
      const rect = thElementRef.current.getBoundingClientRect();
      setThTop(rect.top);
      setThLeft(rect.left);
      setThWidth(rect.width);
      setThHeight(rect.height);
      calculateColumnHeight();
    }
  }, [calculateColumnHeight]);

  // Обновляем позицию TH при изменении или при показе полоски
  useEffect(() => {
    if (shouldShowResizeLine) {
      updateThTop();
      // Вычисляем высоту колонки для линии ресайза
      const timeoutId = setTimeout(() => {
        calculateColumnHeight();
      }, 10);
      
      // Обновляем позицию и высоту при скролле и изменении размера окна
      const handleScroll = () => {
        updateThTop();
        calculateColumnHeight();
      };
      const handleResize = () => {
        updateThTop();
        calculateColumnHeight();
      };
      
      window.addEventListener('scroll', handleScroll, true);
      window.addEventListener('resize', handleResize);
      
      return () => {
        clearTimeout(timeoutId);
        window.removeEventListener('scroll', handleScroll, true);
        window.removeEventListener('resize', handleResize);
      };
    }
  }, [shouldShowResizeLine, resizeLinePosition, updateThTop, calculateColumnHeight]);

  // Обновляем позицию ховера для визуальной колонки во время ресайза через левый край
  useEffect(() => {
    if (isVisualColumnDuringResize) {
      // Обновляем позицию сразу и на каждый кадр анимации пока идёт ресайз
      const updatePosition = () => {
        updateThTop();
      };

      updatePosition();

      // Используем RAF для плавного обновления позиции во время ресайза
      let rafId: number;
      const loop = () => {
        updatePosition();
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);

      return () => {
        cancelAnimationFrame(rafId);
      };
    }
  }, [isVisualColumnDuringResize, updateThTop]);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: transform ? "transform 0.2s ease-out" : undefined,
    ...column.width,
    zIndex: isDragging ? 999 : "auto",
    overflow: "visible" as const,
    opacity: isDragging ? 0 : 1, // Полностью скрываем исходную колонку при перетаскивании
  };

  // Комбинируем ref для sortable и наш ref
  const combinedRef = useCallback((node: HTMLTableCellElement | null) => {
    setNodeRef(node);
    thElementRef.current = node;
    if (node) {
      const rect = node.getBoundingClientRect();
      setThTop(rect.top);
      setThLeft(rect.left);
      setThWidth(rect.width);
      setThHeight(rect.height);
      // Вычисляем высоту таблицы с небольшой задержкой для корректного рендеринга
      setTimeout(() => {
        calculateColumnHeight();
      }, 0);
    }
  }, [setNodeRef, calculateColumnHeight]);

  // Обновляем размеры при изменении hover состояния и при скролле
  useEffect(() => {
    if (isHovered) {
      updateThTop();
      // Также обновляем высоту при hover с небольшой задержкой для корректного рендеринга
      const timeoutId = setTimeout(() => {
        calculateColumnHeight();
      }, 10);
      
      // Обновляем позицию и высоту при скролле
      const handleScroll = () => {
        updateThTop();
        calculateColumnHeight();
      };
      const handleResize = () => {
        updateThTop();
        calculateColumnHeight();
      };
      
      window.addEventListener('scroll', handleScroll, true);
      window.addEventListener('resize', handleResize);
      
      return () => {
        clearTimeout(timeoutId);
        window.removeEventListener('scroll', handleScroll, true);
        window.removeEventListener('resize', handleResize);
      };
    }
  }, [isHovered, updateThTop, calculateColumnHeight]);

  return (
    <th
      ref={combinedRef}
      data-column-id={column.id}
      style={style}
      className={`p-0 border-none align-top column-shadow-container ${
        isDragging ? "dragging" : ""
      } ${isHovered ? "column-hovered" : ""} ${getCursorClass()}`}
      {...(resizeZoneActiveOnColumn !== null ? {} : attributes)}
      onMouseEnter={(e) => {
        // Не переключаем ховер, если идёт ресайз любой колонки
        if (isResizing) {
          return;
        }
        setHoveredColumnId(column.id);
        if (!isDragging) {
          updateDragIconPosition(e.currentTarget, column.id);
        }
      }}
      onMouseLeave={() => {
        // Не сбрасываем ховер, если идёт ресайз любой колонки
        if (isResizing) {
          return;
        }
        setHoveredColumnId(null);
        updateDragIconPosition(null, null);
        handleColumnHeaderMouseLeave?.();
      }}
      onMouseMove={(e) => {
        // Resize логика обрабатывается глобально в handleHeaderRowMouseMove на <tr>
        // После resize обновляем hover и иконку (onMouseEnter не срабатывает если курсор уже над колонкой)
        if (!isResizing && !isDragging) {
          if (hoveredColumnId !== column.id) {
            setHoveredColumnId(column.id);
          }
          updateDragIconPosition(e.currentTarget, column.id);
        }
      }}
      onMouseDown={(e) => {
        // Проверяем, если мы в зоне resize (справа или слева), начинаем resize
        if (handleResizeStart && hoveredResizeColumn) {
          const rect = e.currentTarget.getBoundingClientRect();
          const mouseX = e.clientX;
          const RESIZE_ZONE = 10;
          const rightZone = rect.right - RESIZE_ZONE;
          const leftZone = rect.left + RESIZE_ZONE;

          // Правая зона — resize текущей колонки
          if (mouseX >= rightZone && hoveredResizeColumn === column.id) {
            e.preventDefault();
            e.stopPropagation();
            handleResizeStart(e, column.id);
            return;
          }

          // Левая зона — resize предыдущей колонки
          if (mouseX <= leftZone && hoveredResizeColumn !== column.id) {
            e.preventDefault();
            e.stopPropagation();
            handleResizeStart(e, hoveredResizeColumn, true); // fromLeftEdge = true
            return;
          }
        }
      }}
    >
      <div
        className="w-full h-full relative"
        style={{ overflow: 'visible' }}
        {...(resizeZoneActiveOnColumn !== null ? {} : listeners)}
      >
        <TableHeader
          title={column.title}
          showDots={column.id !== "col-rating"}
          isDraggable={true}
          isDragging={isDragging}
          onDotsClick={(e) => onColumnDotsClick?.(column.id, e)}
          columnWidth={
            parseInt(String(column.width.width || "220px").replace("px", "")) ||
            220
          }
        />
        
        {/* Контейнер с фоном и тенью при hover */}
        {isHovered && columnHeight > 0 && thLeft > 0 && thWidth > 0 && (
          <div
            style={{
              position: 'fixed',
              top: `${thTop}px`,
              left: `${thLeft}px`,
              width: `${thWidth}px`,
              height: `${columnHeight}px`,
              backgroundColor: '#0177FB0A',
              boxShadow: '0px 0px 4px 0px #0177FB33',
              pointerEvents: 'none',
              zIndex: 9, // Ниже чем th (zIndex: 10), но выше обычного контента
            }}
          />
        )}
        
        {/* Полоска ресайза с градиентом */}
        {shouldShowResizeLine && resizeLinePosition && (
          <div
            style={{
              position: 'fixed',
              left: `${resizeLinePosition.x}px`,
              top: `${thTop}px`,
              width: '1px',
              height: `${Math.min(columnHeight > 0 ? columnHeight : thHeight, 250)}px`,
              background: 'linear-gradient(to bottom, #0177FB 0%, #0177FB00 100%)',
              pointerEvents: 'none',
              zIndex: 1000,
            }}
          />
        )}
      </div>
    </th>
  );
};

// AddColumnButton и все интерфейсы (CallAnalysisResult, ReportItem, ModeQuestion, ModeAnswer, TableRowData)
// уже импортированы из ./CallTable
// API функции вынесены в ./services/tableDataService.ts

const CallTable: React.FC<CallTableProps> = ({
  showAddColumnButtons = false,
  hideHeader = false,
  hideEmptyState = false,
  analysisResults = [],
  reportId,
  limit = 20,
  onLimitChange,
  currentPage = 1,
  totalPages = 0,
  totalCount = 0,
  companyId,

  onPageChange,
  onPreviousPage,
  onNextPage,
  onArchiveTask,
  isLoading = false,
  reportName = "Отчет отдела продаж 2",
  selectedReportId,
  onReportSelect,
  showArchived = false,
  onColumnVisibilitySettingsChange,
  selectedViewId,
  onViewSelect,
  isMain = false,
  onRefreshData,
  onViewSaved,
  onViewSettingsLoaded,
  columnVisibilitySettings,
  onEditModeToggle,
  showEditButton = false,
  onBackClick,
  searchQuery = "",
  onSearchQueryChange,
  onFiltersUpdated,
  integrationServiceName,
  isSummarizationMode = false,
  batchQuestions,
  batchTableRows,
  initialViews,
  initialFilters,
  initialColumnDisplays,
}) => {
  const navigate = useNavigate();
  const { userData } = useAuth();

  // Функция для перехода на страницу отчетов
  const handleBackToReports = () => {
    navigate("/reports");
  };
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [toastVisible, setToastVisible] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>("");
  // Ref для сохранения позиции скролла при создании колонки
  const savedScrollPositionRef = useRef<number | null>(null);

  // Вычисляем offset на основе currentPage и limit
  const calculatedOffset = (currentPage - 1) * limit;

  // Состояние для отслеживания hover колонки
  const [hoveredColumnId, setHoveredColumnId] = useState<string | null>(null);

  // Состояние для позиции drag иконки
  const [dragIconPosition, setDragIconPosition] = useState<{
    x: number;
    y: number;
    visible: boolean;
  }>({ x: 0, y: 0, visible: false });

  // Функция для обновления позиции drag иконки
  const updateDragIconPosition = (
    element: HTMLElement | null,
    columnId: string | null
  ) => {
    if (!element || !columnId) {
      setDragIconPosition({ x: 0, y: 0, visible: false });
      return;
    }

    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top - 12; // Поднимаем на 12px выше заголовка

    setDragIconPosition({ x, y, visible: true });
  };

  // Добавляем состояние для отслеживания расширенных строк и выбранных ячеек
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
  const [selectedCell, setSelectedCell] = useState<{
    rowIndex: number;
    columnId: string;
  } | null>(null);

  // Состояние для активного выбранного вида
  const [activeViewId, setActiveViewId] = useState<number | null>(() => {
    // Инициализируем из пропса selectedViewId, если он есть
    return selectedViewId || null;
  });
  const [isCurrentViewPlus, setIsCurrentViewPlus] = useState<boolean>(() => {
    // Если есть selectedViewId в пропсах, то это не "Текущий +"
    return !selectedViewId;
  });

  // Состояния для работы с вопросами и ответами
  const [modeQuestions, setModeQuestions] = useState<ModeQuestion[]>([]);
  const [tableRowsData, setTableRowsData] = useState<TableRowData[]>([]);
  const [isLoadingModeData, setIsLoadingModeData] = useState(false);
  const [, setCurrentTaskIds] = useState<number[]>([]);
  // Локальная копия analysisResults для обновления
  const [localAnalysisResults, setLocalAnalysisResults] =
    useState<CallAnalysisResult[]>(analysisResults);

  // Состояния для списка репортов
  const [userReports, setUserReports] = useState<ReportItem[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(false);
  const [reportsError, setReportsError] = useState<string | null>(null);

  // Состояние для отслеживания видимости колонок
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >({});

  // Ref для отслеживания процесса перемещения колонок (чтобы предотвратить перезапись настроек видимости)
  const isReorderingColumnsRef = useRef(false);

  // Ref для отслеживания активного drag & drop (для отключения resize во время перетаскивания)
  const isDraggingRef = useRef(false);

  // Подсчет количества AI колонок (calc_type === "ai")
  const aiQuestionsCount = useMemo(() => {
    return modeQuestions.filter(q => q.calc_type === "ai").length;
  }, [modeQuestions]);

  // Проверка, превышен ли лимит на количество вопросов
  // Ограничения применяются только для пользователей с is_admin=false
  const isQuestionsLimitExceeded = useMemo(() => {
    // Если пользователь админ, ограничения не применяются
    if (userData?.is_admin === true) {
      return false;
    }
    return aiQuestionsCount >= limits.maxQuestionsCount;
  }, [aiQuestionsCount, userData?.is_admin]);

  // Хук для горизонтального скролла
  const {
    scrollThumbWidth,
    scrollThumbLeft,
    showScrollbar,
    isDraggingScrollbar,
    scrollbarRef,
    scrollThumbRef,
    scrollbarWrapperRef,
    handleScrollbarClick,
    handleScrollbarMouseDown,
    handleScrollThumbMouseDown,
    handleKeyDown,
    updateScrollThumb,
  } = useTableScroll({
    scrollContainerRef,
    columnsCount: modeQuestions.length,
    onScroll: () => {
      if (dragIconPosition.visible) {
        setDragIconPosition({ x: 0, y: 0, visible: false });
      }
    },
  });

  // Обновление скроллбара при загрузке данных таблицы
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      updateScrollThumb();
    }, 100);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [tableRowsData, modeQuestions, isLoadingModeData, analysisResults, reportId, showArchived, updateScrollThumb]);

  // Поиск по таблице (вынесен в хук)
  const {
    searchResults,
    debouncedSearchQuery,
    selectedSearchResult,
    scrollToCell,
    isCellHighlighted,
    isCellSelectedFromPanel,
  } = useTableSearch({
    searchQuery,
    tableRowsData,
    localAnalysisResults,
    modeQuestions,
    scrollContainerRef,
  });

  // Управление всеми модальными окнами (вынесен в хук)
  const modalState = useModalState();

  // Синхронизация activeViewId с пропсом selectedViewId
  useEffect(() => {
    if (selectedViewId !== undefined && selectedViewId !== activeViewId) {
      setActiveViewId(selectedViewId);
      setIsCurrentViewPlus(!selectedViewId);
    }
  }, [selectedViewId]); // Убрали activeViewId из зависимостей для предотвращения циклов

  // Функция для применения настроек видимости колонок из FilterPanel
  const applyColumnVisibilitySettings = useCallback(
    (settings: Record<string, boolean> | any[]) => {
      // Не применяем настройки, если мы находимся в процессе перемещения колонок
      if (isReorderingColumnsRef.current) {
        return;
      }

      // Если переданы columnDisplays (массив), преобразуем их в объект видимости
      if (Array.isArray(settings)) {
        const columnDisplays = settings;

        const newVisibility: Record<string, boolean> = {};

        modeQuestions.forEach((question) => {
          const columnId = `col-question-${question.id}`;
          const columnDisplay = columnDisplays.find(
            (display: any) => display.mode_question_id === question.id
          );

          // Если настройка найдена, используем её, иначе показываем колонку (по умолчанию)
          newVisibility[columnId] = columnDisplay ? columnDisplay.is_on : true;
        });
        // Применяем настройки к состоянию таблицы
        setColumnVisibility(newVisibility);
      } else {
        setColumnVisibility(settings);

        // Принудительно применяем настройки еще раз через небольшую задержку
        setTimeout(() => {
          // Проверяем флаг еще раз перед применением
          if (!isReorderingColumnsRef.current) {
            setColumnVisibility((prev) => ({ ...prev, ...settings }));
          }
        }, 50);
      }
    },
    [modeQuestions]
  );

  // useEffect для мониторинга изменений columnVisibility
  useEffect(() => {
    // Проверяем, что все колонки имеют корректные настройки
    if (modeQuestions && Object.keys(columnVisibility).length > 0) {
      const expectedColumns = modeQuestions.map((q) => `col-question-${q.id}`);
      const actualColumns = Object.keys(columnVisibility);

      const missingColumns = expectedColumns.filter(
        (col) => !actualColumns.includes(col)
      );
      if (missingColumns.length > 0) {
      }
    }
  }, [columnVisibility, modeQuestions]);

  // Состояние для хранения активных фильтров
  const [activeFilters, setActiveFilters] = useState<Array<{
    mode_question_id: number;
    operation: string;
    value: string;
  }>>([]);

  // Обработчик обновления фильтров из FilterPanel
  const handleFiltersUpdate = useCallback((validFilters: Array<{
    mode_question_id: number;
    operation: string;
    value: string;
  }>) => {
    setActiveFilters(validFilters);
    // Передаем фильтры дальше, если есть колбэк из родителя
    if (onFiltersUpdated) {
      onFiltersUpdated(validFilters);
    }
  }, [onFiltersUpdated]);

  const effectiveViewId =
    activeViewId !== null && activeViewId !== undefined
      ? activeViewId
      : selectedViewId ?? null;
  const datasetReportId = selectedReportId ?? reportId ?? null;
  // Саммаризация доступна если:
  // 1. Есть задачи (totalCount > 0) И
  // 2. (Есть выбранный вид (не "По умолчанию" и не "Новый вид") ИЛИ вид "По умолчанию" или "Новый вид")
  const isSummarizationAvailable =
    (totalCount ?? 0) > 0 &&
    ((Boolean(effectiveViewId) && !isCurrentViewPlus) || isCurrentViewPlus);

  // Состояния для создания колонки в контексте
  const [columnCreationContext, setColumnCreationContext] = useState<{
    targetColumnId: string | null;
    direction: "left" | "right" | null;
    targetIndex: number | null;
  }>({
    targetColumnId: null,
    direction: null,
    targetIndex: null,
  });



  // ... существующий код ...

  // Функция для загрузки и обработки данных вопросов
  const loadModeData = async (reportId: number) => {
    setIsLoadingModeData(true);
    try {
      // Если есть batch данные из ReportPage — используем их, иначе fallback на API
      const questions = (batchQuestions && isMain)
        ? batchQuestions
        : await fetchModeQuestions(reportId, isMain);

      // Сортируем вопросы по column_index (порядок колонок задается в админке)
      const sortedQuestions = questions.sort(
        (a, b) => a.column_index - b.column_index
      );

      // Сохраняем текущие настройки видимости перед обновлением modeQuestions
      const currentVisibility = { ...columnVisibility };
      const hasExistingVisibility = Object.keys(currentVisibility).length > 0;
      // Проверяем, выбран ли конкретный вид (не "Текущий +")
      const hasSelectedView = selectedViewId !== null && selectedViewId !== undefined && !isCurrentViewPlus;

      setModeQuestions(sortedQuestions);

      // Инициализируем видимость колонок:
      // 1. Если есть текущие настройки видимости, сохраняем их и добавляем новые колонки как видимые
      // 2. Если выбран конкретный вид (не "Текущий +"), не устанавливаем видимость - она будет применена через columnVisibilitySettings
      // 3. Если нет текущих настроек и не выбран вид, устанавливаем все колонки как видимые по умолчанию
      if (hasExistingVisibility) {
        // Сохраняем существующие настройки и добавляем новые колонки
        setColumnVisibility((prev) => {
          const newVisibility: Record<string, boolean> = { ...prev };
          
          // Для новых колонок, которых нет в текущих настройках, устанавливаем видимость по умолчанию
          sortedQuestions.forEach((question) => {
            const columnId = `col-question-${question.id}`;
            if (newVisibility[columnId] === undefined) {
              newVisibility[columnId] = true; // По умолчанию видимы
            }
          });
          
          return newVisibility;
        });
      } else if (!hasSelectedView && !columnVisibilitySettings) {
        // Если нет текущих настроек, не выбран вид и нет columnVisibilitySettings, устанавливаем все видимыми
        const initialVisibility: Record<string, boolean> = {};
        sortedQuestions.forEach((question) => {
          initialVisibility[`col-question-${question.id}`] = true;
        });
        setColumnVisibility(initialVisibility);
      }
      // Если выбран конкретный вид или есть columnVisibilitySettings, ничего не делаем -
      // настройки будут применены через useEffect после загрузки modeQuestions

      // НЕ загружаем ответы здесь - это делается в updateTaskIdsAndLoadAnswers
      // чтобы строго сохранить порядок задач из analysisResults
    } catch (error) {
      setToastMessage("Ошибка при загрузке данных таблицы");
      setToastVisible(true);
    } finally {
      setIsLoadingModeData(false);
    }
  };

  // Обновление вопросов из API без toggle isLoadingModeData
  // Используется после create/edit/delete колонки вместо loadModeData,
  // чтобы: 1) не unmount'ить контейнер таблицы (scroll reset)
  //        2) не использовать stale batchQuestions в view mode
  const refreshModeQuestionsFromApi = async (rid: number) => {
    const questions = await fetchModeQuestions(rid, isMain);
    const sortedQuestions = questions.sort(
      (a: ModeQuestion, b: ModeQuestion) => a.column_index - b.column_index
    );
    setModeQuestions(sortedQuestions);
    setColumnVisibility(prev => {
      const updated = { ...prev };
      // Новые колонки — видимы по умолчанию
      sortedQuestions.forEach((q: ModeQuestion) => {
        const colId = `col-question-${q.id}`;
        if (updated[colId] === undefined) {
          updated[colId] = true;
        }
      });
      return updated;
    });
  };

  // Обработчик изменений порядка колонок (оптимизированный - без запроса к API)
  const handleColumnOrderChanged = useCallback((newQuestionIds: number[]) => {
    // Устанавливаем флаг, что мы находимся в процессе изменения порядка колонок
    isReorderingColumnsRef.current = true;

    // ЛОГИРОВАНИЕ: Только для нового вида
    if (isCurrentViewPlus) {
    }
    
    // Сохраняем текущие настройки видимости перед обновлением modeQuestions
    // чтобы они не потерялись при обновлении
    const currentVisibility = columnVisibility;
    
    // Обновляем modeQuestions с новыми индексами без запроса к API
    setModeQuestions((prevQuestions) => {
      // Создаем маппинг questionId -> новый индекс
      const newIndexMap = new Map<number, number>();
      newQuestionIds.forEach((questionId, index) => {
        newIndexMap.set(questionId, index + 1); // column_index начинается с 1
      });
      
      // Обновляем вопросы с новыми индексами и сохраняем порядок
      const updatedQuestions = newQuestionIds
        .map((questionId) => {
          const question = prevQuestions.find((q) => q.id === questionId);
          if (!question) return null;
          
          const newIndex = newIndexMap.get(questionId) || question.column_index;
          return {
            ...question,
            column_index: newIndex,
          };
        })
        .filter((q): q is ModeQuestion => q !== null);
      
      // Добавляем вопросы, которых нет в новом порядке (на случай, если они были скрыты)
      const remainingQuestions = prevQuestions.filter(
        (q) => !newQuestionIds.includes(q.id)
      );
      
      return [...updatedQuestions, ...remainingQuestions];
    });
    
    // Восстанавливаем настройки видимости после обновления modeQuestions
    // чтобы они не потерялись при изменении порядка
    if (Object.keys(currentVisibility).length > 0) {
      // Используем setTimeout, чтобы гарантировать, что modeQuestions обновился
      setTimeout(() => {
        setColumnVisibility((prev) => {
          // Сохраняем существующие настройки видимости
          const preservedVisibility = { ...prev };
          // Обновляем только для колонок, которые есть в новом порядке
          newQuestionIds.forEach((questionId) => {
            const columnId = `col-question-${questionId}`;
            if (currentVisibility[columnId] !== undefined) {
              preservedVisibility[columnId] = currentVisibility[columnId];
            }
          });
          // ЛОГИРОВАНИЕ: Только для нового вида
          if (isCurrentViewPlus) {
            // Restore visibility
          }
          return preservedVisibility;
        });

        // Сбрасываем флаг после восстановления настроек видимости
        setTimeout(() => {
          isReorderingColumnsRef.current = false;
        }, 100);
      }, 50);
    }
  }, [columnVisibility, isCurrentViewPlus]);

  // Обработчик изменений фильтров и порядка колонок (fallback)
  const handleFiltersChanged = useCallback(() => {
    // Обновляем задачи через родительский компонент
    if (onRefreshData) {
      onRefreshData();
    }
    
    // Перезагружаем вопросы для обновления порядка колонок (только если нет оптимизированного колбэка)
    if (reportId) {
      loadModeData(reportId);
    }
  }, [onRefreshData, reportId, isMain]);

  // Функция для создания данных строк таблицы из ответов
  // ВАЖНО: Строго сохраняем порядок из переданных taskIds (который приходит из API /tasks)
  const createTableRowsData = (
    answers: ModeAnswer[],
    taskIds: number[]
  ): TableRowData[] => {
    // Группируем ответы по task_id
    const answersByTask = answers.reduce((acc, answer) => {
      if (!acc[answer.task_id]) {
        acc[answer.task_id] = {};
      }
      acc[answer.task_id][answer.question_id] = answer.answer_text;
      return acc;
    }, {} as Record<number, Record<number, string>>);

    // ВАЖНО: Используем ТОЛЬКО переданные taskIds в строгом порядке из API
    if (taskIds.length === 0) {
      return [];
    }

    // Создаем строки СТРОГО в порядке taskIds (который приходит из analysisResults)
    const result = taskIds.map((taskId) => {
      // Находим соответствующую задачу в localAnalysisResults для получения метаданных
      const task = localAnalysisResults?.find((task) => task.id === taskId);
      const isArchived = task?.is_archived || false;

      return {
        task_id: taskId,
        is_archived: isArchived,
        answers: answersByTask[taskId] || {}, // Если нет ответов для задачи, показываем пустые ячейки
        timestamp: task?.timestamp || "",
      };
    });

    // НЕ СОРТИРУЕМ! Возвращаем в том же порядке, что и taskIds
    return result;
  };

  // Утилиты для обработки ячеек вынесены в ./utils/cellUtils.ts

  // Флаг для предотвращения дублирующихся запросов
  const isLoadingRef = useRef(false);
  const currentRequestRef = useRef<string>("");

  // Функция для обновления task_id и загрузки ответов
  // Важно: taskIds сохраняют порядок из analysisResults (с бэкенда)
  const updateTaskIdsAndLoadAnswers = async (taskIds: number[]) => {
    // Создаем уникальный ключ для текущего запроса
    const requestKey = `${reportId}-${taskIds.join(",")}-${showArchived}`;

    // Если уже загружаем тот же самый запрос, не делаем дублирующий
    if (isLoadingRef.current && currentRequestRef.current === requestKey) {
      return;
    }

    setCurrentTaskIds(taskIds);

    if (reportId && taskIds.length > 0) {
      isLoadingRef.current = true;
      currentRequestRef.current = requestKey;
      setIsLoadingModeData(true);
      try {
        let processedRowsData: TableRowData[];

        if (batchTableRows) {
          // Batch данные из ReportPage — фильтруем по нужным taskIds, сохраняя порядок
          const rowMap = new Map(batchTableRows.map(r => [r.task_id, r]));
          processedRowsData = taskIds.map(id => rowMap.get(id)).filter((r): r is TableRowData => r !== undefined);
          
        } else {
          // Fallback: используем демо-данные (в демо-режиме API запросов нет)
          const answers = await fetchModeAnswersForTasks(reportId, taskIds);
          processedRowsData = createTableRowsData(answers, taskIds);
        }

        setTableRowsData(processedRowsData);
      } catch (error) {
        setToastMessage("Ошибка при загрузке данных таблицы");
        setToastVisible(true);
      } finally {
        setIsLoadingModeData(false);
        isLoadingRef.current = false;
        currentRequestRef.current = "";
      }
    } else {
      setTableRowsData([]);
      isLoadingRef.current = false;
      currentRequestRef.current = "";
    }
  };

  // Загрузка вопросов при изменении reportId или batchQuestions.
  // На моках не блокируем загрузку при отсутствии batchQuestions: вызываем loadModeData,
  // он возьмёт batchQuestions если есть, иначе fetchModeQuestions (колонки появятся в любом случае).
  useEffect(() => {
    if (reportId) {
      loadModeData(reportId);
    }
  }, [reportId, batchQuestions, isMain]);

  // Загрузка списка репортов для компании
  useEffect(() => {
    const loadReports = async () => {
      if (!reportId) {
        return;
      }

      // Используем companyId из props (передаётся из ReportPage)
      // вместо цепочки /reports/{id} → /integrations/{id} → company_id
      const companyIdFromIntegration = companyId;
      if (!companyIdFromIntegration) {
        return;
      }

      try {
        setIsLoadingReports(true);
        setReportsError(null);

        // Загружаем список репортов для компании
        interface ReportsListResponse {
          items?: Array<{
            id: number;
            name: string;
            description?: string;
            created?: string;
            integration: {
              id: number;
              service_name: "bitrix24" | "amocrm" | "beeline" | "sipuni" | "mango" | "zoom" | "onlinepbx" | "telegram" | "custom";
            };
          }>; // Новый формат API
          reports: Array<{
            id: number;
            name: string;
            description?: string;
            created?: string;
            integration: {
              id: number;
              service_name: "bitrix24" | "amocrm" | "beeline" | "sipuni" | "mango" | "zoom" | "onlinepbx" | "telegram" | "custom";
            };
          }>; // Старый формат API (для обратной совместимости)
          total_count: number;
        }
        const reportsData = await getFromApi<ReportsListResponse>(
          `/reports?company_id=${companyIdFromIntegration}`
        );
        // Проверяем новый формат (items) и старый формат (reports) для обратной совместимости
        const reportsList = (reportsData as any).items && Array.isArray((reportsData as any).items)
          ? (reportsData as any).items
          : reportsData.reports && Array.isArray(reportsData.reports)
          ? reportsData.reports
          : [];

        // Преобразуем данные в формат ReportItem
        const transformedReports: ReportItem[] = reportsList.map(
          (report: any) => ({
            id: report.id,
            name: report.name,
            description: report.description,
            created: report.created,
            type: report.integration.service_name,
            integration: report.integration,
          })
        );

        setUserReports(transformedReports);
      } catch (error) {
        setReportsError("Не удалось загрузить список репортов");
      } finally {
        setIsLoadingReports(false);
      }
    };

    loadReports();
  }, [reportId, companyId]);

  // Синхронизация локальной копии analysisResults с пропом (должна быть первой)
  useEffect(() => {
    setLocalAnalysisResults(analysisResults);
  }, [analysisResults]);

  // Основной useEffect для управления загрузкой данных таблицы
  // Загружает ответы когда есть и reportId и analysisResults.
  // batchTableRows в deps: при первом рендере в view mode batchTableRows может прийти
  // тем же батчем что и analysisResults; перезапуск при смене batchTableRows гарантирует
  // заполнение таблицы из batch-данных.
  useEffect(() => {
    if (reportId && analysisResults && analysisResults.length > 0) {
      // Очищаем старые данные
      setCurrentTaskIds([]);
      setTableRowsData([]);

      const taskIds = analysisResults.map((task) => task.id);
      updateTaskIdsAndLoadAnswers(taskIds);
    } else {
      // Если нет данных для загрузки, очищаем таблицу
      setCurrentTaskIds([]);
      setTableRowsData([]);
    }
  }, [analysisResults, reportId, showArchived, batchTableRows]);

  // Загрузка данных для выбранного отчета, если analysisResults пустые
  useEffect(() => {
    if (
      selectedReportId &&
      reportId &&
      (!analysisResults || analysisResults.length === 0) &&
      !isLoading
    ) {
      // Здесь мы должны загрузить задачи для отчета
      // Но поскольку у нас нет прямого доступа к API, мы показываем сообщение
      // что данные загружаются
    }
  }, [selectedReportId, reportId, analysisResults, isLoading]);

  // УДАЛЕН дублирующий useEffect для синхронизации activeViewId
  // Синхронизация происходит в useEffect на строке ~1114

  // Применение настроек видимости колонок при их изменении
  useEffect(() => {
    // Не применяем настройки видимости, если мы находимся в процессе перемещения колонок
    if (isReorderingColumnsRef.current) {
      return;
    }

    if (columnVisibilitySettings && modeQuestions.length > 0) {
      // Применяем настройки видимости только если modeQuestions уже загружены
      applyColumnVisibilitySettings(columnVisibilitySettings);
    }
  }, [columnVisibilitySettings, applyColumnVisibilitySettings, modeQuestions]);

  // Убираем этот useEffect - он может вызывать проблемы с пагинацией
  // useEffect(() => {
  //   if (reportId && tableRowsData.length > 0) {
  //     // Проверяем, есть ли в tableRowsData задачи, которых нет в currentTaskIds
  //     const taskIdsInTable = tableRowsData.map((row) => row.task_id);
  //     const missingTaskIds = taskIdsInTable.filter(
  //       (id) => !currentTaskIds.includes(id)
  //     );

  //     if (missingTaskIds.length > 0) {
  //       // Обновляем currentTaskIds, чтобы включить все найденные задачи
  //       const allTaskIds = [...new Set([...currentTaskIds, ...missingTaskIds])];
  //       setCurrentTaskIds(allTaskIds);
  //     }
  //   }
  // }, [tableRowsData, currentTaskIds, reportId]);

  // Обработчик нажатия клавиши Escape для закрытия модального окна
  useEffect(() => {
    const handleEscapePress = (event: KeyboardEvent) => {
      if (event.key === "Escape" && modalState.isReportSelectModalOpen) {
        modalState.closeReportSelectModal();
      }
    };

    if (modalState.isReportSelectModalOpen) {
      document.addEventListener("keydown", handleEscapePress);
      // Блокируем скролл страницы когда модальное окно открыто
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscapePress);
      document.body.style.overflow = "unset";
    };
  }, [modalState.isReportSelectModalOpen]);

  // useEffect для обработки скролла окна
  useEffect(() => {
    const handleWindowScroll = () => {
      // Скрываем drag иконку при скролле окна
      if (dragIconPosition.visible) {
        setDragIconPosition({ x: 0, y: 0, visible: false });
        setHoveredColumnId(null);
      }
    };

    window.addEventListener("scroll", handleWindowScroll);
    return () => {
      window.removeEventListener("scroll", handleWindowScroll);
    };
  }, [dragIconPosition.visible]);

  // Функция для определения типа колонки на основе значения
  const getColumnType = useCallback((value: string): "percentage" | "text" => {
    // Проверяем, является ли значение процентом
    if (value.includes("%") || /^\d+%$/.test(value.trim())) {
      return "percentage";
    }
    return "text";
  }, []);

  // Функция для примерного подсчета строк в тексте (исходя из ширины колонки и размера шрифта 12px)
  // Используется для определения, нужно ли обрезать текст и окрасить последнюю строку
  const estimateTextLines = (
    text: string,
    columnWidth: number = 220
  ): number => {
    // Очищаем текст так же, как в renderTextWithColoredLastLine
    const cleanedText = stripHtmlTags(text)
      .replace(/\r\n/g, " ")
      .replace(/\n/g, " ")
      .replace(/\r/g, " ")
      .replace(/\t/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleanedText) return 0;

    const avgCharWidth = 7.2; // Средняя ширина символа для Montserrat 12px
    const availableWidth = columnWidth - 20; // Вычитаем padding
    const charsPerLine = Math.floor(availableWidth / avgCharWidth);

    if (charsPerLine <= 0) return 1;

    // Разбиваем очищенный текст на слова и считаем строки
    const words = cleanedText.split(" ");
    let currentLine = "";
    let lineCount = 1;

    for (const word of words) {
      // Если слово само по себе длиннее строки, разбиваем его
      if (word.length > charsPerLine) {
        // Добавляем строки для каждой части длинного слова
        const wordParts = Math.ceil(word.length / charsPerLine);
        lineCount += wordParts - 1;
        currentLine = word.substring((wordParts - 1) * charsPerLine);
      } else {
        const testLine =
          currentLine + (currentLine.length > 0 ? " " : "") + word;

        if (testLine.length > charsPerLine && currentLine.length > 0) {
          lineCount++;
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
    }

    return lineCount;
  };

  // Функция для определения есть ли переполнение текста (больше 5 строк)
  // Возвращает true только если текст строго больше 5 строк
  // При ровно 5 строках возвращает false (текст считается обычным)
  const hasTextOverflow = (
    text: string,
    columnWidth: number = 220
  ): boolean => {
    if (!text || text.trim().length === 0) return false;

    // Текст считается обрезанным только если он строго больше 5 строк
    // Также проверяем, что текст достаточно длинный для обрезания
    return (
      estimateTextLines(text, columnWidth) > 5 &&
      stripHtmlTags(text).trim().length > 80
    );
  };

  // Функция для определения переполнения нумерованного списка
  const hasNumberedListOverflow = (text: string): boolean => {
    const lines = text.split("\n").filter((line) => line.trim());
    return lines.length > 5;
  };

  // Helper функция для парсинга массива (поддерживает одинарные и двойные кавычки)
  const parseListItems = (text: string): string[] => {
    // Сначала пытаемся распарсить как JSON с двойными кавычками
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter((item) => item);
      }
    } catch (error) {
      // Если не получилось, пытаемся заменить одинарные кавычки на двойные
      try {
        const normalizedText = text.replace(/'/g, '"');
        const parsed = JSON.parse(normalizedText);
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) => String(item).trim())
            .filter((item) => item);
        }
      } catch (error) {
        // Если и это не работает, обрабатываем как обычный текст
      }
    }

    // Fallback: обрабатываем как обычный текст с разделителями
    return text.split("\n").filter((line) => line.trim());
  };

  // Функция для определения переполнения ненумерованного списка
  const hasUnorderedListOverflow = (
    text: string,
    columnWidth: number = 220
  ): boolean => {
    if (!text) return false;
    
    // Используем splitUnorderedListIntoLines для правильного определения переполнения
    // с учетом ширины колонки и разбивки длинных элементов на строки
    const { isTruncated } = splitUnorderedListIntoLines(
      text,
      5, // maxLines
      columnWidth
    );
    
    return isTruncated;
  };

  // Функция для разбивки нумерованного списка на строки по ширине
  const splitNumberedListIntoLines = (
    text: string,
    maxLines: number = 5,
    columnWidth: number = 220
  ): { lines: string[]; isTruncated: boolean } => {
    // Разбиваем на элементы списка
    const numberedLines = text.split("\n").filter((line) => line.trim());

    // Для каждого элемента списка разбиваем текст на строки по ширине
    const allLines: string[] = [];

    for (const line of numberedLines) {
      const match = line.match(/^(\d+)\.\s*(.*)/);
      if (match) {
        const [, number, text] = match;
        // Разбиваем текст элемента на строки по ширине
        const words = text.split(" ");
        const avgCharWidth = 7.2;
        const availableWidth = columnWidth - 20 - 30; // Учитываем отступ для номера
        const charsPerLine = Math.floor(availableWidth / avgCharWidth);

        const textLines: string[] = [];
        let currentLine = "";

        for (const word of words) {
          // Если слово само по себе длиннее строки, разбиваем его
          if (word.length > charsPerLine) {
            // Добавляем текущую строку, если она есть
            if (currentLine.length > 0) {
              textLines.push(currentLine.trim());
              currentLine = "";
            }

            // Разбиваем длинное слово на части, но не по одной букве
            let remainingWord = word;
            while (remainingWord.length > 0 && textLines.length < maxLines) {
              let partLength = charsPerLine;

              // Если это последняя строка и слово очень длинное,
              // показываем его полностью
              if (textLines.length === maxLines - 1) {
                partLength = remainingWord.length;
              }

              const part = remainingWord.substring(0, partLength);
              textLines.push(part);
              remainingWord = remainingWord.substring(partLength);
            }
          } else {
            const testLine =
              currentLine + (currentLine.length > 0 ? " " : "") + word;

            if (testLine.length > charsPerLine && currentLine.length > 0) {
              textLines.push(currentLine.trim());
              currentLine = word;
            } else {
              currentLine = testLine;
            }
          }
        }

        if (currentLine.length > 0) {
          textLines.push(currentLine.trim());
        }

        // Добавляем строки с номером
        for (let i = 0; i < textLines.length; i++) {
          if (i === 0) {
            allLines.push(`${number}. ${textLines[i]}`);
          } else {
            allLines.push(`   ${textLines[i]}`); // Отступ для продолжения
          }
        }
      } else {
        // Если строка не начинается с номера, разбиваем как обычный текст
        const words = line.split(" ");
        const avgCharWidth = 7.2;
        const availableWidth = columnWidth - 20;
        const charsPerLine = Math.floor(availableWidth / avgCharWidth);

        const textLines: string[] = [];
        let currentLine = "";

        for (const word of words) {
          // Если слово само по себе длиннее строки, разбиваем его
          if (word.length > charsPerLine) {
            // Добавляем текущую строку, если она есть
            if (currentLine.length > 0) {
              textLines.push(currentLine.trim());
              currentLine = "";
            }

            // Разбиваем длинное слово на части, но не по одной букве
            let remainingWord = word;
            while (remainingWord.length > 0 && textLines.length < maxLines) {
              let partLength = charsPerLine;

              // Если это последняя строка и слово очень длинное,
              // показываем его полностью
              if (textLines.length === maxLines - 1) {
                partLength = remainingWord.length;
              }

              const part = remainingWord.substring(0, partLength);
              textLines.push(part);
              remainingWord = remainingWord.substring(partLength);
            }
          } else {
            const testLine =
              currentLine + (currentLine.length > 0 ? " " : "") + word;

            if (testLine.length > charsPerLine && currentLine.length > 0) {
              textLines.push(currentLine.trim());
              currentLine = word;
            } else {
              currentLine = testLine;
            }
          }
        }

        if (currentLine.length > 0) {
          textLines.push(currentLine.trim());
        }

        allLines.push(...textLines);
      }
    }

    return {
      lines: allLines.slice(0, maxLines),
      isTruncated: allLines.length > maxLines,
    };
  };

  // Функция для более точного расчета ширины текста
  // Учитывает, что реальная ширина может отличаться из-за разных ширин символов
  const estimateTextWidth = (text: string, avgCharWidth: number): number => {
    // Используем более консервативный расчет с учетом того,
    // что некоторые символы шире среднего (например, заглавные буквы, цифры)
    // Применяем коэффициент 1.1 для учета вариативности ширины символов
    return text.length * avgCharWidth * 1.1;
  };

  // Функция для разбивки ненумерованного списка на строки по ширине
  const splitUnorderedListIntoLines = (
    text: string,
    maxLines: number = 5,
    columnWidth: number = 220
  ): { lines: string[]; isTruncated: boolean } => {
    const listItems = parseListItems(text);

    // Для каждого элемента списка разбиваем текст на строки по ширине
    const allLines: string[] = [];

    for (const item of listItems) {
      // Убираем существующие маркеры если они есть
      const cleanText = item
        .replace(/^[\u2022\u2023\u25e6\u2043\u204c\-\*]\s*/, "")
        .trim();

      // Разбиваем текст элемента на строки по ширине
      const words = cleanText.split(" ");
      const avgCharWidth = 7.2;
      const availableWidth = columnWidth - 20 - 20; // Учитываем отступ для маркера
      // Используем более консервативный расчет с коэффициентом 0.9
      // чтобы учесть, что реальная ширина может быть больше расчетной

      const textLines: string[] = [];
      let currentLine = "";

      for (const word of words) {
        // Проверяем, поместится ли слово само по себе
        const wordWidth = estimateTextWidth(word, avgCharWidth);
        const wordFitsInLine = wordWidth <= availableWidth;

        if (!wordFitsInLine) {
          // Если слово само по себе длиннее строки, разбиваем его
          // Добавляем текущую строку, если она есть
          if (currentLine.length > 0) {
            textLines.push(currentLine.trim());
            currentLine = "";
          }

          // Разбиваем длинное слово на части
          let remainingWord = word;
          while (remainingWord.length > 0 && textLines.length < maxLines) {
            // Находим максимальную длину части, которая поместится в строку
            let partLength = 1;
            for (let i = 1; i <= remainingWord.length; i++) {
              const part = remainingWord.substring(0, i);
              if (estimateTextWidth(part, avgCharWidth) <= availableWidth) {
                partLength = i;
              } else {
                break;
              }
            }

            // Если это последняя строка и слово очень длинное,
            // показываем его полностью
            if (textLines.length === maxLines - 1) {
              partLength = remainingWord.length;
            }

            const part = remainingWord.substring(0, partLength);
            textLines.push(part);
            remainingWord = remainingWord.substring(partLength);
          }
        } else {
          // Проверяем, поместится ли текущая строка + новое слово
          const testLine =
            currentLine + (currentLine.length > 0 ? " " : "") + word;
          const testLineWidth = estimateTextWidth(testLine, avgCharWidth);

          if (testLineWidth > availableWidth && currentLine.length > 0) {
            // Текущая строка + новое слово не помещаются, сохраняем текущую строку
            textLines.push(currentLine.trim());
            currentLine = word;
          } else {
            // Помещается, добавляем слово к текущей строке
            currentLine = testLine;
          }
        }
      }

      if (currentLine.length > 0) {
        textLines.push(currentLine.trim());
      }

      // Добавляем строки с маркером
      for (let i = 0; i < textLines.length; i++) {
        if (i === 0) {
          allLines.push(`• ${textLines[i]}`);
        } else {
          allLines.push(`  ${textLines[i]}`); // Отступ для продолжения
        }
      }
    }

    return {
      lines: allLines.slice(0, maxLines),
      isTruncated: allLines.length > maxLines,
    };
  };

  // Функция для рендеринга нумерованного списка с ограничением строк
  const renderNumberedListWithLimit = (
    text: string,
    maxLines: number = 5,
    isExpanded: boolean = false,
    columnWidth: number = 220
  ): React.ReactNode => {
    if (!text) return null;

    // Если текст развернут, показываем все строки без ограничений
    if (isExpanded) {
      const numberedLines = text.split("\n").filter((line) => line.trim());
      return (
        <div className="space-y-[2px]">
          {numberedLines.map((line, index) => {
            const match = line.match(/^(\d+)\.\s*(.*)/);
            if (match) {
              const [, number, text] = match;
              return (
                <div key={index} className="flex items-start gap-[4px]">
                  <span className="font-['Montserrat'] font-medium text-[12px] text-[#0177FB] flex-shrink-0 leading-[14px]">
                    {number}.
                  </span>
                  <span className="font-['Montserrat'] font-medium text-[12px] text-[#415170] leading-[14px] break-all min-w-0">
                    {text}
                  </span>
                </div>
              );
            }
            return (
              <div
                key={index}
                className="font-['Montserrat'] font-medium text-[12px] text-[#415170] leading-[14px] break-all"
              >
                {line}
              </div>
            );
          })}
        </div>
      );
    }

    // Если текст не развернут, разбиваем на строки по ширине
    const { lines, isTruncated } = splitNumberedListIntoLines(
      text,
      maxLines,
      columnWidth
    );

    return (
      <div className="space-y-[2px]">
        {lines.map((line, index) => {
          const match = line.match(/^(\d+)\.\s*(.*)/);
          if (match) {
            const [, number, text] = match;
            const isLastLine = index === maxLines - 1 && isTruncated;
            return (
              <div key={index} className="flex items-start gap-[4px]">
                <span className="font-['Montserrat'] font-medium text-[12px] text-[#0177FB] flex-shrink-0 leading-[14px]">
                  {number}.
                </span>
                <span
                  className={`font-['Montserrat'] font-medium text-[12px] leading-[14px] ${
                    isLastLine ? "text-last-line-colored" : "text-[#415170]"
                  }`}
                >
                  {text}
                </span>
              </div>
            );
          }

          // Проверяем, является ли это продолжением элемента (с отступом)
          const isContinuation = line.startsWith("   ");
          const isLastLine = index === maxLines - 1 && isTruncated;

          if (isContinuation) {
            return (
              <div key={index} className="flex items-start gap-[4px]">
                <span className="font-['Montserrat'] font-medium text-[12px] text-[#0177FB] flex-shrink-0 leading-[14px]">
                  &nbsp;&nbsp;&nbsp;
                </span>
                <span
                  className={`font-['Montserrat'] font-medium text-[12px] leading-[14px] ${
                    isLastLine ? "text-last-line-colored" : "text-[#415170]"
                  }`}
                >
                  {line.substring(3)}
                </span>
              </div>
            );
          }

          return (
            <div
              key={index}
              className={`font-['Montserrat'] font-medium text-[12px] leading-[14px] ${
                isLastLine ? "text-last-line-colored" : "text-[#415170]"
              }`}
            >
              {line}
            </div>
          );
        })}
      </div>
    );
  };

  // Функция для рендеринга ненумерованного списка с ограничением строк
  const renderUnorderedListWithLimit = (
    text: string,
    maxLines: number = 5,
    isExpanded: boolean = false,
    columnWidth: number = 220
  ): React.ReactNode => {
    if (!text) return null;

    // Если текст развернут, показываем все строки без ограничений, но с правильным переносом
    if (isExpanded) {
      const listItems = parseListItems(text);

      return (
        <div className="">
          {listItems.map((item, index) => {
            // Убираем существующие маркеры и получаем чистый текст
            const cleanText = item
              .replace(/^[\u2022\u2023\u25e6\u2043\u204c\-\*]\s*/, "")
              .trim();

            // Разбиваем текст элемента на строки по ширине колонки (как в обычном состоянии)
            const words = cleanText.split(" ");
            const avgCharWidth = 7.2;
            const availableWidth = columnWidth - 20 - 20; // Учитываем отступ для маркера и gap
            // Используем более консервативный расчет с коэффициентом 0.9

            const textLines: string[] = [];
            let currentLine = "";

            for (const word of words) {
              // Проверяем, поместится ли слово само по себе
              const wordWidth = estimateTextWidth(word, avgCharWidth);
              const wordFitsInLine = wordWidth <= availableWidth;

              if (!wordFitsInLine) {
                // Если слово само по себе длиннее строки, разбиваем его
                // Добавляем текущую строку, если она есть
                if (currentLine.length > 0) {
                  textLines.push(currentLine.trim());
                  currentLine = "";
                }

                // Разбиваем длинное слово на части
                let remainingWord = word;
                while (remainingWord.length > 0) {
                  // Находим максимальную длину части, которая поместится в строку
                  let partLength = 1;
                  for (let i = 1; i <= remainingWord.length; i++) {
                    const part = remainingWord.substring(0, i);
                    if (estimateTextWidth(part, avgCharWidth) <= availableWidth) {
                      partLength = i;
                    } else {
                      break;
                    }
                  }

                  const part = remainingWord.substring(0, partLength);
                  textLines.push(part);
                  remainingWord = remainingWord.substring(partLength);
                }
              } else {
                // Проверяем, поместится ли текущая строка + новое слово
                const testLine =
                  currentLine + (currentLine.length > 0 ? " " : "") + word;
                const testLineWidth = estimateTextWidth(testLine, avgCharWidth);

                if (testLineWidth > availableWidth && currentLine.length > 0) {
                  // Текущая строка + новое слово не помещаются, сохраняем текущую строку
                  textLines.push(currentLine.trim());
                  currentLine = word;
                } else {
                  // Помещается, добавляем слово к текущей строке
                  currentLine = testLine;
                }
              }
            }

            if (currentLine.length > 0) {
              textLines.push(currentLine.trim());
            }

            // Если не удалось разбить (например, одно очень длинное слово), показываем как есть
            if (textLines.length === 0) {
              textLines.push(cleanText);
            }

            return (
              <div key={index} className="flex items-start gap-[6px]">
                <div className="w-[6px] h-[6px] bg-[#0177FB] rounded-full flex-shrink-0 mt-[4px]" />
                <div className="min-w-0 flex-1">
                  {textLines.map((line, lineIndex) => (
                    <div
                      key={lineIndex}
                      className={`font-['Montserrat'] font-medium text-[12px] text-[#415170] leading-[120%] ${
                        lineIndex > 0 ? "mt-0" : ""
                      }`}
                    >
                      {line}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    // Если текст не развернут, разбиваем на строки по ширине
    const { lines, isTruncated } = splitUnorderedListIntoLines(
      text,
      maxLines,
      columnWidth
    );

    return (
      <div className="">
        {lines.map((line, index) => {
          const match = line.match(/^•\s*(.*)/);
          if (match) {
            const [, text] = match;
            const isLastLine = index === maxLines - 1 && isTruncated;
            return (
              <div key={index} className="flex items-start gap-[6px]">
                <div className="w-[6px] h-[6px] bg-[#0177FB] rounded-full flex-shrink-0 mt-[4px]" />
                <span
                  className={`font-['Montserrat'] font-medium text-[12px] leading-[120%] ${
                    isLastLine ? "text-last-line-colored" : "text-[#415170]"
                  }`}
                >
                  {text}
                </span>
              </div>
            );
          }

          // Проверяем, является ли это продолжением элемента (с отступом)
          const isContinuation = line.startsWith("  ");
          const isLastLine = index === maxLines - 1 && isTruncated;

          if (isContinuation) {
            return (
              <div key={index} className="flex items-start gap-[6px]">
                <div className="w-[6px] h-[6px] flex-shrink-0 mt-[4px]" />
                <span
                  className={`font-['Montserrat'] font-medium text-[12px] leading-[120%] ${
                    isLastLine ? "text-last-line-colored" : "text-[#415170]"
                  }`}
                >
                  {line.substring(2)}
                </span>
              </div>
            );
          }

          return (
            <div
              key={index}
              className={`font-['Montserrat'] font-medium text-[12px] leading-[120%] ${
                isLastLine ? "text-last-line-colored" : "text-[#415170]"
              }`}
            >
              {line}
            </div>
          );
        })}
      </div>
    );
  };

  // Функция для очистки HTML-тегов из текста
  const stripHtmlTags = (text: string): string => {
    if (!text) return "";
    return text.replace(/<[^>]*>/g, "");
  };

  // Функция для разбивки текста на строки с окрашиванием последней строки (адаптивная)
  // Текст обрезается только если он строго больше 5 строк
  // При ровно 5 строках текст считается обычным и не окрашивается
  const renderTextWithColoredLastLine = (
    text: string,
    maxLines: number = 5,
    columnWidth: number = 220,
    searchQuery: string = ""
  ): React.ReactNode => {
    // Сначала очищаем от HTML-тегов, затем от лишних символов
    const cleanedText = stripHtmlTags(text)
      .replace(/\r\n/g, " ") // Заменяем Windows переносы
      .replace(/\n/g, " ") // Заменяем Unix переносы
      .replace(/\r/g, " ") // Заменяем Mac переносы
      .replace(/\t/g, " ") // Заменяем табуляции
      .replace(/\s+/g, " ") // Заменяем множественные пробелы на один
      .trim();

    if (!cleanedText) return null;

    // Разбиваем текст на строки по словам
    const words = cleanedText.split(" ");
    const avgCharWidth = 7.2; // Средняя ширина символа для Montserrat 12px
    const availableWidth = columnWidth - 20; // Вычитаем padding
    const charsPerLine = Math.floor(availableWidth / avgCharWidth);

    if (charsPerLine <= 0) {
      return <div className="text-cell-content">{highlightText(cleanedText, searchQuery)}</div>;
    }

    const lines: string[] = [];
    let currentLine = "";

    for (const word of words) {
      // Если слово само по себе длиннее строки, разбиваем его
      if (word.length > charsPerLine) {
        // Добавляем текущую строку, если она есть
        if (currentLine.length > 0) {
          lines.push(currentLine.trim());
          currentLine = "";
        }

        // Разбиваем длинное слово на части
        let remainingWord = word;
        while (remainingWord.length > 0) {
          let partLength = charsPerLine;

          const part = remainingWord.substring(0, partLength);
          lines.push(part);
          remainingWord = remainingWord.substring(partLength);
        }
      } else {
        const testLine =
          currentLine + (currentLine.length > 0 ? " " : "") + word;

        if (testLine.length > charsPerLine && currentLine.length > 0) {
          lines.push(currentLine.trim());
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
    }

    // Добавляем последнюю строку
    if (currentLine.length > 0) {
      lines.push(currentLine.trim());
    }

    // Проверяем, есть ли больше строк, чем maxLines
    const isTruncated = lines.length > maxLines;

    // Берем только первые maxLines строк
    const visibleLines = lines.slice(0, maxLines);

    // Если текст не обрезается, просто возвращаем его с подсветкой
    if (!isTruncated) {
      return (
        <div className="text-cell-content">
          {visibleLines.map((line, index) => (
            <div key={index}>
              {highlightText(line, searchQuery)}
              {index < visibleLines.length - 1 && <br />}
            </div>
          ))}
        </div>
      );
    }

    return (
      <div
        className=""
        title="Нажмите для расширения"
      >
        {visibleLines.map((line, index) => {
          const isLastLine = index === maxLines - 1;
          return (
            <div
              key={index}
              className={`font-['Montserrat'] font-medium text-[12px] leading-[120%] ${
                isLastLine ? "text-last-line-colored" : "text-[#415170]"
              }`}
            >
              {highlightText(line, searchQuery)}
              {index < visibleLines.length - 1 && <br />}
            </div>
          );
        })}
      </div>
    );
  };

  // Функция для создания колонок на основе вопросов
  const createModeColumns = useCallback((): ColumnOrder[] => {
    if (modeQuestions.length === 0) {
      return [];
    }

    const columns = modeQuestions
      .filter((question) => {
        // Фильтруем колонки по видимости
        const columnId = `col-question-${question.id}`;
        const isVisible = columnVisibility[columnId] !== false; // По умолчанию видимы, если не указано иное
        return isVisible;
      })
      .map((question) => {
        // Получаем ширину из CSS настроек или используем значение по умолчанию
        let columnWidth = 220; // Дефолтная ширина 220px

        // Пытаемся извлечь ширину из CSS настроек
        if (question.data) {
          try {
            const parsedData = JSON.parse(question.data);
            const cssSettings = parsedData?.frontend?.css;
            if (
              cssSettings?.width &&
              cssSettings.width >= 29 &&
              cssSettings.width <= 1000
            ) {
              columnWidth = cssSettings.width;
            }
          } catch (error) {
            // Игнорируем ошибки парсинга, используем дефолтное значение
          }
        }

        // Если CSS настройки не заданы, определяем ширину на основе answer_format
        // Но только если CSS настройки действительно отсутствуют
        if (
          !question.data ||
          !JSON.parse(question.data)?.frontend?.css?.width
        ) {
          const normalizedFormat = normalizeAnswerFormat(question.answer_format);
          switch (normalizedFormat) {
            case "percentage":
              columnWidth = 120;
              break;
            case "answer_variant":
              columnWidth = 180;
              break;
            case "rating":
              columnWidth = 120;
              break;
            default:
              columnWidth = 220;
          }
        }

        // Определяем минимальную ширину для колонок с заливкой
        let minWidth = 29; // Минимальная ширина по умолчанию
        const normalizedFormat = normalizeAnswerFormat(question.answer_format);
        const hasFilledBackground = 
          question.answer_type === "percent" ||
          normalizedFormat === "percentage" ||
          normalizedFormat === "number" ||
          normalizedFormat === "answer_variant" ||
          normalizedFormat === "rating" ||
          (question.answer_format && question.answer_format.startsWith("number from"));

        if (hasFilledBackground) {
          // Для процентов и чисел: минимальная ширина для "100%" или больших чисел
          if (question.answer_type === "percent" || 
              normalizedFormat === "percentage" || 
              normalizedFormat === "rating") {
            minWidth = 70; // Минимальная ширина для процентов
          } 
          // Для чисел: минимальная ширина для больших чисел
          else if (normalizedFormat === "number" ||
                   (question.answer_format && question.answer_format.startsWith("number from"))) {
            minWidth = 70; // Минимальная ширина для чисел
          }
          // Для вариантов ответов: минимальная ширина зависит от контента, но устанавливаем минимум
          else if (normalizedFormat === "answer_variant") {
            minWidth = 100; // Минимальная ширина для вариантов ответов
          }
        }

        return {
          id: `col-question-${question.id}`,
          title: question.short_name,
          width: { 
            width: `${columnWidth}px`,
            minWidth: `${minWidth}px`
          },
        };
      });

    return columns;
  }, [modeQuestions, columnVisibility]);

  // Функция для создания динамических колонок на основе данных анализа (старая логика - fallback)
  const createDynamicColumns = useCallback((): ColumnOrder[] => {
    if (analysisResults.length === 0) {
      // Возвращаем колонки по умолчанию если нет данных анализа
      return [
        { id: "col-rating", title: "Оценка", width: styles.ratingColumn },
        { id: "col-date", title: "Дата звонка", width: styles.dateColumn },
        {
          id: "col-duration",
          title: "Длительность",
          width: styles.durationColumn,
        },
        { id: "col-crm", title: "Ссылка CRM", width: styles.crmColumn },
        {
          id: "col-saleChance",
          title: "Вероятность продажи",
          width: styles.saleChanceColumn,
        },
        {
          id: "col-explanation1",
          title: "Объяснение оценки",
          width: styles.explanationColumn,
        },
        {
          id: "col-explanation2",
          title: "Объяснение оценки",
          width: styles.explanationColumn,
        },
      ];
    }

    // Получаем все уникальные ключи из call_report
    const allKeys = new Set<string>();
    analysisResults.forEach((result) => {
      if (result.call_report) {
        Object.keys(result.call_report).forEach((key) => allKeys.add(key));
      }
    });

    // Создаем колонки на основе найденных ключей
    const dynamicColumns: ColumnOrder[] = [];

    // Добавляем колонку timestamp первой
    dynamicColumns.push({
      id: "col-timestamp",
      title: "Время анализа",
      width: styles.dateColumn,
    });

    allKeys.forEach((key) => {
      const columnId = `col-${key.replace(/\s+/g, "-").toLowerCase()}`;

      // Определяем ширину колонки на основе типа данных
      let columnWidth = styles.explanationColumn;

      // Проверяем тип данных в первом результате для определения ширины
      const firstResult = analysisResults[0];
      if (firstResult?.call_report?.[key]) {
        const type = getColumnType(firstResult.call_report[key]);
        if (type === "percentage") {
          columnWidth = styles.saleChanceColumn;
        }
      }

      dynamicColumns.push({
        id: columnId,
        title: key,
        width: columnWidth,
      });
    });

    return dynamicColumns;
  }, [analysisResults]);

  const [columnOrder, setColumnOrder] = useState<ColumnOrder[]>([]);

  // Хук для resize колонок
  const {
    hoveredResizeColumn,
    resizeZoneActiveOnColumn,
    isResizing,
    resizeColumnId,
    resizeVisualColumnId,
    resizeLinePosition,
    handleColumnHeaderMouseLeave,
    handleResizeStart,
    handleHeaderRowMouseMove,
  } = useColumnResize({
    columnOrder,
    setColumnOrder,
    modeQuestions,
    setModeQuestions,
    onToast: (message) => {
      setToastMessage(message);
      setToastVisible(true);
    },
    onDragIconPositionUpdate: (rect) => {
      if (rect === null) {
        // Сброс иконки после окончания resize
        setDragIconPosition({ x: 0, y: 0, visible: false });
        return;
      }
      setDragIconPosition({
        x: rect.left + rect.width / 2,
        y: rect.top - 12,
        visible: true,
      });
    },
    onHoverChange: setHoveredColumnId,
    isDraggingRef,
  });

  // Обновляем колонки при изменении данных
  useEffect(() => {
    let newColumns: ColumnOrder[] = [];

    if (reportId) {
      // Если есть reportId, используем логику с вопросами из API
      if (modeQuestions.length > 0) {
        newColumns = createModeColumns();

        // Проверяем, есть ли сохраненные настройки ширины в localStorage
        const savedOrder = localStorage.getItem("tableColumnOrder");
        if (savedOrder) {
          try {
            const parsedOrder = JSON.parse(savedOrder);
            // Обновляем ширину колонок на основе сохраненных настроек
            newColumns = newColumns.map((newCol) => {
              const savedCol = parsedOrder.find(
                (col: ColumnOrder) => col.id === newCol.id
              );
              if (savedCol && savedCol.width && savedCol.width.width) {
                const savedWidth = parseInt(
                  String(savedCol.width.width).replace("px", "")
                );
                // Получаем минимальную ширину из сохраненных настроек или используем из newCol
                const savedMinWidth = savedCol.width.minWidth || newCol.width.minWidth;
                // Проверяем, что сохраненная ширина в допустимых пределах
                // Используем минимальную ширину из настроек колонки для проверки
                const minWidth = savedMinWidth 
                  ? parseInt(String(savedMinWidth).replace("px", ""))
                  : (newCol.width.minWidth ? parseInt(String(newCol.width.minWidth).replace("px", "")) : 29);
                if (savedWidth >= minWidth && savedWidth <= 1000) {
                  return { 
                    ...newCol, 
                    width: { 
                      width: `${savedWidth}px`,
                      minWidth: savedMinWidth || newCol.width.minWidth
                    } 
                  };
                }
              }
              return newCol;
            });
          } catch (error) {
          }
        }
      }
      // Если modeQuestions пустой, не создаем колонки (пустое состояние таблицы)
    } else if (analysisResults.length > 0) {
      // Fallback к старой логике только если нет reportId
      newColumns = createDynamicColumns();
    }

    if (newColumns.length > 0) {
      setColumnOrder(newColumns);
      localStorage.setItem("tableColumnOrder", JSON.stringify(newColumns));
    } else {
      // Очищаем колонки если их нет
      setColumnOrder([]);
      localStorage.removeItem("tableColumnOrder");
    }
  }, [modeQuestions, analysisResults, reportId, columnVisibility]);

  // Восстанавливаем позицию скролла после обновления колонок
  useEffect(() => {
    if (savedScrollPositionRef.current !== null && scrollContainerRef.current) {
      // Используем requestAnimationFrame для восстановления после рендеринга
      requestAnimationFrame(() => {
        if (scrollContainerRef.current && savedScrollPositionRef.current !== null) {
          scrollContainerRef.current.scrollLeft = savedScrollPositionRef.current;
          // Очищаем сохраненную позицию после восстановления
          savedScrollPositionRef.current = null;
        }
      });
    }
  }, [columnOrder]);

  const limitButtonRef = useRef<HTMLDivElement>(null);

  // Drag & drop колонок (вынесен в хук)
  // updateQuestionIndex вынесен в ./services/tableDataService.ts
  const {
    activeId,
    activeColumn,
    sensors,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    getCellTransform,
  } = useTableDragDrop({
    columnOrder,
    setColumnOrder,
    modeQuestions,
    setModeQuestions,
    columnVisibility,
    setColumnVisibility,
    scrollContainerRef,
    reportId,
    updateQuestionIndex: updateQuestionIndexApi,
    onReorderStart: () => {
      isReorderingColumnsRef.current = true;
    },
    onReorderEnd: () => {
      isReorderingColumnsRef.current = false;
    },
    onDragStart: () => {
      isDraggingRef.current = true;
    },
    onDragEnd: () => {
      isDraggingRef.current = false;
    },
    showToast: (message) => {
      setToastMessage(message);
      setToastVisible(true);
    },
  });

  const handleOpenColumnModal = () => {
    if (isMain && onRefreshData) {
      // На основной странице обновляем данные
      onRefreshData();
    } else {
      // На странице настроек открываем модальное окно создания колонки
      modalState.openColumnModal();
    }
  };

  const handleCloseColumnModal = () => {
    modalState.closeColumnModal();
    // Очищаем контекст создания при закрытии модального окна
    setColumnCreationContext({
      targetColumnId: null,
      direction: null,
      targetIndex: null,
    });
  };

  const handleColumnDotsClick = (
    columnId: string,
    event?: React.MouseEvent
  ) => {
    // Показываем меню рядом с точками
    let position = { x: 0, y: 0 };
    if (event) {
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      const menuWidth = 205; // ширина контекстного меню в пикселях (из компонента ColumnContextMenu)

      // Вычисляем позицию X с учетом границ экрана
      let x = rect.left + 2;

      // Если меню выходит за правую границу экрана, позиционируем его слева от точек
      if (x + menuWidth > window.innerWidth) {
        x = rect.right - menuWidth - 2;
      }

      // Если меню все еще выходит за левую границу (на очень узких экранах), прижимаем к левому краю
      if (x < 0) {
        x = 10; // небольшой отступ от края
      }

      position = { x, y: rect.bottom };
    }
    modalState.openColumnMenu(position, columnId);
  };

  const handleCloseColumnMenu = () => {
    modalState.closeColumnMenu();
  };

  const handleSummarizationAction = async () => {
    handleCloseColumnMenu();

    if (
      !isSummarizationAvailable ||
      datasetReportId === null ||
      typeof datasetReportId !== "number"
    ) {
      return;
    }

    // Извлекаем ID вопроса из columnId (формат: "col-question-{id}")
    if (!modalState.columnMenu.columnId) {
      return;
    }

    const questionId = modalState.columnMenu.columnId.startsWith("col-question-")
      ? parseInt(modalState.columnMenu.columnId.replace("col-question-", ""))
      : null;

    if (!questionId) {
      return;
    }

    const reportIdValue = datasetReportId as number;
    
    // Получаем данные отчета из userReports или загружаем их
    let reportData: {
      id: number | string;
      name: string;
      description?: string;
      integration?: {
        id: number;
        service_name: string;
      };
      active?: boolean;
    } | null = null;

    const currentReport = userReports.find(r => r.id === reportIdValue);
    if (currentReport) {
      reportData = {
        id: currentReport.id,
        name: currentReport.name,
        description: currentReport.description,
        integration: currentReport.integration,
        active: true,
      };
    } else {
      // Если отчета нет в списке, загружаем его данные
      try {
        const reportResponse = await getFromApi<{
          id: number;
          name: string;
          description?: string;
          integration_id: number;
          integration?: {
            id: number;
            service_name: string;
          };
        }>(`/reports/${reportIdValue}`);
        
        // Загружаем данные интеграции, если нужно
        let integration = reportResponse.integration;
        if (!integration && reportResponse.integration_id) {
          try {
            const integrationResponse = await getFromApi<{
              id: number;
              service_name: string;
            }>(`/integrations/${reportResponse.integration_id}`);
            integration = integrationResponse;
          } catch (error) {
            logger.error("[CallTable] Ошибка загрузки интеграции:", error);
          }
        }

        reportData = {
          id: reportResponse.id,
          name: reportResponse.name,
          description: reportResponse.description,
          integration: integration,
          active: true,
        };
      } catch (error) {
        logger.error("[CallTable] Ошибка загрузки данных отчета:", error);
        // Используем минимальные данные
        reportData = {
          id: reportIdValue,
          name: reportName || `Отчет ${reportIdValue}`,
          active: true,
        };
      }
    }

    // Определяем фильтры для предзаполнения:
    // 1. Если есть активный вид (не "Текущий +") - загружаем фильтры из вида
    // 2. Если есть локальные фильтры (activeFilters) - используем их
    // 3. Если нет - пустой массив
    let filtersToUse: Array<{
      mode_question_id: number;
      operation: string;
      value: string;
    }> = [];

    if (effectiveViewId && !isCurrentViewPlus) {
      try {
        const loadedFilters = await getFromApi<Array<{ mode_question_id: number; operation: string; value: unknown }>>(
          `/table_settings/${effectiveViewId}/filters`
        );
        if (Array.isArray(loadedFilters)) {
          filtersToUse = loadedFilters.map((filter: any) => ({
            mode_question_id: filter.mode_question_id,
            operation: filter.operation,
            value: filter.value,
          }));
        }
      } catch (error) {
        logger.error("[CallTable] Ошибка загрузки фильтров вида:", error);
      }
    } else if (isCurrentViewPlus && activeFilters.length > 0) {
      // Используем локальные фильтры
      filtersToUse = activeFilters;
    }

    // Открываем модальное окно с данными
    modalState.openSummarizationModal(reportData, filtersToUse, questionId);
  };

  const handleCloseSummarizationModal = () => {
    modalState.closeSummarizationModal();
  };

  const handleSummarizationSuccess = () => {
    modalState.closeSummarizationModal();
    setToastMessage("Саммаризация успешно создана");
    setToastVisible(true);
    // Вызываем onRefreshData если есть
    if (onRefreshData) {
      onRefreshData();
    }
  };

  // createQuestion вынесен в ./services/tableDataService.ts

  // Функция для обновления индексов колонок после вставки новой
  const updateColumnIndexesAfterInsert = async (
    insertIndex: number,
    direction: "left" | "right"
  ) => {
    try {
      // Получаем все активные вопросы, отсортированные по индексу
      const sortedQuestions = modeQuestions
        .filter((q) => q.is_active)
        .sort((a, b) => a.column_index - b.column_index);

      // Определяем, какие вопросы нужно обновить
      const questionsToUpdate = sortedQuestions.filter((q) => {
        if (direction === "left") {
          // При вставке слева обновляем все вопросы с индексом >= insertIndex
          return q.column_index >= insertIndex;
        } else {
          // При вставке справа обновляем все вопросы с индексом >= insertIndex
          // (включая колонку, которая сейчас имеет этот индекс)
          return q.column_index >= insertIndex;
        }
      });

      // Обновляем индексы через API
      const updatePromises = questionsToUpdate.map((question) => {
        const newIndex = question.column_index + 1;

        return updateQuestionIndexApi(question.id, newIndex);
      });

      await Promise.all(updatePromises);
    } catch (error) {
      throw error;
    }
  };

  const handleCreateColumn = async (data: {
    name: string;
    index: number;
    reportId?: number;
    question: string | null;
    context: string | null;
    answer_format: string;
    answer_type: string;
    answer_options?: string[] | null;
    variant_colors?: Record<string, string> | null;
    formula?: string;
    calc_type?: string;
    is_active?: boolean;
    data: {
      frontend: {
        css: {
          width: number;
          fixed: boolean;
          filled: boolean;
          inversion: boolean;
        };
      };
    };
  }) => {
    try {
      // Сохраняем текущую позицию скролла перед созданием колонки
      if (scrollContainerRef.current) {
        savedScrollPositionRef.current = scrollContainerRef.current.scrollLeft;
      }

      let actualIndex = data.index;
      let direction: "left" | "right" | null = null;

      // Если есть контекст создания, определяем правильный индекс
      if (
        columnCreationContext.targetIndex !== null &&
        columnCreationContext.direction
      ) {
        direction = columnCreationContext.direction;

        if (direction === "left") {
          // Создаем слева от целевой колонки
          actualIndex = columnCreationContext.targetIndex;
        } else if (direction === "right") {
          // Создаем справа от целевой колонки
          actualIndex = columnCreationContext.targetIndex + 1;
        }
      }

      // Создаем вопрос с правильным индексом
      const questionData = {
        ...data,
        index: actualIndex,
      };

      // Выполняем API запрос для создания
      await createQuestionApi(questionData as Parameters<typeof createQuestionApi>[0]);

      // Если создаем в контексте (слева или справа), обновляем индексы других колонок
      if (direction) {
        await updateColumnIndexesAfterInsert(actualIndex, direction);
      }

      // Обновляем вопросы из API без toggle isLoadingModeData
      if (reportId) {
        await refreshModeQuestionsFromApi(reportId);
      }

      // Очищаем контекст создания
      setColumnCreationContext({
        targetColumnId: null,
        direction: null,
        targetIndex: null,
      });

      modalState.closeColumnModal();
      setToastMessage(`Колонка "${data.name}" успешно создана!`);
      setToastVisible(true);
    } catch (error) {
      setToastMessage(
        `Ошибка при создании колонки: ${
          error instanceof Error ? error.message : "Неизвестная ошибка"
        }`
      );
      setToastVisible(true);
      // Очищаем сохраненную позицию при ошибке
      savedScrollPositionRef.current = null;
    }
  };

  // Функция для редактирования колонки
  const handleEditColumn = (columnId: string) => {
    // Находим вопрос по columnId
    const questionId = columnId.startsWith("col-question-")
      ? parseInt(columnId.replace("col-question-", ""))
      : null;

    if (questionId) {
      const question = modeQuestions.find((q) => q.id === questionId);
      if (question) {
        // Парсим CSS настройки из question.data
        let cssSettings = null;
        if (question.data) {
          try {
            const parsedData = JSON.parse(question.data);
            cssSettings = parsedData?.frontend?.css;
          } catch (error) {
          }
        } else {
        }

        modalState.openEditModal({
          name: question.short_name,
          index: question.column_index,
          question: question.question_text,
          context: question.context,
          answer_format: question.answer_format || undefined,
          answer_type: question.answer_type || undefined,
          answer_options: question.answer_options
            ? JSON.parse(question.answer_options)
            : undefined,
          coloring_enabled: question.variant_colors ? true : false,
          variant_colors: question.variant_colors
            ? JSON.parse(question.variant_colors)
            : undefined,
          calc_type: question.calc_type || undefined,
          formula: question.formula || undefined,
          data: cssSettings
            ? {
                frontend: {
                  css: cssSettings,
                },
              }
            : undefined,
        });
        modalState.closeColumnMenu();
      }
    }
  };

  // updateQuestion вынесен в ./services/tableDataService.ts

  // Функция для сохранения изменений колонки
  const handleUpdateColumn = async (data: {
    name: string;
    index: number;
    reportId?: number;
    question: string | null;
    context: string | null;
    answer_format: string;
    answer_type: string;
    answer_options?: string[] | null;
    variant_colors?: Record<string, string> | null;
    formula?: string;
    calc_type?: string;
    is_active?: boolean;
    data: {
      frontend: {
        css: {
          width: number;
          fixed: boolean;
          filled: boolean;
          inversion: boolean;
        };
      };
    };
  }) => {
    if (!modalState.editingQuestion) {
      return;
    }

    try {
      // Находим ID вопроса для обновления
      const questionId = modalState.editingQuestion.index;
      const question = modeQuestions.find((q) => q.column_index === questionId);

      if (!question) {
        throw new Error("Вопрос не найден для обновления");
      }

      // Выполняем API запрос для обновления
      await updateQuestionApi(question.id, data as Parameters<typeof updateQuestionApi>[1]);

      // Обновляем локальное состояние
      setColumnOrder((prevColumns) => {
        const newColumns = prevColumns.map((col) => {
          if (col.id === `col-question-${modalState.editingQuestion!.index}`) {
            return {
              ...col,
              title: data.name,
            };
          }
          return col;
        });
        localStorage.setItem("tableColumnOrder", JSON.stringify(newColumns));
        return newColumns;
      });

      // Обновляем вопросы из API без toggle isLoadingModeData
      if (reportId) {
        await refreshModeQuestionsFromApi(reportId);
      }

      modalState.closeEditModal();
      setToastMessage(`Колонка "${data.name}" успешно обновлена!`);
      setToastVisible(true);
    } catch (error) {
      setToastMessage(
        `Ошибка при обновлении колонки: ${
          error instanceof Error ? error.message : "Неизвестная ошибка"
        }`
      );
      setToastVisible(true);
    }
  };

  // Функция для отмены редактирования
  const handleCancelColumnEdit = () => {
    modalState.closeEditModal();
  };

  // Функция для получения занятых индексов с учетом контекста создания
  const getExistingIndexes = () => {
    let indexes = modeQuestions.map((q) => q.column_index);

    // Если есть контекст создания, добавляем временный индекс
    if (
      columnCreationContext.targetIndex !== null &&
      columnCreationContext.direction
    ) {
      const targetIndex = columnCreationContext.targetIndex;

      if (columnCreationContext.direction === "left") {
        // При создании слева добавляем индекс целевой колонки
        indexes.push(targetIndex);
      } else if (columnCreationContext.direction === "right") {
        // При создании справа добавляем индекс после целевой колонки
        indexes.push(targetIndex + 1);
      }
    }

    return indexes;
  };

  // Обработчики для модального окна выбора limit
  const handleOpenLimitModal = () => {
    modalState.openLimitModal();
  };

  const handleLimitChange = (newLimit: number) => {
    // Не выполняем действие, если выбран тот же лимит, что уже активен
    if (newLimit === limit) {
      modalState.closeLimitModal();
      return;
    }
    
    if (onLimitChange) {
      onLimitChange(newLimit);
    }
    modalState.closeLimitModal();
  };

  // Закрытие модального окна limit при клике вне его области
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (modalState.isLimitModalOpen && !target.closest(".limit-modal-container")) {
        modalState.closeLimitModal();
      }
    };

    if (modalState.isLimitModalOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [modalState.isLimitModalOpen]);

  // Функция для обработки клика на ячейку
  const handleCellClick = (
    rowIndex: number,
    columnId: string,
    hasOverflow: boolean
  ) => {
    if (!hasOverflow) return;

    const newExpandedRows = new Set(expandedRows);

    if (expandedRows.has(rowIndex)) {
      // Если строка уже расширена, сворачиваем её
      newExpandedRows.delete(rowIndex);
      setSelectedCell(null);
    } else {
      // Расширяем строку
      newExpandedRows.add(rowIndex);
      setSelectedCell({ rowIndex, columnId });
    }

    setExpandedRows(newExpandedRows);
  };

  // Функция для раскрытия/сворачивания всех строк
  const handleExpandAllRows = () => {
    if (expandedRows.size === tableRowsData.length) {
      // Если все строки развернуты, сворачиваем их
      setExpandedRows(new Set());
      setSelectedCell(null);
    } else {
      // Разворачиваем все строки
      const allRowIndexes = Array.from(
        { length: tableRowsData.length },
        (_, i) => i
      );
      setExpandedRows(new Set(allRowIndexes));
      // Убираем выбранную ячейку, так как теперь развернуты все строки
      setSelectedCell(null);
    }
  };

  // Обработчик клика на точки в колонке индексов
  const handleDotsClick = (event: React.MouseEvent, taskIndex: number) => {
    event.stopPropagation();

    const rect = event.currentTarget.getBoundingClientRect();
    const position = {
      x: rect.right + 8, // Смещение на 8px вправо от иконки
      y: rect.top,
    };

    modalState.openTaskActionsModal(position, taskIndex);
  };

  // Обработчики действий модального окна
  const handleCloseTaskActions = () => {
    modalState.closeTaskActionsModal();
  };

  const handleDeleteTask = () => {
    if (modalState.taskActionsModal.taskIndex !== null) {
      setToastMessage(
        `Задача ${modalState.taskActionsModal.taskIndex + 1 + calculatedOffset} удалена`
      );
      setToastVisible(true);
      // Здесь можно добавить логику удаления задачи
    }
    handleCloseTaskActions();
  };

  // Функция для удаления колонки через API
  const handleDeleteColumn = async () => {
    if (!modalState.columnMenu.columnId) {
      return;
    }

    try {
      // Извлекаем ID вопроса из columnId (формат: "col-question-{id}")
      const questionId = modalState.columnMenu.columnId.startsWith("col-question-")
        ? parseInt(modalState.columnMenu.columnId.replace("col-question-", ""))
        : null;

      if (!questionId) {
        setToastMessage("Ошибка: не удалось определить ID колонки");
        setToastVisible(true);
        return;
      }

      await patchToApi(`/mode_questions/${questionId}`, { is_active: false });

      // Сохраняем позицию скролла
      const scrollPos = scrollContainerRef.current?.scrollLeft ?? null;

      // Обновляем локальное состояние напрямую
      // НЕ используем loadModeData — он:
      // 1. Ставит isLoadingModeData=true → контейнер таблицы unmount → scroll=0
      // 2. В view mode (isMain) берёт stale batchQuestions → таблица не обновляется
      setModeQuestions(prev => prev.filter(q => q.id !== questionId));
      setColumnVisibility(prev => {
        const updated = { ...prev };
        delete updated[`col-question-${questionId}`];
        return updated;
      });

      // Восстановление скролла после каскадных ре-рендеров
      if (scrollPos !== null && scrollPos > 0) {
        requestAnimationFrame(() => {
          if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollLeft = scrollPos;
          }
        });
        setTimeout(() => {
          if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollLeft = scrollPos;
          }
        }, 200);
      }

      setToastMessage("Колонка удалена");
      setToastVisible(true);
    } catch (error) {
      setToastMessage(
        `Ошибка при удалении колонки: ${
          error instanceof Error ? error.message : "Неизвестная ошибка"
        }`
      );
      setToastVisible(true);
    }
  };

  const handleTranscribeTask = () => {
    if (modalState.taskActionsModal.taskIndex !== null) {
      // Определяем taskId из правильного источника данных
      let taskId: number;

      if (reportId && tableRowsData.length > 0) {
        // Используем новые данные
        const rowData = tableRowsData[modalState.taskActionsModal.taskIndex];
        if (rowData) {
          taskId = rowData.task_id;
        } else {
          return;
        }
      } else {
        // Fallback к старым данным
        const task = analysisResults[modalState.taskActionsModal.taskIndex];
        if (task) {
          taskId = task.id;
        } else {
          return;
        }
      }

      // Получаем позицию для открытия модального окна рядом с текущим
      const position = {
        x: Math.min(
          modalState.taskActionsModal.position?.x || 0 + 210,
          window.innerWidth - 520
        ), // 210 = ширина текущего меню + отступ, 520 = ширина модального окна + отступ
        y: Math.min(
          modalState.taskActionsModal.position?.y || 0,
          window.innerHeight - 620
        ), // 620 = высота модального окна + отступ
      };

      // Открываем модальное окно транскрибации
      modalState.openTranscriptionModal(`Task ${taskId}`, taskId, position);
    }
    handleCloseTaskActions();
  };

  const handleArchiveTask = async () => {
    if (modalState.taskActionsModal.taskIndex !== null && onArchiveTask) {
      try {
        // Определяем источник данных
        let taskId: number;
        let isCurrentlyArchived: boolean;

        if (reportId && tableRowsData.length > 0) {
          // Используем новые данные
          const rowData = tableRowsData[modalState.taskActionsModal.taskIndex];
          if (rowData) {
            taskId = rowData.task_id;
            isCurrentlyArchived = rowData.is_archived;
          } else {
            return;
          }
        } else {
          // Fallback к старым данным
          const task = analysisResults[modalState.taskActionsModal.taskIndex];
          if (task) {
            taskId = task.id;
            isCurrentlyArchived = task.is_archived;
          } else {
            return;
          }
        }

        const newArchivedStatus = !isCurrentlyArchived;

        const success = await onArchiveTask(taskId, newArchivedStatus);

        if (success) {
          // Определяем, должен ли элемент быть видимым после изменения статуса
          // Если showArchived не определен, показываем все элементы
          const shouldBeVisible =
            showArchived === undefined || newArchivedStatus === showArchived;

          if (shouldBeVisible) {
            // Обновляем локальное состояние, если элемент должен остаться видимым
            if (reportId && tableRowsData.length > 0) {
              setTableRowsData((prev) => {
                const updated = prev.map((row, index) =>
                  index === modalState.taskActionsModal.taskIndex
                    ? { ...row, is_archived: newArchivedStatus }
                    : row
                );
                return updated;
              });
            }

            // Обновляем локальную копию analysisResults для синхронизации
            setLocalAnalysisResults((prev) =>
              prev.map((result, index) =>
                index === modalState.taskActionsModal.taskIndex
                  ? { ...result, is_archived: newArchivedStatus }
                  : result
              )
            );
          } else {
            // Удаляем элемент из таблицы, если его новый статус не соответствует фильтру
            if (reportId && tableRowsData.length > 0) {
              setTableRowsData((prev) => {
                const filtered = prev.filter(
                  (_, index) => index !== modalState.taskActionsModal.taskIndex
                );
                return filtered;
              });
            }

            // Удаляем из локальной копии analysisResults
            setLocalAnalysisResults((prev) =>
              prev.filter((_, index) => index !== modalState.taskActionsModal.taskIndex)
            );
          }

          const actionText = newArchivedStatus
            ? "архивирована"
            : "разархивирована";
          setToastMessage(
            `Задача ${
              modalState.taskActionsModal.taskIndex + 1 + calculatedOffset
            } ${actionText}`
          );
          setToastVisible(true);
        } else {
          setToastMessage("Ошибка при изменении статуса архивации");
          setToastVisible(true);
        }
      } catch (error) {
        setToastMessage("Ошибка при изменении статуса архивации");
        setToastVisible(true);
      }
    }
    handleCloseTaskActions();
  };

  const handleHistoryTask = () => {
    if (modalState.taskActionsModal.taskIndex !== null) {
      setToastMessage(
        `Открыта история для задачи ${
          modalState.taskActionsModal.taskIndex + 1 + calculatedOffset
        }`
      );
      setToastVisible(true);
      // Здесь можно добавить логику открытия истории
    }
    handleCloseTaskActions();
  };

  // Обработчик выбора отчета
  const handleReportSelect = (reportId: number) => {
    // Закрываем popover
    modalState.closeReportSelectModal();

    // Если есть callback для родительского компонента, вызываем его
    if (onReportSelect) {
      onReportSelect(reportId);
    }

    // Перенаправляем на страницу отчета
    navigate(`/reports/${reportId}`);
  };

  // Обработчики для панели фильтров
  const handleCloseFilterPanel = () => {
    modalState.closeFilterPanel();
    // Состояние вида сохраняется, чтобы при повторном открытии панели
    // активный вид остался выбранным

    // TODO: Здесь можно добавить логику для сохранения текущего состояния
    // если нужно синхронизировать с сервером
  };

  const handleOpenFilterPanel = () => {
    modalState.openFilterPanel();
    // При открытии панели фильтров восстанавливается последний выбранный вид

    // TODO: Здесь можно добавить логику для восстановления настроек колонок
    // если выбран конкретный вид (не "Текущий +")
    if (activeViewId && !isCurrentViewPlus && reportId) {
      // TODO: Загрузить и применить настройки колонок для выбранного вида
    }
  };

  const handleCreateView = () => {
    setToastMessage("Новый вид создан!");
    setToastVisible(true);
    // Панель фильтров остается открытой после создания вида
  };

  // Функции для управления видом
  const handleViewSelect = (
    viewId: number | null,
    isCurrentPlus: boolean,
    columnDisplays?: any[]
  ) => {
    setActiveViewId(viewId);
    setIsCurrentViewPlus(isCurrentPlus);

    // ВАЖНО: Уведомляем ReportView о выборе вида
    if (onViewSelect) {
      onViewSelect(viewId, isCurrentPlus);
    }

    // Если выбран конкретный вид (не "Текущий +"), применяем его настройки
    if (viewId && !isCurrentPlus && reportId) {
      if (columnDisplays && columnDisplays.length > 0) {
        applyColumnVisibilitySettings(columnDisplays);
      }
    } else if (isCurrentPlus) {
      // Показываем все колонки по умолчанию
      const defaultVisibility: Record<string, boolean> = {};
      modeQuestions.forEach((question) => {
        defaultVisibility[`col-question-${question.id}`] = true;
      });

      setColumnVisibility(defaultVisibility);
      if (onColumnVisibilitySettingsChange) {
        onColumnVisibilitySettingsChange(defaultVisibility);
      }
    }
  };

  const handleViewSaved = () => {
    // Обновляем состояние после сохранения вида
    setToastMessage("Вид успешно сохранен");
    setToastVisible(true);

    // Вызываем колбэк для обновления данных в родительском компоненте
    if (onViewSaved) {
      onViewSaved();
    }
  };

  // Обработчик изменения видимости колонки
  const handleColumnVisibilityChange = (
    columnId: string,
    isVisible: boolean
  ) => {
    setColumnVisibility((prev) => {
      const newVisibility = {
        ...prev,
        [columnId]: isVisible,
      };

      return newVisibility;
    });
  };

  // Обработчик клика на иконку транскрибации
  const handleTranscriptionClick = (
    event: React.MouseEvent,
    taskIdString: string
  ) => {
    event.stopPropagation();

    // Преобразуем строку в число
    const taskId = parseInt(taskIdString, 10);
    if (isNaN(taskId)) {
      return;
    }

    // Toggle: если модалка уже открыта для этого taskId, закрываем
    if (
      modalState.transcriptionModal.isOpen &&
      modalState.transcriptionModal.taskId === taskId
    ) {
      modalState.closeTranscriptionModal();
      return;
    }

    // Получаем позицию клика для открытия модального окна рядом
    const rect = event.currentTarget.getBoundingClientRect();
    const position = {
      x: Math.min(rect.right + 10, window.innerWidth - 520), // 520 = ширина модального окна + отступ
      y: Math.min(rect.top, window.innerHeight - 620), // 620 = высота модального окна + отступ
    };

    modalState.openTranscriptionModal(`Task ${taskId}`, taskId, position);
  };

  // Обработчик закрытия модального окна транскрибации
  const handleCloseTranscription = () => {
    modalState.closeTranscriptionModal();
  };

  // Компонент pop-over'а выбора отчета

  // Функция для получения высоты строки
  const getRowHeight = (rowIndex: number): string => {
    return expandedRows.has(rowIndex) ? "auto" : "95px";
  };

  // Функция для получения стилей ячейки
  const getCellStyles = (rowIndex: number, columnId: string, isHighlighted: boolean = false): string => {
    const isSelected =
      selectedCell?.rowIndex === rowIndex &&
      selectedCell?.columnId === columnId;
    const isRowExpanded = expandedRows.has(rowIndex);

    // В расширенной строке все ячейки имеют минимальную высоту 95px и растягиваются по содержимому
    const heightClasses = isRowExpanded ? "min-h-[95px] h-auto" : "h-[95px]";

    // Для выбранных ячеек используем синие границы с отрицательными margin'ами и z-index для предотвращения наложения
    // Для подсвеченных ячеек используем желтые границы и фон
    let borderClass = "border-r border-b border-[#EBEDF1]";
    let bgClass = "bg-white";
    
    if (isSelected) {
      borderClass = "border border-[#0177FB] relative -ml-px mt-[-1px] w-[calc(100%+20px)]";
    } else if (isHighlighted) {
      borderClass = "border border-[#FFBB38] relative -ml-px mt-[-1px] w-[calc(100%+20px)]";
      bgClass = "bg-[#FFF8F1]";
    }

    return `${heightClasses} w-full p-[10px] ${bgClass} ${borderClass} flex flex-col justify-start min-w-0`;
  };

  // Функция для получения стилей фона ячейки при hover на заголовок колонки
  // Hover эффект теперь обрабатывается контейнером с фоном, поэтому всегда возвращаем пустой объект
  const getColumnHoverStyles = (_columnId: string): React.CSSProperties => {
    return {};
  };

  // Функция для получения стилей ячейки с особым паддингом (для Rating и SaleChance)
  const getCellStylesWithPadding = (
    rowIndex: number,
    columnId: string,
    padding: string = "p-[10px]",
    isHighlighted: boolean = false
  ): string => {
    const isSelected =
      selectedCell?.rowIndex === rowIndex &&
      selectedCell?.columnId === columnId;
    const isRowExpanded = expandedRows.has(rowIndex);

    const heightClasses = isRowExpanded ? "min-h-[95px] h-auto" : "h-[95px]";

    // Для выбранных ячеек используем синие границы с отрицательными margin'ами и z-index для предотвращения наложения
    // Для подсвеченных ячеек используем желтые границы и фон (включая expanded состояние)
    let borderClass = "border-r border-b border-[#EBEDF1]";
    let bgClass = "bg-white";
    
    if (isSelected) {
      borderClass = "border border-[#0177FB] relative z-10 -m-px";
    } else if (isHighlighted) {
      borderClass = "border border-[#FFBB38] relative z-10 -m-px";
      bgClass = "bg-[#FFF8F1]";
    }

    return `${heightClasses} w-full ${padding} ${bgClass} ${borderClass} flex items-center justify-center min-w-0`;
  };

  // Функция для подсветки текста в ячейке
  const highlightText = (text: string, query: string): React.ReactNode => {
    if (!query || !text) return text;

    const queryLower = query.toLowerCase();
    const textLower = text.toLowerCase();
    const index = textLower.indexOf(queryLower);

    if (index === -1) return text;

    const before = text.substring(0, index);
    const match = text.substring(index, index + query.length);
    const after = text.substring(index + query.length);

    return (
      <>
        {before}
        <span style={{ color: '#FFBB38' }}>{match}</span>
        {after}
      </>
    );
  };

  // Функция для рендеринга ячейки на основе типа вопроса
  const renderModeCell = (
    rowIndex: number,
    question: ModeQuestion,
    answer: string | undefined,
    columnId: string,
    columnWidth?: number,
    isHighlighted: boolean = false,
    searchQuery: string = "",
    isSelectedFromPanel: boolean = false,
    integrationServiceName?: string
  ) => {
    // Проверяем display_format для форматирования времени
    let displayFormat: string | null = null;
    try {
      if (question.data) {
        const parsedData = JSON.parse(question.data);
        displayFormat = parsedData?.frontend?.display_format || null;
      }
    } catch (error) {
      // Игнорируем ошибки парсинга
    }

    const processedAnswer = answer
      ? processAnswerValue(answer, question.answer_format, question.answer_type)
      : "";

    // Если display_format === "duration", форматируем как время
    if (displayFormat === "duration" && answer) {
      const seconds = parseFloat(answer);
      if (!isNaN(seconds)) {
        return (
          <div
            className={getCellStylesWithPadding(rowIndex, columnId, "p-[10px]", isHighlighted)}
            style={{
              ...getColumnHoverStyles(columnId),
              ...(isSelectedFromPanel ? {
                boxShadow: '0px 0px 4px 0px #FB740180'
              } : {})
            }}
            onClick={() => handleCellClick(rowIndex, columnId, false)}
          >
            <DurationCell value={seconds} />
          </div>
        );
      }
    }

    // Если тип date, форматируем дату и время
    if (question.answer_type === "date") {
      // Проверка на пустое значение для date типа
      if (!answer || isEmptyValue(answer)) {
        const isRowExpanded = expandedRows.has(rowIndex);
        const heightClasses = isRowExpanded ? "min-h-[95px] h-auto" : "h-[95px]";

        return (
          <div
            className={`${heightClasses} w-full bg-white border-r border-b border-[#EBEDF1] flex items-center justify-center`}
            style={getColumnHoverStyles(columnId)}
          >
            {/* Пустая ячейка */}
          </div>
        );
      }

      return (
        <div
          className={getCellStyles(rowIndex, columnId, isHighlighted) + " justify-center"}
          style={{
            ...getColumnHoverStyles(columnId),
            ...(isSelectedFromPanel ? {
              boxShadow: '0px 0px 4px 0px #FB740180'
            } : {})
          }}
          onClick={() => handleCellClick(rowIndex, columnId, false)}
        >
          <DateTimeCell value={answer} />
        </div>
      );
    }

    // Если тип percent, всегда обрабатываем как процент (даже если % отсутствует в исходном значении)
    if (question.answer_type === "percent") {
      // processAnswerValue уже обработал значение корректно
      // (добавил % только для чисел, оставил пустые значения как есть)
      const finalPercentageValue = processedAnswer;
      
      const percentageGradientStyle = getPercentageCellGradientStyle(
        finalPercentageValue,
        question
      );
      const percentageBackgroundColor = percentageGradientStyle.backgroundColor;

      return (
        <div
          className={getCellStylesWithPadding(rowIndex, columnId, "p-[10px]", isHighlighted)}
          style={{
            ...getColumnHoverStyles(columnId),
            ...(isSelectedFromPanel ? {
              boxShadow: '0px 0px 4px 0px #FB740180'
            } : {})
          }}
          onClick={() => handleCellClick(rowIndex, columnId, false)}
        >
          <div className="w-full h-full flex items-center justify-center">
            <PercentageValue
              value={finalPercentageValue}
              backgroundColor={percentageBackgroundColor}
              columnWidth={columnWidth}
            />
          </div>
        </div>
      );
    }

    // Проверяем, является ли значение процентным (только если формат НЕ number и значение содержит %)
    const normalizedFormatForPercent = normalizeAnswerFormat(question.answer_format);
    if (
      normalizedFormatForPercent !== "number" &&
      isPercentageValue(processedAnswer)
    ) {
      const percentageGradientStyle = getPercentageCellGradientStyle(
        processedAnswer,
        question
      );
      const percentageBackgroundColor = percentageGradientStyle.backgroundColor;

      return (
        <div
          className={getCellStylesWithPadding(rowIndex, columnId, "p-[10px]", isHighlighted)}
          style={{
            ...getColumnHoverStyles(columnId),
            ...(isSelectedFromPanel ? {
              boxShadow: '0px 0px 4px 0px #FB740180'
            } : {})
          }}
          onClick={() => handleCellClick(rowIndex, columnId, false)}
        >
          <div className="w-full h-full flex items-center justify-center">
            <PercentageValue
              value={processedAnswer}
              backgroundColor={percentageBackgroundColor}
              columnWidth={columnWidth}
            />
          </div>
        </div>
      );
    }

    // Обработка answer_type: list_of_values - разбиваем текст по паттерну "число. текст" или маркерам ненумерованного списка
    if (question.answer_type === "list_of_values") {
      // Проверка на пустое значение для list_of_values
      if (isEmptyValue(processedAnswer)) {
        const isRowExpanded = expandedRows.has(rowIndex);
        const heightClasses = isRowExpanded ? "min-h-[95px] h-auto" : "h-[95px]";
        
        return (
          <div
            className={`${heightClasses} w-full bg-white border-r border-b border-[#EBEDF1] flex items-center justify-center`}
            style={getColumnHoverStyles(columnId)}
          >
            {/* Пустая ячейка */}
          </div>
        );
      }
      
      // Нормализуем формат для определения типа списка
      const normalizedFormat = normalizeAnswerFormat(question.answer_format);
      
      // Если формат - ненумерованный список, обрабатываем как ненумерованный
      if (normalizedFormat === "unordered_list") {
        const hasUnorderedOverflow = hasUnorderedListOverflow(
          processedAnswer,
          columnWidth
        );
        return (
          <div
            className={getCellStyles(rowIndex, columnId, isHighlighted)}
            onClick={() =>
              handleCellClick(rowIndex, columnId, hasUnorderedOverflow)
            }
            style={{
              cursor: hasUnorderedOverflow ? "pointer" : "default",
              ...getColumnHoverStyles(columnId),
              ...(isSelectedFromPanel ? {
                boxShadow: '0px 0px 4px 0px #FB740180'
              } : {})
            }}
          >
            <div className="min-w-0 w-full">
              {renderUnorderedListWithLimit(
                processedAnswer,
                5,
                expandedRows.has(rowIndex),
                columnWidth
              )}
            </div>
          </div>
        );
      }
      
      // Иначе обрабатываем как нумерованный список
      // Разбиваем текст на элементы списка по паттерну "число. текст"
      // Пример: "1. Да работает 2. Ответ получен 3. Анализ завершен"
      const parseListOfValues = (text: string): string => {
        // Проверяем, не является ли текст уже отформатированным (содержит переносы строк с паттерном "число. ")
        // Если текст уже содержит переносы строк с нумерацией, возвращаем как есть
        const alreadyFormattedPattern = /\n\s*\d+\.\s+/;
        if (alreadyFormattedPattern.test(text)) {
          return text;
        }

        // Находим все позиции, где начинается новый элемент списка
        // Используем более строгий паттерн, чтобы избежать ложных срабатываний:
        // - Перед числом не должно быть цифры (negative lookbehind)
        // - После точки должен быть пробел (не цифра, чтобы не срабатывать на "2.50")
        // - Перед числом должен быть пробел или начало строки
        const matches: Array<{ index: number; number: string }> = [];
        
        // Используем проверку контекста вместо lookbehind для совместимости
        // Ищем паттерн "число. " и проверяем, что перед числом нет цифры
        const regex = /(\d+)\.\s+/g;
        let match;

        while ((match = regex.exec(text)) !== null) {
          const matchIndex = match.index;
          const number = match[1];
          
          // Проверяем, что перед числом нет цифры (чтобы не срабатывать на "2.50" в "Цена 2.50 рублей")
          // Проверяем символ перед совпадением
          const charBefore = matchIndex > 0 ? text[matchIndex - 1] : '';
          const isStartOfLine = matchIndex === 0 || text[matchIndex - 1] === '\n' || text[matchIndex - 1] === ' ';
          
          // Regex уже требует пробел после точки (\s+), поэтому дополнительная проверка не нужна
          // Но проверим, что перед числом нет цифры (чтобы не срабатывать на числа внутри текста)
          const isValidMatch = isStartOfLine || (!/\d/.test(charBefore));
          
          if (isValidMatch) {
            matches.push({
              index: matchIndex,
              number: number,
            });
          }
        }

        // Если не нашли совпадений или нашли только одно, возвращаем исходный текст
        // (одно совпадение может быть случайным числом в тексте)
        if (matches.length <= 1) {
          return text;
        }

        // Разбиваем текст на части между элементами списка
        const parts: string[] = [];
        for (let i = 0; i < matches.length; i++) {
          const currentMatch = matches[i];
          const nextMatch = matches[i + 1];
          
          // Берем текст от начала текущего элемента до начала следующего (или до конца)
          const startIndex = currentMatch.index;
          const endIndex = nextMatch ? nextMatch.index : text.length;
          const content = text.substring(startIndex, endIndex).trim();
          
          // Пропускаем пустые элементы (только номер без текста)
          if (content && content.length > currentMatch.number.length + 2) {
            parts.push(content);
          }
        }

        // Если после обработки осталось меньше 2 элементов, возвращаем исходный текст
        if (parts.length < 2) {
          return text;
        }

        // Объединяем части с переносами строк
        return parts.join("\n");
      };

      const formattedListText = parseListOfValues(processedAnswer);
      const hasNumberedOverflow = hasNumberedListOverflow(formattedListText);

      return (
        <div
          className={getCellStyles(rowIndex, columnId, isHighlighted)}
          onClick={() =>
            handleCellClick(rowIndex, columnId, hasNumberedOverflow)
          }
          style={{
            cursor: hasNumberedOverflow ? "pointer" : "default",
            ...(isSelectedFromPanel ? {
              boxShadow: '0px 0px 4px 0px #FB740180'
            } : {})
          }}
        >
          <div className="min-w-0 w-full">
            {renderNumberedListWithLimit(
              formattedListText,
              5,
              expandedRows.has(rowIndex),
              columnWidth
            )}
          </div>
        </div>
      );
    }

    // Нормализуем формат для корректной обработки различных вариантов написания
    const normalizedAnswerFormat = normalizeAnswerFormat(question.answer_format);
    
    // Если answer_type === "multiple_choice", обрабатываем как answer_variant
    // даже если answer_format равен null
    // Если answer_type === "integer", обрабатываем как number
    let finalAnswerFormat: string | null;
    if (question.answer_type === "multiple_choice") {
      finalAnswerFormat = "answer_variant";
    } else if (question.answer_type === "integer") {
      finalAnswerFormat = "number";
    } else {
      finalAnswerFormat = normalizedAnswerFormat;
    }

    switch (finalAnswerFormat) {
      case "number":
        // Проверяем, нужно ли применить градиент
        const gradientStyle = getCellGradientStyle(processedAnswer, question);
        const backgroundColor = gradientStyle.backgroundColor;

        return (
          <div
            className={getCellStylesWithPadding(rowIndex, columnId, "p-[10px]", isHighlighted)}
            style={{
              minWidth: 'fit-content',
              ...(isSelectedFromPanel ? {
                boxShadow: '0px 0px 4px 0px #FB740180'
              } : {})
            }}
            onClick={() => handleCellClick(rowIndex, columnId, false)}
          >
            <div className="w-full h-full flex items-center justify-center">
              <NumberValue
                value={processedAnswer}
                backgroundColor={backgroundColor}
                columnWidth={columnWidth}
              />
            </div>
          </div>
        );

      case "answer_variant":
        return (
          <div
            className={getCellStylesWithPadding(rowIndex, columnId, "p-[10px]", isHighlighted)}
            style={{
              minWidth: 'fit-content',
              ...(isSelectedFromPanel ? {
                boxShadow: '0px 0px 4px 0px #FB740180'
              } : {})
            }}
            onClick={() => handleCellClick(rowIndex, columnId, false)}
          >
            <div className="w-full h-full flex items-center justify-center">
              <AnswerVariant
                value={processedAnswer}
                variantColors={question.variant_colors}
                columnWidth={columnWidth}
              />
            </div>
          </div>
        );

      case "rating":
        // Проверка на пустое значение для rating
        if (isEmptyValue(processedAnswer)) {
          const isRowExpanded = expandedRows.has(rowIndex);
          const heightClasses = isRowExpanded ? "min-h-[95px] h-auto" : "h-[95px]";
          
          return (
            <div
              className={`${heightClasses} w-full bg-white border-r border-b border-[#EBEDF1] flex items-center justify-center`}
              style={getColumnHoverStyles(columnId)}
            >
              {/* Пустая ячейка */}
            </div>
          );
        }
        
        const ratingValue = parseInt(processedAnswer) || 0;
        return (
          <div
            className={getCellStylesWithPadding(rowIndex, columnId, "p-[10px]", isHighlighted)}
            style={{
              minWidth: 'fit-content',
              ...(isSelectedFromPanel ? {
                boxShadow: '0px 0px 4px 0px #FB740180'
              } : {})
            }}
            onClick={() => handleCellClick(rowIndex, columnId, false)}
          >
            <div className="w-full h-full flex items-center justify-center">
              <SaleChance value={ratingValue} />
            </div>
          </div>
        );

      case "numbered_list":
        // Проверка на пустое значение для numbered_list
        if (isEmptyValue(processedAnswer)) {
          const isRowExpanded = expandedRows.has(rowIndex);
          const heightClasses = isRowExpanded ? "min-h-[95px] h-auto" : "h-[95px]";
          
          return (
            <div
              className={`${heightClasses} w-full bg-white border-r border-b border-[#EBEDF1] flex items-center justify-center`}
              style={getColumnHoverStyles(columnId)}
            >
              {/* Пустая ячейка */}
            </div>
          );
        }
        
        const hasNumberedOverflow = hasNumberedListOverflow(processedAnswer);
        return (
          <div
            className={getCellStyles(rowIndex, columnId, isHighlighted)}
            onClick={() =>
              handleCellClick(rowIndex, columnId, hasNumberedOverflow)
            }
            style={{
              cursor: hasNumberedOverflow ? "pointer" : "default",
              ...getColumnHoverStyles(columnId),
              ...(isSelectedFromPanel ? {
                boxShadow: '0px 0px 4px 0px #FB740180'
              } : {})
            }}
          >
            <div className="min-w-0 w-full">
              {renderNumberedListWithLimit(
                processedAnswer,
                5,
                expandedRows.has(rowIndex),
                columnWidth
              )}
            </div>
          </div>
        );

      case "unordered_list":
        // Проверка на пустое значение для unordered_list
        if (isEmptyValue(processedAnswer)) {
          const isRowExpanded = expandedRows.has(rowIndex);
          const heightClasses = isRowExpanded ? "min-h-[95px] h-auto" : "h-[95px]";
          
          return (
            <div
              className={`${heightClasses} w-full bg-white border-r border-b border-[#EBEDF1] flex items-center justify-center`}
              style={getColumnHoverStyles(columnId)}
            >
              {/* Пустая ячейка */}
            </div>
          );
        }
        
        const hasUnorderedOverflow = hasUnorderedListOverflow(
          processedAnswer,
          columnWidth
        );
        return (
          <div
            className={getCellStyles(rowIndex, columnId, isHighlighted)}
            onClick={() =>
              handleCellClick(rowIndex, columnId, hasUnorderedOverflow)
            }
            style={{
              cursor: hasUnorderedOverflow ? "pointer" : "default",
              ...getColumnHoverStyles(columnId),
              ...(isSelectedFromPanel ? {
                boxShadow: '0px 0px 4px 0px #FB740180'
              } : {})
            }}
          >
            <div className="min-w-0 w-full">
              {renderUnorderedListWithLimit(
                processedAnswer,
                5,
                expandedRows.has(rowIndex),
                columnWidth
              )}
            </div>
          </div>
        );

      default:
        // Проверяем, является ли это форматом "number from X to Y"
        if (extractNumberRange(question.answer_format)) {
          const gradientStyle = getCellGradientStyle(processedAnswer, question);
          const backgroundColor = gradientStyle.backgroundColor;

          return (
            <div
              className={getCellStylesWithPadding(rowIndex, columnId, "p-[10px]", isHighlighted)}
              style={{
                ...getColumnHoverStyles(columnId),
                minWidth: 'fit-content',
                ...(isSelectedFromPanel ? {
                  boxShadow: '0px 0px 4px 0px #FB740180'
                } : {})
              }}
              onClick={() => handleCellClick(rowIndex, columnId, false)}
            >
              <div className="w-full h-full flex items-center justify-center">
                <NumberValue
                  value={processedAnswer}
                  backgroundColor={backgroundColor}
                  columnWidth={columnWidth}
                />
              </div>
            </div>
          );
        }

        // Проверяем, является ли это ссылкой (для answer_type === "string" и значение начинается с https)
        // Используем исходный answer для проверки, так как он точно не изменен
        if (question.answer_type === "string" && answer && isLinkValue(answer)) {
          return (
            <div
              className={getCellStylesWithPadding(rowIndex, columnId, "p-[10px]", isHighlighted)}
              style={{
                ...getColumnHoverStyles(columnId),
                maxWidth: '100%',
                overflow: 'hidden',
                ...(isSelectedFromPanel ? {
                  boxShadow: '0px 0px 4px 0px #FB740180'
                } : {})
              }}
              onClick={() => handleCellClick(rowIndex, columnId, false)}
            >
              <div className="w-full flex items-center justify-center min-w-0 max-w-full">
                <LinkValue
                  value={answer}
                  searchQuery={searchQuery}
                  integrationServiceName={integrationServiceName}
                />
              </div>
            </div>
          );
        }

        // text и другие форматы
        // Проверка на пустое значение для text (default case)
        if (isEmptyValue(processedAnswer)) {
          const isRowExpanded = expandedRows.has(rowIndex);
          const heightClasses = isRowExpanded ? "min-h-[95px] h-auto" : "h-[95px]";
          
          return (
            <div
              className={`${heightClasses} w-full bg-white border-r border-b border-[#EBEDF1] flex items-center justify-center`}
              style={getColumnHoverStyles(columnId)}
            >
              {/* Пустая ячейка */}
            </div>
          );
        }
        
        const hasOverflow = hasTextOverflow(processedAnswer, columnWidth);
        // Применяем подсветку для текстовых ячеек
        const cellStyles = getCellStyles(rowIndex, columnId, isHighlighted);
        return (
          <div
            className={cellStyles}
            onClick={() => handleCellClick(rowIndex, columnId, hasOverflow)}
            style={{
              cursor: hasOverflow ? "pointer" : "default",
              ...getColumnHoverStyles(columnId),
              ...(isSelectedFromPanel ? {
                boxShadow: '0px 0px 4px 0px #FB740180'
              } : {})
            }}
          >
            {expandedRows.has(rowIndex) ? (
              // В expanded состоянии разбиваем текст на строки с учетом ширины колонки
              <div className="text-cell-content">
                {(() => {
                  // Очищаем текст так же, как в renderTextWithColoredLastLine
                  const cleanedText = stripHtmlTags(processedAnswer)
                    .replace(/\r\n/g, " ")
                    .replace(/\n/g, " ")
                    .replace(/\r/g, " ")
                    .replace(/\t/g, " ")
                    .replace(/\s+/g, " ")
                    .trim();

                  if (!cleanedText) return null;

                  // Разбиваем текст на строки по словам (как в renderTextWithColoredLastLine)
                  const words = cleanedText.split(" ");
                  const avgCharWidth = 7.2; // Средняя ширина символа для Montserrat 12px
                  const availableWidth = (columnWidth || 220) - 20; // Вычитаем padding, используем 220 по умолчанию
                  const charsPerLine = Math.floor(availableWidth / avgCharWidth);

                  if (charsPerLine <= 0) {
                    return <div>{highlightText(cleanedText, searchQuery)}</div>;
                  }

                  const lines: string[] = [];
                  let currentLine = "";

                  for (const word of words) {
                    // Если слово само по себе длиннее строки, разбиваем его
                    if (word.length > charsPerLine) {
                      // Добавляем текущую строку, если она есть
                      if (currentLine.length > 0) {
                        lines.push(currentLine.trim());
                        currentLine = "";
                      }

                      // Разбиваем длинное слово на части
                      let remainingWord = word;
                      while (remainingWord.length > 0) {
                        const partLength = Math.min(charsPerLine, remainingWord.length);
                        const part = remainingWord.substring(0, partLength);
                        lines.push(part);
                        remainingWord = remainingWord.substring(partLength);
                      }
                    } else {
                      const testLine =
                        currentLine + (currentLine.length > 0 ? " " : "") + word;

                      if (testLine.length > charsPerLine && currentLine.length > 0) {
                        lines.push(currentLine.trim());
                        currentLine = word;
                      } else {
                        currentLine = testLine;
                      }
                    }
                  }

                  // Добавляем последнюю строку
                  if (currentLine.length > 0) {
                    lines.push(currentLine.trim());
                  }

                  // Если не удалось разбить, показываем как есть
                  if (lines.length === 0) {
                    lines.push(cleanedText);
                  }

                  return (
                    <div>
                      {lines.map((line, index) => (
                        <div key={index}>
                          {highlightText(line, searchQuery)}
                          {index < lines.length - 1 && <br />}
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="font-['Montserrat'] font-medium text-[12px] leading-[120%] text-[#415170] truncate min-w-0">
                {renderTextWithColoredLastLine(
                  processedAnswer,
                  5,
                  columnWidth,
                  searchQuery
                )}
              </div>
            )}
          </div>
        );
    }
  };

  // Компонент для отображения пустого состояния - нет отчетов
  const EmptyReportsState = () => {
    const navigate = useNavigate();

    const handleCreateReport = () => {
      navigate("/reports");
    };

    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] bg-white">
        <div className="text-center">
          <div className="mb-6">
            <svg
              width="80"
              height="80"
              viewBox="0 0 80 80"
              fill="none"
              className="mx-auto mb-4"
            >
              <rect width="80" height="80" rx="40" fill="#F6F6F6" />
              <path
                d="M25 35H55V45H25V35ZM25 50H55V60H25V50ZM30 20H50V30H30V20Z"
                fill="#BCBCBC"
              />
            </svg>
          </div>
          <h3 className="font-['Montserrat'] font-semibold text-[18px] text-[#415170] mb-2">
            У Вас пока нет отчетов
          </h3>
          <p className="font-['Montserrat'] text-[14px] text-[#67758F] mb-6 max-w-[300px]">
            Создайте свой первый отчет для анализа звонков и управления данными
          </p>
          <button
            onClick={handleCreateReport}
            className="bg-[#0177FB] hover:bg-[#0159C7] text-white font-['Montserrat'] font-medium text-[14px] px-6 py-3 rounded-[8px] transition-colors"
          >
            Создать отчет
          </button>
        </div>
      </div>
    );
  };

  // Компонент для отображения пустого состояния - нет колонок в отчете
  const EmptyColumnsState = () => {
    const navigate = useNavigate();

    const handleConfigureReport = () => {
      if (selectedReportId) {
        navigate(`/reports/${selectedReportId}?mode=edit`);
      }
    };

    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] bg-white">
        <div className="text-center">
          <div className="mb-6"></div>
          <p className="font-['Montserrat'] font-semibold text-[16px] text-[#415170] mb-2">
            Для отчета "{reportName}" нет колонок
          </p>
          <p className="font-['Montserrat'] text-[14px] text-[#67758F] mb-6">
            Настройте отчет и добавьте колонки для анализа звонков
          </p>
          <button
            onClick={handleConfigureReport}
            className="bg-[#0177FB] hover:bg-[#0159C7] text-white font-['Montserrat'] font-medium text-[14px] px-[12px] py-[6px] rounded-[6px] transition-colors"
          >
            Настроить отчет
          </button>
        </div>
      </div>
    );
  };

  // Компонент для отображения пустого состояния - нет проанализированных звонков (в центре таблицы)
  const EmptyAnswersState = () => {
    return (
      <div className="flex flex-col items-center justify-center py-[40px] px-[20px] bg-white rounded-[10px] shadow-sm">
        <div className="text-center">
          <p className="font-['Montserrat'] font-semibold text-[16px] text-[#415170] mb-2">
            Для отчета "{reportName}" пока нет проанализированных звонков
          </p>
          <p className="font-['Montserrat'] text-[14px] text-[#67758F]">
            Звонки будут отображаться здесь после их анализа системой
          </p>
        </div>
      </div>
    );
  };

  return (
    <div
      style={styles.container}
      className="h-full flex flex-col pt-[10px] relative"
    >
      {/* Основной контент */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
      {/* Заголовок таблицы */}
      {!hideHeader && (
        <TableHeaderComponent
          reportName={reportName}
          onReportNameClick={
            isMain && !isSummarizationMode
              ? () => modalState.isReportSelectModalOpen ? modalState.closeReportSelectModal() : modalState.openReportSelectModal()
              : undefined
          }
          onFilterClick={!isSummarizationMode ? handleOpenFilterPanel : undefined}
          isReportSelectOpen={modalState.isReportSelectModalOpen}
          renderReportSelectPopover={(buttonRef) => (
            <ReportSelector
              isOpen={modalState.isReportSelectModalOpen}
              onClose={() => modalState.closeReportSelectModal()}
              selectedReportId={selectedReportId}
              onReportSelect={handleReportSelect}
              companyId={companyId}
              userReports={userReports}
              isLoadingReports={isLoadingReports}
              reportsError={reportsError}
              buttonRef={buttonRef}
            />
          )}
          onExpandAllRows={handleExpandAllRows}
          isAllRowsExpanded={
            expandedRows.size === tableRowsData.length &&
            tableRowsData.length > 0
          }
          onBackClick={onBackClick || handleBackToReports}
          onEditModeToggle={onEditModeToggle}
          showEditButton={showEditButton}
          searchQuery={searchQuery}
          onSearchQueryChange={onSearchQueryChange}
        />
      )}

      {/* Overlay загрузки */}
      {(isLoading || isLoadingModeData) && (
        <div className="absolute inset-0 bg-white bg-opacity-80 flex items-center justify-center z-50">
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
              Загрузка...
            </span>
          </div>
        </div>
      )}

      {/* Проверка на пустое состояние - нет отчетов */}
      {!hideEmptyState &&
        !isLoading &&
        !isLoadingModeData &&
        !selectedReportId && // Если у нас есть выбранный отчет, не показываем пустое состояние
        <EmptyReportsState />}

      {/* Проверка на пустое состояние - нет колонок в отчете */}
      {!hideEmptyState &&
        !isLoading &&
        !isLoadingModeData &&
        selectedReportId &&
        modeQuestions.length === 0 && <EmptyColumnsState />}

      {/* Таблица - показывается если есть отчеты, выбранный отчет или отключена проверка пустого состояния И есть колонки */}
      {!isLoading &&
        !isLoadingModeData &&
        (hideEmptyState ||
          (selectedReportId && modeQuestions.length > 0) ||
          (!selectedReportId)) && (
          <>
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div
              ref={scrollContainerRef}
              style={styles.tableWrapper}
              className="no-visible-scrollbar focus:outline-none focus:ring-2 focus:ring-[#0177FB] focus:ring-opacity-50 relative flex-1 min-h-0 z-0 overflow-visible"
              onKeyDown={handleKeyDown}
              tabIndex={0}
            >
              {/* Проверка на пустое состояние - есть колонки, но нет ответов (показывается по центру таблицы) */}
              {!hideEmptyState &&
                reportId &&
                modeQuestions.length > 0 &&
                tableRowsData.length === 0 &&
                !isLoading &&
                !isLoadingModeData && (
                  <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
                    <div className="pointer-events-auto">
                      <EmptyAnswersState />
                    </div>
                  </div>
                )}

              <div className="flex">
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragStart={handleDragStart}
                  onDragOver={handleDragOver}
                  onDragEnd={handleDragEnd}
                >
                  <table
                    style={{
                      ...styles.table,
                      display: "block",
                      width: "max-content",
                      ...(showAddColumnButtons && modeQuestions.length > 0 
                        ? { boxShadow: "0px 0px 4px 0px #0177FB33" }
                        : {}
                      ),
                    }}
                    className="border-collapse border-none outline-none border-spacing-0 z-[100]"
                  >
                    <thead
                      style={{
                        ...styles.th,
                        backgroundColor: "transparent",
                        display: "block",
                      }}
                      className="sticky top-0 z-10"
                    >
                      <tr className={`border-none outline-none flex h-[58px] ${resizeZoneActiveOnColumn ? 'header-row-resizing' : ''}`} onMouseMove={handleHeaderRowMouseMove}>
                        <th
                          style={styles.firstCol}
                          className="p-0 border-none align-top sticky left-0 z-20"
                        >
                          <div className={`h-[58px] flex items-center justify-center border-r border-b border-t border-l transition-colors ${
                            isQuestionsLimitExceeded && !isMain
                              ? "bg-[#7685A1] cursor-not-allowed opacity-60" 
                              : "bg-[#0177FB] hover:bg-[#0159C7] cursor-pointer"
                          }`}>
                            <button
                              onClick={isQuestionsLimitExceeded && !isMain ? undefined : handleOpenColumnModal}
                              disabled={isQuestionsLimitExceeded && !isMain}
                              className={`relative z-50 w-[58px] h-[58px] text-white flex items-center justify-center rounded-tl-[10px] ${
                                isQuestionsLimitExceeded && !isMain ? "cursor-not-allowed" : ""
                              }`}
                            >
                              <img
                                src={isMain ? recoveryIcon : plusIcon}
                                alt={isMain ? "Обновить" : "Добавить"}
                                className="w-[20px] h-[20px]"
                              />
                            </button>
                          </div>
                        </th>

                        <SortableContext
                          items={columnOrder.map((col) => col.id)}
                          strategy={horizontalListSortingStrategy}
                        >
                          {columnOrder.map((column) => (
                            <SortableTableHeader
                              key={column.id}
                              column={column}
                              hoveredColumnId={hoveredColumnId}
                              setHoveredColumnId={setHoveredColumnId}
                              updateDragIconPosition={updateDragIconPosition}
                              onColumnDotsClick={handleColumnDotsClick}
                              handleColumnHeaderMouseLeave={
                                handleColumnHeaderMouseLeave
                              }
                              hoveredResizeColumn={hoveredResizeColumn}
                              resizeZoneActiveOnColumn={resizeZoneActiveOnColumn}
                              handleResizeStart={handleResizeStart}
                              isResizing={isResizing}
                              resizeLinePosition={resizeLinePosition}
                              resizeColumnId={resizeColumnId}
                              resizeVisualColumnId={resizeVisualColumnId}
                            />
                          ))}
                        </SortableContext>

                        {/* Overlay для визуализации перетаскивания - показываем всю колонку */}
                        <DragOverlay>
                          {activeId && activeColumn && (() => {
                            // Получаем вопрос для этой колонки
                            const questionId = activeColumn.id.startsWith("col-question-")
                              ? parseInt(activeColumn.id.replace("col-question-", ""))
                              : null;
                            const question = questionId ? modeQuestions.find((q) => q.id === questionId) : null;
                            
                            // Получаем данные строк для отображения ячеек
                            const rowsData = tableRowsData.length > 0 ? tableRowsData : localAnalysisResults;
                            
                            // Извлекаем ширину колонки
                            const columnWidth = parseInt(
                              String(activeColumn.width.width || "220px").replace("px", "")
                            ) || 220;
                            
                              return (
                              <div
                                style={{
                                  ...activeColumn.width,
                                  boxShadow: "0px 8px 24px rgba(0, 0, 0, 0.15)",
                                  borderRadius: "8px",
                                  overflow: "hidden",
                                  backgroundColor: "white",
                                  opacity: 0.95,
                                }}
                                className="border border-[#0177FB]"
                              >
                                {/* Заголовок колонки */}
                                <div className="bg-[#F5FAFF] border-b border-[#EBEDF1]">
                                  <TableHeader
                                    title={activeColumn.title}
                                    showDots={activeColumn.id !== "col-rating"}
                                    isDraggable={true}
                                    columnWidth={columnWidth}
                                    isDragging={true}
                                  />
                                </div>
                                
                                {/* Ячейки колонки - показываем все строки с ограничением высоты */}
                                {question && rowsData.length > 0 && (
                                  <div className="max-h-[1080px] overflow-y-auto">
                                    {rowsData.map((rowData, index) => {
                                      const answer = 'answers' in rowData 
                                        ? rowData.answers[questionId!] 
                                        : undefined;
                                      
                                      return (
                                        <div key={index} className="w-full">
                                          {renderModeCell(
                                            index,
                                            question,
                                            answer,
                                            activeColumn.id,
                                            columnWidth,
                                            false,
                                            "",
                                            false,
                                            integrationServiceName
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                                
                                {/* Если нет данных или вопроса, показываем только заголовок */}
                                {(!question || rowsData.length === 0) && (
                                  <div className="h-[95px] w-full p-[10px] bg-white border-b border-[#EBEDF1] flex items-center justify-center">
                                    <span className="font-['Montserrat'] font-medium text-[12px] text-[#BCBCBC]">
                                      Нет данных
                                    </span>
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </DragOverlay>
                      </tr>
                    </thead>
                    <tbody style={{ display: "block", minHeight: "400px" }}>
                      {/* Рендеринг данных из API вопросов и ответов */}
                      {reportId &&
                        (tableRowsData.length > 0 || localAnalysisResults.length > 0) &&
                        (() => {
                          return true;
                        })() &&
                        (tableRowsData.length > 0 ? tableRowsData : localAnalysisResults).map((rowData, index) => {
                          // Определяем task_id в зависимости от типа данных
                          const taskId = 'task_id' in rowData ? rowData.task_id : rowData.id;
                          
                          return (
                          <tr
                            key={taskId}
                            className={`border-none outline-none flex ${
                              expandedRows.has(index)
                                ? "items-stretch"
                                : "items-center"
                            }`}
                            style={{
                              height: getRowHeight(index),
                              minHeight: expandedRows.has(index)
                                ? "95px"
                                : "95px",
                            }}
                          >
                            <td
                              style={styles.firstCol}
                              className={`${
                                expandedRows.has(index)
                                  ? "min-h-[95px] h-auto"
                                  : "h-[95px]"
                              } p-0 text-center text-gray-500 font-medium bg-[#F6F6F6] border-r border-b border-l border-[#EBEDF1] sticky left-0 z-10 flex items-center justify-center`}
                            >
                              {/* Проверяем если это пустая строка (task_id < 0) */}
                              {taskId < 0 ? (
                                // Для пустых строк - только номер
                                <div className="w-full h-full flex items-center justify-center">
                                  <span
                                    className={`font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#415170]`}
                                  >
                                    {index + 1 + calculatedOffset}
                                  </span>
                                </div>
                              ) : (
                                // Для реальных строк - полный функционал
                                <div
                                  className={`w-full h-full flex flex-col items-center justify-between py-[6px] ${
                                    expandedRows.has(index) ? "py-3" : ""
                                  }`}
                                >
                                  {/* Иконка Dots сверху */}
                                  <div className="flex justify-center">
                                    <img
                                      src={dotsIcon}
                                      alt="Опции"
                                      className="w-5 h-5 cursor-pointer hover:opacity-70 transition-opacity"
                                      onClick={(e) => handleDotsClick(e, index)}
                                    />
                                  </div>

                                  {/* Иконка транскрипции по центру */}
                                  <div className="flex flex-col items-center justify-center flex-1">
                                    <img
                                      src={transcriptionIcon}
                                      alt="Транскрипция"
                                      className="w-5 h-5 cursor-pointer hover:opacity-70 transition-opacity"
                                      onClick={(e) =>
                                        handleTranscriptionClick(
                                          e,
                                          taskId.toString()
                                        )
                                      }
                                    />
                                  </div>

                                  {/* Номер снизу */}
                                  <div className="flex justify-center pb-1">
                                    <span
                                      className={`font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#415170]`}
                                    >
                                      {index + 1 + calculatedOffset}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </td>

                            {/* Рендерим ячейки на основе вопросов */}
                            {modeQuestions.length > 0 && columnOrder.map((column) => {
                              const questionId = column.id.startsWith(
                                "col-question-"
                              )
                                ? parseInt(
                                    column.id.replace("col-question-", "")
                                  )
                                : null;

                              if (!questionId) return null;

                              const question = modeQuestions.find(
                                (q) => q.id === questionId
                              );
                              if (!question) return null;

                              // Получаем ответ только если это TableRowData
                              const answer = 'answers' in rowData ? rowData.answers[questionId] : undefined;
                              

                              // Извлекаем ширину колонки
                              const columnWidth =
                                parseInt(
                                  String(column.width.width || "220px").replace(
                                    "px",
                                    ""
                                  )
                                ) || 220;

                              // Применяем смещение влево к ячейке, если колонка изменяет размер влево
                              const isColumnDragging = activeId === column.id;
                              const cellTransform = getCellTransform(column.id);
                              const cellStyle: React.CSSProperties = {
                                ...column.width,
                                opacity: isColumnDragging ? 0 : 1, // Полностью скрываем ячейки перетаскиваемой колонки
                                transform: cellTransform, // Всегда применяем (даже translateX(0)) для плавной анимации возврата
                                transition: activeId ? "transform 0.2s ease-out" : undefined, // Transition пока идёт drag
                                position: activeId && cellTransform !== "translateX(0)" ? "relative" as const : undefined,
                                zIndex: activeId && cellTransform !== "translateX(0)" ? 1 : undefined,
                              };

                              // Проверяем, нужно ли подсветить ячейку (используем хук useTableSearch)
                              const isHighlighted = isCellHighlighted(index, questionId);

                              // Проверяем, выбрана ли эта ячейка из панели (используем хук useTableSearch)
                              const isSelectedFromPanel = isCellSelectedFromPanel(index, questionId);

                              return (
                                <td
                                  key={column.id}
                                  data-row-index={index}
                                  data-column-id={column.id}
                                  style={cellStyle}
                                  className={`p-0 border-none flex ${
                                    expandedRows.has(index)
                                      ? "min-h-[95px] h-auto"
                                      : "h-[95px]"
                                  }`}
                                >
                                  {renderModeCell(
                                    index,
                                    question,
                                    answer,
                                    column.id,
                                    columnWidth,
                                    isHighlighted,
                                    debouncedSearchQuery,
                                    isSelectedFromPanel,
                                    integrationServiceName
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                          );
                        })}

                      {/* Fallback к старой логике если нет reportId */}
                      {!reportId &&
                        localAnalysisResults &&
                        localAnalysisResults.length > 0 &&
                        localAnalysisResults.map((result, index) => (
                          <tr
                            key={result.id}
                            className={`border-none outline-none flex ${
                              expandedRows.has(index)
                                ? "items-stretch"
                                : "items-center"
                            }`}
                            style={{
                              height: getRowHeight(index),
                              minHeight: expandedRows.has(index)
                                ? "95px"
                                : "95px",
                            }}
                          >
                            <td
                              style={styles.firstCol}
                              className={`${
                                expandedRows.has(index)
                                  ? "min-h-[95px] h-auto"
                                  : "h-[95px]"
                              } p-0 text-center text-gray-500 font-medium bg-[#F6F6F6] border-r border-b border-l border-[#EBEDF1] sticky left-0 z-10 flex items-center justify-center`}
                            >
                              {/* Проверяем если это пустая строка (id < 0) */}
                              {result.id < 0 ? (
                                // Для пустых строк - только номер
                                <div className="w-full h-full flex items-center justify-center">
                                  <span
                                    className={`font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#415170]`}
                                  >
                                    {index + 1 + calculatedOffset}
                                  </span>
                                </div>
                              ) : (
                                // Для реальных строк - полный функционал
                                <div
                                  className={`w-full h-full flex flex-col items-center justify-between py-[6px] ${
                                    expandedRows.has(index) ? "py-3" : ""
                                  }`}
                                >
                                  {/* Иконка Dots сверху */}
                                  <div className="flex justify-center">
                                    <img
                                      src={dotsIcon}
                                      alt="Опции"
                                      className="w-5 h-5 cursor-pointer hover:opacity-70 transition-opacity"
                                      onClick={(e) => handleDotsClick(e, index)}
                                    />
                                  </div>

                                  {/* Иконка транскрипции по центру */}
                                  <div className="flex flex-col items-center justify-center flex-1">
                                    <img
                                      src={transcriptionIcon}
                                      alt="Транскрипция"
                                      className="w-5 h-5 cursor-pointer hover:opacity-70 transition-opacity"
                                      onClick={(e) =>
                                        handleTranscriptionClick(
                                          e,
                                          result.id.toString()
                                        )
                                      }
                                    />
                                  </div>

                                  {/* Номер снизу */}
                                  <div className="flex justify-center pb-1">
                                    <span
                                      className={`font-['Montserrat'] font-medium text-[12px] leading-[100%] ${
                                        index === 0
                                          ? "text-[#0177FB]"
                                          : "text-[#415170]"
                                      }`}
                                    >
                                      {index === 0
                                        ? "new"
                                        : index + 1 + calculatedOffset}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </td>
                            {columnOrder.map((column) => {
                              // Применяем смещение влево к ячейке, если колонка изменяет размер влево
                              const isColumnDragging = activeId === column.id;
                              const cellTransform = getCellTransform(column.id);
                              const cellStyle: React.CSSProperties = {
                                ...column.width,
                                opacity: isColumnDragging ? 0 : 1, // Полностью скрываем ячейки перетаскиваемой колонки
                                transform: cellTransform, // Всегда применяем (даже translateX(0)) для плавной анимации возврата
                                transition: activeId ? "transform 0.2s ease-out" : undefined, // Transition пока идёт drag
                                position: activeId && cellTransform !== "translateX(0)" ? "relative" as const : undefined,
                                zIndex: activeId && cellTransform !== "translateX(0)" ? 1 : undefined,
                              };

                              return (
                              <td
                                key={column.id}
                                style={cellStyle}
                                className={`p-0 border-none flex ${
                                  expandedRows.has(index)
                                    ? "min-h-[95px] h-auto"
                                    : "h-[95px]"
                                }`}
                              >
                                {column.id === "col-timestamp" && (
                                  <div
                                    className={getCellStyles(index, column.id)}
                                    onClick={() =>
                                      handleCellClick(index, column.id, false)
                                    }
                                  >
                                    <div className="font-['Montserrat'] font-medium text-[12px] text-[#415170]">
                                      {result.timestamp}
                                    </div>
                                  </div>
                                )}
                                {column.id.startsWith("col-") &&
                                  column.id !== "col-timestamp" &&
                                  (() => {
                                    // Получаем ключ из call_report
                                    const dataKey = Object.keys(
                                      result.call_report
                                    ).find(
                                      (key) =>
                                        column.id ===
                                        `col-${key
                                          .replace(/\s+/g, "-")
                                          .toLowerCase()}`
                                    );

                                    if (
                                      !dataKey ||
                                      !result.call_report[dataKey]
                                    ) {
                                      return (
                                        <div
                                          className={getCellStyles(
                                            index,
                                            column.id
                                          )}
                                          style={getColumnHoverStyles(column.id)}
                                          onClick={() =>
                                            handleCellClick(
                                              index,
                                              column.id,
                                              false
                                            )
                                          }
                                        >
                                          <div className="font-['Montserrat'] font-medium text-[12px] text-[#BCBCBC]">
                                            —
                                          </div>
                                        </div>
                                      );
                                    }

                                    const value = result.call_report[dataKey];
                                    const columnType = getColumnType(value);

                                    if (columnType === "percentage") {
                                      // Отображаем как процент (как SaleChance)
                                      const numericValue =
                                        parseInt(value.replace("%", "")) || 0;
                                      return (
                                        <div
                                          className={getCellStylesWithPadding(
                                            index,
                                            column.id
                                          )}
                                          style={{
                                            ...getColumnHoverStyles(column.id),
                                            minWidth: 'fit-content',
                                          }}
                                          onClick={() =>
                                            handleCellClick(
                                              index,
                                              column.id,
                                              false
                                            )
                                          }
                                        >
                                          <div className="w-full h-full flex items-center justify-center">
                                            <SaleChance value={numericValue} />
                                          </div>
                                        </div>
                                      );
                                    } else {
                                      // Отображаем как текст (как Explanation)
                                      const textRef =
                                        React.createRef<HTMLDivElement>();
                                      const hasOverflow = hasTextOverflow(
                                        value,
                                        220
                                      ); // Fallback для старой логики

                                      return (
                                        <div
                                          className={getCellStyles(
                                            index,
                                            column.id
                                          )}
                                          onClick={() =>
                                            handleCellClick(
                                              index,
                                              column.id,
                                              hasOverflow
                                            )
                                          }
                                          style={{
                                            cursor: hasOverflow
                                              ? "pointer"
                                              : "default",
                                            ...getColumnHoverStyles(column.id),
                                          }}
                                        >
                                          <div
                                            ref={textRef}
                                            className={`font-['Montserrat'] font-medium text-[12px] leading-[14px] text-[#415170] ${
                                              expandedRows.has(index) ? "break-all min-w-0" : "truncate min-w-0"
                                            }`}
                                          >
                                            {expandedRows.has(index)
                                              ? value
                                                  .replace(/\r\n/g, " ")
                                                  .replace(/\n/g, " ")
                                                  .replace(/\r/g, " ")
                                                  .replace(/\s+/g, " ")
                                                  .trim()
                                              : renderTextWithColoredLastLine(
                                                  value,
                                                  5,
                                                  220 // Fallback для старой логики
                                                )}
                                          </div>
                                        </div>
                                      );
                                    }
                                  })()}
                              </td>
                              );
                            })}
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </DndContext>

                {/* Колонки с кнопками "Добавить столбец" */}
                {showAddColumnButtons && (() => {
                  // Вычисляем количество кнопок: 
                  // 0 questions - 6 кнопок, 1 question - 5 кнопок и т.д.
                  // Минимум 1 кнопка при 6+ questions
                  const buttonsCount = Math.max(1, 7 - modeQuestions.length);
                  
                  return (
                    <div className="flex self-stretch">
                      {Array.from({ length: buttonsCount }).map((_, index) => {
                        // Используем отрицательный margin-left для всех кнопок кроме первой,
                        // чтобы перекрыть правую границу предыдущей кнопки и избежать двойной границы
                        const marginClass = index === 0 ? "" : "-ml-[1px]";
                        // Для первой кнопки убираем левую границу в обычном состоянии
                        const borderClasses = index === 0 
                          ? "border-t border-b border-r border-dashed" 
                          : "border-l border-t border-b border-r border-dashed";
                        
                        return (
                          <div
                            key={`add-column-${index}`}
                            onClick={isQuestionsLimitExceeded && !isMain ? undefined : handleOpenColumnModal}
                            className={`relative flex flex-col items-center justify-center w-[150px] min-h-[400px] ${borderClasses} border-[#EBEDF1] transition-colors group ${marginClass} ${
                              isQuestionsLimitExceeded && !isMain
                                ? "bg-[#F5F5F5] cursor-not-allowed opacity-60"
                                : "bg-white hover:bg-[#EFF6FF] hover:z-10 cursor-pointer"
                            }`}
                            onMouseEnter={(e) => {
                              if (!(isQuestionsLimitExceeded && !isMain)) {
                                e.currentTarget.style.borderColor = '#0177FB';
                                // Для первой кнопки добавляем левую границу при hover
                                if (index === 0) {
                                  e.currentTarget.style.borderLeftWidth = '1px';
                                  e.currentTarget.style.borderLeftStyle = 'dashed';
                                  e.currentTarget.style.borderLeftColor = '#0177FB';
                                }
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!(isQuestionsLimitExceeded && !isMain)) {
                                e.currentTarget.style.borderColor = '#EBEDF1';
                                // Для первой кнопки убираем левую границу при уходе курсора
                                if (index === 0) {
                                  e.currentTarget.style.borderLeftWidth = '0px';
                                  e.currentTarget.style.borderLeftStyle = 'none';
                                }
                              }
                            }}
                          >
                            <div className="w-[24px] h-[24px] flex items-center justify-center mb-[8px] relative z-0">
                              <svg
                                width="12"
                                height="12"
                                viewBox="0 0 12 12"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                              >
                                <path
                                  d="M6 1V11M1 6H11"
                                  stroke={isQuestionsLimitExceeded && !isMain ? "#7685A1" : "#0177FB"}
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                />
                              </svg>
                            </div>
                            <span className={`font-['Montserrat'] font-medium text-[12px] leading-[100%] relative z-0 ${
                              isQuestionsLimitExceeded && !isMain ? "text-[#7685A1]" : "text-[#000000]"
                            }`}>
                              Добавить
                            </span>
                            <span className={`font-['Montserrat'] font-medium text-[12px] leading-[100%] relative z-0 ${
                              isQuestionsLimitExceeded && !isMain ? "text-[#7685A1]" : "text-[#000000]"
                            }`}>
                              столбец
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Пагинация и скролл-бар - показываем всегда */}
            <div
              style={styles.footer}
              className="flex items-center justify-between bg-white border-none border-t border-[#D1D5DB] pr-[10px] flex-shrink-0 overflow-visible"
            >
              <div className="flex items-center gap-3 ">
                {/* Блок выбора количества строк - перенесен в левый край */}
                <div className="relative limit-modal-container bg-[#F6F6F6]">
                  <div
                    ref={limitButtonRef}
                    onClick={handleOpenLimitModal}
                    className="w-[58px] h-[42px] flex items-center justify-center gap-1 bg-[#EFF6FF] border border-[#D9E7FF] cursor-pointer hover:bg-[#D9E7FF] transition-colors rounded-tl-[10px] rounded-bl-[10px]"
                  >
                    <span className="font-['Montserrat'] font-semibold text-[14px] text-[#0177FB]">
                      {limit}
                    </span>
                    <img
                      src={blueArrowIcon}
                      alt="Выбрать"
                      className="w-[10px] h-[10px]"
                    />
                  </div>

                  {/* Модальное окно выбора limit */}
                  {modalState.isLimitModalOpen && (
                    <div className="absolute bottom-full left-0 mb-1 w-[210px] bg-white border border-[#EBEDF1] rounded-[8px] shadow-lg z-[10000]">
                      <div>
                        <div className="flex items-center justify-start bg-[#F3F7FF] px-[10px] py-[12px]">
                          <h3 className="font-['Montserrat'] font-medium text-[14px] text-[#415170] w-full leading-[100%]">
                            Строк на странице
                          </h3>
                        </div>
                        <div className="grid grid-cols-4 gap-1 p-[10px]">
                          {[10, 20, 50, 100, 200, 500].map((limitOption) => (
                            <button
                              key={limitOption}
                              onClick={() => handleLimitChange(limitOption)}
                              disabled={limitOption === limit}
                              className={`w-full h-[31px] flex items-center justify-center font-['Montserrat'] font-medium text-[12px] rounded-[4px] transition-colors ${
                                limitOption === limit
                                  ? "bg-[#0177FB] text-white cursor-default"
                                  : "bg-[#F3F7FF] text-[#415170] hover:bg-[#E8F2FF] cursor-pointer"
                              }`}
                            >
                              {limitOption}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {totalPages >= 2 && (
                  <div className="flex items-center">
                    <PaginationButton
                      disabled={currentPage <= 1}
                      onClick={onPreviousPage}
                    >
                      <img
                        src={arrowIcon}
                        alt="Назад"
                        className="w-[12px] h-[12px]"
                      />
                    </PaginationButton>

                    <div className="flex items-center gap-[3px] mx-[3px]">
                      {(() => {
                        const generatePageNumbers = () => {
                          if (totalPages <= 7) {
                            return Array.from(
                              { length: totalPages },
                              (_, i) => i + 1
                            );
                          }

                          const pages: (number | string)[] = [];

                          if (currentPage <= 4) {
                            pages.push(1, 2, 3, 4, 5, "...", totalPages);
                          } else if (currentPage >= totalPages - 3) {
                            pages.push(
                              1,
                              "...",
                              totalPages - 4,
                              totalPages - 3,
                              totalPages - 2,
                              totalPages - 1,
                              totalPages
                            );
                          } else {
                            pages.push(
                              1,
                              "...",
                              currentPage - 1,
                              currentPage,
                              currentPage + 1,
                              "...",
                              totalPages
                            );
                          }

                          return pages;
                        };

                        return generatePageNumbers().map((page, index) => (
                          <PaginationButton
                            key={index}
                            active={page === currentPage}
                            disabled={page === "..."}
                            onClick={() =>
                              typeof page === "number" &&
                              onPageChange &&
                              onPageChange(page)
                            }
                          >
                            {page}
                          </PaginationButton>
                        ));
                      })()}
                    </div>

                    <PaginationButton
                      disabled={currentPage >= totalPages}
                      onClick={onNextPage}
                    >
                      <img
                        src={arrowIcon}
                        alt="Вперед"
                        className="w-[12px] h-[12px] rotate-180" 
                      />
                    </PaginationButton>
                  </div>
                )}
              </div>

              {showScrollbar && (
                <>
                  <div style={styles.divider}></div>

                  {/* Обёртка скролл-бара - увеличиваем область клика до всей высоты пагинации */}
                  <div
                    ref={scrollbarWrapperRef}
                    className="h-[42px] flex items-center ml-[10px] flex-1 cursor-pointer"
                    onClick={handleScrollbarClick}
                    onMouseDown={handleScrollbarMouseDown}
                  >
                    {/* Скролл-бар - визуально остается 5px */}
                    <div
                      ref={scrollbarRef}
                      style={styles.scrollbar}
                      className="h-[5px] w-full bg-[#EBEDF1] rounded-[2.5px] relative cursor-pointer hover:bg-[#D0D0D0] transition-colors"
                    >
                      <div
                        ref={scrollThumbRef}
                        style={{
                          ...styles.scrollThumb,
                          width: `${scrollThumbWidth}%`,
                          left: `${scrollThumbLeft}%`,
                        }}
                        className={`bg-[#0177FB] cursor-pointer hover:bg-[#0159C7] transition-colors ${
                          isDraggingScrollbar ? "bg-[#0159C7]" : ""
                        }`}
                        onMouseDown={handleScrollThumbMouseDown}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
            </div>
          </>
        )}

      {/* Toast-уведомление */}
      <Toast
        message={toastMessage}
        visible={toastVisible}
        onClose={() => setToastVisible(false)}
      />

      {/* Панель создания колонки */}
      <CreateColumnPanel
        isOpen={modalState.isColumnModalOpen}
        onClose={handleCloseColumnModal}
        onConfirm={handleCreateColumn}
        existingIndexes={getExistingIndexes()}
        reportId={selectedReportId}
        creationContext={columnCreationContext}
        existingColumns={modeQuestions}
      />

      {/* Панель редактирования колонки */}
      {modalState.editingQuestion && (
        <CreateColumnPanel
          isOpen={modalState.isEditModalOpen}
          onClose={handleCancelColumnEdit}
          onConfirm={handleUpdateColumn}
          existingIndexes={getExistingIndexes().filter(
            (idx) => idx !== modalState.editingQuestion!.index
          )}
          editingData={modalState.editingQuestion}
          reportId={selectedReportId}
          existingColumns={modeQuestions}
        />
      )}

      {/* Модальное окно действий с задачей */}
      <TaskActionsModal
        isOpen={modalState.taskActionsModal.isOpen}
        onClose={handleCloseTaskActions}
        position={modalState.taskActionsModal.position}
        onDelete={handleDeleteTask}
        onTranscribe={handleTranscribeTask}
        onArchive={handleArchiveTask}
        onHistory={handleHistoryTask}
        isArchived={
          modalState.taskActionsModal.taskIndex !== null &&
          (reportId && tableRowsData.length > 0
            ? tableRowsData[modalState.taskActionsModal.taskIndex]?.is_archived
            : localAnalysisResults[modalState.taskActionsModal.taskIndex]?.is_archived)
        }
      />

      {/* Панель фильтров */}
      <FilterPanel
        isOpen={modalState.isFilterPanelOpen}
        onClose={handleCloseFilterPanel}
        onCreate={handleCreateView}
        modeQuestions={modeQuestions}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        reportId={reportId}
        onColumnVisibilitySettingsChange={applyColumnVisibilitySettings}
        activeViewId={activeViewId}
        isCurrentViewPlus={isCurrentViewPlus}
        onViewSelect={handleViewSelect}
        onViewSaved={handleViewSaved}
        onFiltersChanged={handleFiltersChanged}
        onColumnOrderChanged={handleColumnOrderChanged}
        onViewSettingsLoaded={onViewSettingsLoaded}
        companyId={companyId}
        onFiltersUpdated={handleFiltersUpdate}
        initialViews={initialViews}
        initialFilters={initialFilters}
        initialColumnDisplays={initialColumnDisplays}
      />

      {/* Модальное окно транскрибации */}
      <TranscriptionModal
        isOpen={modalState.transcriptionModal.isOpen}
        onClose={handleCloseTranscription}
        callId={modalState.transcriptionModal.callId || undefined}
        taskId={modalState.transcriptionModal.taskId || undefined}
        initialPosition={modalState.transcriptionModal.position}
      />

      {/* Portal drag иконка */}
      {dragIconPosition.visible &&
        createPortal(
          <div
            className="pointer-events-none fixed z-[10000]"
            style={{
              left: dragIconPosition.x - 14.5, // Центрируем по горизонтали (29px / 2)
              top: dragIconPosition.y,
            }}
          >
            <div className="rounded-md p-1">
              <img
                src={dragIcon}
                alt="Перетащить"
                className="w-[29px] h-[8px]"
              />
            </div>
          </div>,
          document.body
        )}

      <CreateSummarizationModal
        isOpen={modalState.isSummarizationModalOpen}
        onClose={handleCloseSummarizationModal}
        onSuccess={handleSummarizationSuccess}
        initialReport={modalState.initialSummarizationReport}
        initialStep={3}
        initialFilters={modalState.initialSummarizationFilters}
        initialSelectedColumnId={modalState.initialSelectedColumnId}
      />

      {/* Контекстное меню для колонки */}
      <ColumnContextMenu
        isOpen={modalState.columnMenu.isOpen}
        position={modalState.columnMenu.position}
        onClose={handleCloseColumnMenu}
        isQuestionsLimitExceeded={isQuestionsLimitExceeded && !isMain}
        isAdmin={userData?.is_admin === true}
        onSettings={() => {
          handleCloseColumnMenu();
          if (modalState.columnMenu.columnId) {
            handleEditColumn(modalState.columnMenu.columnId);
          }
        }}
        onCreateLeft={() => {
          handleCloseColumnMenu();
          if (modalState.columnMenu.columnId) {
            // Находим индекс целевой колонки
            const questionId = modalState.columnMenu.columnId.startsWith("col-question-")
              ? parseInt(modalState.columnMenu.columnId.replace("col-question-", ""))
              : null;

            if (questionId) {
              const targetQuestion = modeQuestions.find(
                (q) => q.id === questionId
              );
              if (targetQuestion) {
                setColumnCreationContext({
                  targetColumnId: modalState.columnMenu.columnId,
                  direction: "left",
                  targetIndex: targetQuestion.column_index,
                });
                modalState.openColumnModal();
              }
            }
          }
        }}
        onCreateRight={() => {
          handleCloseColumnMenu();
          if (modalState.columnMenu.columnId) {
            // Находим индекс целевой колонки
            const questionId = modalState.columnMenu.columnId.startsWith("col-question-")
              ? parseInt(modalState.columnMenu.columnId.replace("col-question-", ""))
              : null;

            if (questionId) {
              const targetQuestion = modeQuestions.find(
                (q) => q.id === questionId
              );
              if (targetQuestion) {
                setColumnCreationContext({
                  targetColumnId: modalState.columnMenu.columnId,
                  direction: "right",
                  targetIndex: targetQuestion.column_index,
                });
                modalState.openColumnModal();
              }
            }
          }
        }}
        onDelete={() => {
          handleCloseColumnMenu();
          handleDeleteColumn();
        }}
        isSystemColumn={
          modalState.columnMenu.columnId
            ? (() => {
                const questionId = modalState.columnMenu.columnId!.startsWith("col-question-")
                  ? parseInt(modalState.columnMenu.columnId!.replace("col-question-", ""))
                  : null;
                
                if (questionId) {
                  const targetQuestion = modeQuestions.find(
                    (q) => q.id === questionId
                  );
                  return targetQuestion?.calc_type === "custom";
                }
                return false;
              })()
            : false
        }
        onSummarization={
          isSummarizationAvailable &&
          datasetReportId !== null &&
          typeof datasetReportId === "number" &&
          modalState.columnMenu.columnId &&
          modalState.columnMenu.columnId.startsWith("col-question-") &&
          (() => {
            const questionId = parseInt(modalState.columnMenu.columnId.replace("col-question-", ""));
            return !isNaN(questionId) && questionId > 0;
          })()
            ? handleSummarizationAction
            : undefined
        }
        isSummarizationAvailable={isSummarizationAvailable}
      />

      {/* Панель результатов поиска (overlay справа) */}
      {searchQuery.trim() && (
        <div className="fixed right-0 top-[10px] bottom-0 w-[300px] bg-white border-l border-[#EBEDF1] z-50 flex flex-col shadow-lg">
          <div className="p-[16px] border-b border-[#EBEDF1]">
            <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170]">
              {searchResults.length > 0
                ? `Результаты поиска (${searchResults.length})`
                : 'Результаты поиска'
              }
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto">
            {searchQuery.trim() !== debouncedSearchQuery.trim() ? (
              <div className="p-[16px] flex items-center justify-center">
                <div className="w-[20px] h-[20px] border-2 border-[#E5E7EB] border-t-[#0177FB] rounded-full animate-spin" />
              </div>
            ) : searchResults.length === 0 ? (
              <div className="p-[16px] text-center">
                <p className="font-['Montserrat'] text-[13px] text-[#9CA3AF]">
                  Ничего не найдено
                </p>
              </div>
            ) : searchResults.map((result, index) => {
              // Находим позицию совпадения в тексте
              const queryLower = debouncedSearchQuery.trim().toLowerCase();
              const answerLower = result.answer.toLowerCase();
              const matchIndex = answerLower.indexOf(queryLower);
              
              // Определяем начало текста для отображения (с учетом совпадения)
              let displayText = result.answer;
              let displayStart = 0;
              
              if (matchIndex !== -1) {
                // Показываем текст с начала совпадения, но не раньше чем за 50 символов до него
                displayStart = Math.max(0, matchIndex - 50);
                displayText = result.answer.substring(displayStart);
                if (displayStart > 0) {
                  displayText = '...' + displayText;
                }
                // Ограничиваем длину до 150 символов
                if (displayText.length > 150) {
                  displayText = displayText.substring(0, 150) + '...';
                }
              } else {
                // Если совпадение не найдено (не должно быть, но на всякий случай)
                displayText = result.answer.substring(0, 100);
                if (result.answer.length > 100) {
                  displayText += '...';
                }
              }

              // Подсвечиваем текст в панели
              const highlightTextInPanel = (text: string): React.ReactNode => {
                if (!queryLower || !text) return text;
                
                const textLower = text.toLowerCase();
                const index = textLower.indexOf(queryLower);
                
                if (index === -1) return text;
                
                const before = text.substring(0, index);
                const match = text.substring(index, index + queryLower.length);
                const after = text.substring(index + queryLower.length);
                
                return (
                  <>
                    {before}
                    <span style={{ color: '#FFBB38' }}>{match}</span>
                    {after}
                  </>
                );
              };

              // Проверяем, выбран ли этот элемент
              const isSelected = selectedSearchResult?.rowIndex === result.rowIndex && 
                               selectedSearchResult?.questionId === result.questionId;

              // Форматируем дату и время
              const formatDateTime = (timestamp?: string): string => {
                if (!timestamp) return '';
                try {
                  const date = new Date(timestamp);
                  return date.toLocaleString('ru-RU', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  });
                } catch {
                  return timestamp;
                }
              };

              return (
                <div
                  key={`${result.rowIndex}-${result.questionId}-${index}`}
                  onClick={() => scrollToCell(result.rowIndex, result.questionId)}
                  className={`p-[12px] border-b border-[#EBEDF1] hover:bg-[#F6F6F6] cursor-pointer transition-colors ${
                    isSelected ? 'bg-[#FFF8F1] border border-[#FB7401]' : ''
                  }`}
                >
                  <div className="font-['Montserrat'] font-medium text-[12px] text-[#415170] mb-[4px]">
                    {result.questionName}
                    {result.timestamp && (
                      <span className="ml-[8px] font-normal text-[12px] text-[#BCBCBC]">
                        {formatDateTime(result.timestamp)}
                      </span>
                    )}
                  </div>
                  <div className="font-['Montserrat'] text-[12px] text-[#67758F] line-clamp-2">
                    {highlightTextInPanel(displayText)}
                  </div>

                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
    </div>
  );
};

export default CallTable;