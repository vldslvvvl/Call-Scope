import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import closeIcon from "../assets/icons/close.svg";
import columnIcon from "../assets/icons/filters/column.svg";
import filterIcon from "../assets/icons/filters/filter.svg";
import dragIcon from "../assets/icons/drag.svg";
import searchIcon from "../assets/icons/header/search.svg";
import { useAuth } from "../utils/AuthContext";
import { DEFAULT_FILTER_OPERATIONS } from "../types/filters";
import { viewsApi } from "../services/filterPanelService";
import { logger } from "../utils/logger";
import type { ModeQuestion } from "./CallTable";
import "./CallTable/CallTable.css"; // Импортируем CSS для кастомных курсоров resize
import ViewsSection from "./FilterPanel/ViewsSection";
import { ViewActionsModal, EditViewNameModal, CreateViewModal, DeleteViewConfirmModal } from "./FilterPanel/modals";
import ExportModal from "./ExportModal";
import { useResizablePanels, RESIZE_HANDLE_WIDTH, RESIZE_HANDLE_HEIGHT } from "../hooks/useResizablePanels";
import { useCsvExport } from "../hooks/useCsvExport";
import { useFilterManagement } from "../hooks/useFilterManagement";
import { useColumnManagement } from "../hooks/useColumnManagement";
import type {
  ColumnItem,
} from "./FilterPanel/types";
import { createDefaultColumns } from "../utils/columnUtils";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { FilterRow } from './CreateChartModalNew';
// BaseFilter и getFilterDataType теперь в useFilterManagement

// Компонент сортируемого элемента колонки
interface SortableColumnItemProps {
  id: string;
  column: ColumnItem;
  onToggle: () => void;
}

const SortableColumnItem: React.FC<SortableColumnItemProps> = ({
  id,
  column,
  onToggle,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-[6px] py-[8px] cursor-move"
    >
      {/* Toggle переключатель */}
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onToggle();
        }}
        className="w-[32px] h-[18px] rounded-full transition-colors duration-200 flex-shrink-0"
        style={{
          backgroundColor: column.isVisible ? "#0177FB" : "#EBEDF1",
        }}
      >
        <div
          className="w-[14px] h-[14px] bg-white rounded-full transition-transform duration-200"
          style={{
            transform: column.isVisible ? "translateX(16px)" : "translateX(2px)",
          }}
        />
      </button>

      {/* Название колонки */}
      <span className="font-['Montserrat'] font-medium text-[12px] text-[#415170] flex-1">
        {column.label || column.name}
      </span>
      <div {...attributes} {...listeners} className="flex-shrink-0 cursor-grab active:cursor-grabbing">
        <img src={dragIcon} alt="Перетащить" className="w-[16px] h-[16px]" />
      </div>
    </div>
  );
};

// Интерфейс для пользователя/вида
interface ViewItem {
  id: string;
  name: string;
  type: "view" | "user";
  avatarColor?: string;
  isActive?: boolean;
  userId?: number; // ID пользователя, создавшего вид
}

// Интерфейс для вида таблицы (с бэка)
interface TableView {
  id: number;
  name: string;
  user_id: number;
  mode_id?: number; // Устаревшее поле, больше не используется
}

// Интерфейс для настроек отображения колонок
interface ColumnDisplay {
  id: number;
  table_settings_id: number;
  mode_question_id: number;
  is_on: boolean;
}

interface FilterPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveView?: () => void;
  onCreate?: () => void;
  modeQuestions?: ModeQuestion[]; // Новый проп для вопросов режима
  onColumnVisibilityChange?: (columnId: string, isVisible: boolean) => void; // Новый проп для изменения видимости колонок
  reportId?: number; // Новый проп для report_id текущего репорта
  onColumnVisibilitySettingsChange?: (
    settings: Record<string, boolean>
  ) => void; // Новый проп для применения настроек видимости колонок
  activeViewId?: number | null; // ID активного выбранного вида
  isCurrentViewPlus?: boolean; // Флаг "Текущий +"
  onViewSelect?: (
    viewId: number | null,
    isCurrentPlus: boolean,
    columnDisplays?: ColumnDisplay[]
  ) => void; // Колбэк для выбора вида
  onViewSaved?: () => void; // Колбэк для сохранения вида
  onFiltersChanged?: () => void; // Новый колбэк для уведомления об изменении фильтров
  onColumnOrderChanged?: (questionIds: number[]) => void; // Колбэк для обновления порядка колонок (массив questionId в новом порядке)
  onViewSettingsLoaded?: () => void; // Колбэк для уведомления о завершении загрузки настроек вида
  companyId?: string; // ID компании для загрузки пользователей
  onFiltersUpdated?: (validFilters: Array<{ mode_question_id: number; operation: string; value: string }>) => void; // Колбэк для динамического обновления фильтров (temp_filters)
  initialViews?: Array<{ id: number; name: string; report_id: number; user_id: number; user_name: string | null }>; // Виды из reportFull - используются вместо загрузки с API
  initialFilters?: Array<{ id: number; mode_question_id: number; operation: string; value: string }>; // Фильтры из reportFull - используются вместо загрузки с API
  initialColumnDisplays?: Array<{ id: number; mode_question_id: number; is_on: boolean }>; // Column displays из reportFull - используются вместо загрузки с API
}

// CreateFilterResponse, LoadedFilter, FilterChange, DeletedFilter импортируются из ./FilterPanel/types

const FilterPanel: React.FC<FilterPanelProps> = ({
  isOpen,
  onClose,
  onCreate,
  modeQuestions,
  onColumnVisibilityChange,
  reportId,
  onColumnVisibilitySettingsChange,
  activeViewId: externalActiveViewId,
  isCurrentViewPlus: externalIsCurrentViewPlus,
  onViewSelect,
  // onViewSaved — не используется, сохранение вида не требует перезагрузки данных таблицы
  onFiltersChanged,
  onColumnOrderChanged,
  onViewSettingsLoaded,
  onFiltersUpdated,
  initialViews,
  initialFilters,
  initialColumnDisplays,
}) => {
  // Используем useRef для стабильной ссылки на onFiltersUpdated
  const onFiltersUpdatedRef = useRef(onFiltersUpdated);
  useEffect(() => {
    onFiltersUpdatedRef.current = onFiltersUpdated;
  }, [onFiltersUpdated]);

  // Получаем данные пользователя из контекста авторизации
  const { userData} = useAuth();
  
  // Получаем ID текущего пользователя из userData
  const currentUserId = userData?.id ? parseInt(userData.id) : (userData?.user_id ? parseInt(userData.user_id) : null);
  // Состояние для видов (заполняется из initialViews или API)
  const [viewItems, setViewItems] = useState<ViewItem[]>([]);

  // Состояние для загрузки видов
  const [tableViews, setTableViews] = useState<TableView[]>([]);
  const [isLoadingViews, setIsLoadingViews] = useState(false);
  // currentUserId теперь получаем напрямую из userData (userData.id или userData.user_id)
  // Используем props напрямую (без локального дублирования state)
  const selectedViewId = externalActiveViewId ?? null;
  const isCurrentViewPlus = externalIsCurrentViewPlus ?? false;

  // Ref для предотвращения повторной инициализации при закрытии/открытии панели
  const initializedViewRef = useRef<number | 'default' | null>(null);

  // columnDisplays, originalColumnDisplays, isSavingColumnDisplays,
  // isLoadingColumns, isColumnDisplaysLoaded, columnDisplaysCacheRef
  // — перенесены в useColumnManagement

  // Состояние для модального окна создания вида
  const [isCreateViewModalOpen, setIsCreateViewModalOpen] = useState(false);
  // Режим модального окна: 'create' - создание нового вида, 'save' - сохранение как (из default)
  const [createViewModalMode, setCreateViewModalMode] = useState<'create' | 'save'>('create');
  
  // Состояние для модального окна действий с видом
  const [viewActionsModal, setViewActionsModal] = useState<{
    isOpen: boolean;
    position: { x: number; y: number } | null;
    viewId: number | null;
    viewName: string | null;
  }>({
    isOpen: false,
    position: null,
    viewId: null,
    viewName: null,
  });

  // Состояние для модального окна редактирования названия вида
  const [editViewNameModal, setEditViewNameModal] = useState<{
    isOpen: boolean;
    viewId: number | null;
    viewName: string | null;
  }>({
    isOpen: false,
    viewId: null,
    viewName: null,
  });

  // Состояние для модального окна подтверждения удаления вида
  const [deleteViewModal, setDeleteViewModal] = useState<{
    isOpen: boolean;
    viewId: number | null;
    viewName: string | null;
  }>({
    isOpen: false,
    viewId: null,
    viewName: null,
  });

  // Настройка сенсоров для drag & drop колонок
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // минимальное расстояние для начала перетаскивания
      },
    }),
    useSensor(KeyboardSensor)
  );
  // Хук для управления resize секций
  const {
    viewsSectionWidth,
    handleSectionResizeStart,
    mouseY,
    isHoveringWidthResize,
    setIsHoveringWidthResize,
    setMouseY,
    filterSectionHeight,
    handleFilterSectionResizeStart,
    mouseX,
    isHoveringHeightResize,
    setIsHoveringHeightResize,
    setMouseX,
    checkIfFiltersOverflow,
    increaseHeightForNewFilter,
    decreaseHeightForRemovedFilter,
    mainContentRef,
    sectionsContainerRef,
    filtersSectionRef,
    filtersScrollContainerRef,
  } = useResizablePanels({
    isOpen,
    viewId: selectedViewId,
  });

  // Хук для управления фильтрами
  const {
    filters,
    setFilters,
    loadedBackendFilters,
    setLoadedBackendFilters,
    deletedFilters,
    setDeletedFilters,
    isSendingFilters,
    isLoadingViewFilters,
    // previousValidFiltersRef - управляется внутри хука, не нужно извне
    loadViewFilters,
    applyFiltersFromBatch,
    saveAllFilterChanges,
    handleAddFilter,
    handleRemoveFilter,
    handleFilterRowUpdate,
    hasFilterChanges,
    hasInvalidFilters,
    hasDefaultViewFilters,
    // getFilterChanges - не используется напрямую
    convertFiltersToTempFilters,
    filterItemToBaseFilter,
  } = useFilterManagement({
    reportId,
    isOpen,
    modeQuestions,
    selectedViewId,
    isCurrentViewPlus,
    onFiltersUpdated,
    onFiltersChanged,
    checkIfFiltersOverflow,
    increaseHeightForNewFilter,
    decreaseHeightForRemovedFilter,
  });

  // Хук для управления колонками
  const {
    columns,
    setColumns,
    originalColumnDisplays,
    setColumnDisplays,
    setOriginalColumnDisplays,
    columnSearchQuery,
    setColumnSearchQuery,
    isLoadingColumns,
    isSavingColumnDisplays,
    isColumnDisplaysLoaded,
    setIsColumnDisplaysLoaded,
    columnDisplaysCacheRef,
    fetchColumnDisplays,
    saveColumnDisplaysChanges,
    updateColumnDisplaysForNewView,
    handleColumnToggle,
    handleDragEnd,
    hasColumnChanges,
    hasDefaultViewColumnChanges,
    filteredColumns,
  } = useColumnManagement({
    modeQuestions,
    selectedViewId,
    isCurrentViewPlus,
    initialColumnDisplays,
    initialFilters,
    onColumnVisibilityChange,
    onColumnVisibilitySettingsChange,
    onColumnOrderChanged,
    onFiltersChanged,
    onViewSettingsLoaded,
    loadViewFilters,
    applyFiltersFromBatch,
    saveAllFilterChanges,
    setFilters,
    setLoadedBackendFilters,
    reportId,
  });

  // Хук для CSV-экспорта
  const {
    exportModal,
    handleExportView,
    handleExport,
    handleCloseExportModal,
    handleExportFileNameChange,
  } = useCsvExport({
    reportId,
    modeQuestions,
    filters,
    selectedViewId,
    isCurrentViewPlus,
    convertFiltersToTempFilters,
  });

  // Обработчики для модального окна действий с видом
  const handleCloseViewActionsModal = () => {
    setViewActionsModal({
      isOpen: false,
      position: null,
      viewId: null,
      viewName: null,
    });
  };

  const handleRenameView = () => {
    if (!viewActionsModal.viewId) return;

    // Открываем модальное окно редактирования
    setEditViewNameModal({
      isOpen: true,
      viewId: viewActionsModal.viewId,
      viewName: viewActionsModal.viewName,
    });

    // Закрываем модальное окно действий
    handleCloseViewActionsModal();
  };

  const handleCloseEditViewNameModal = () => {
    setEditViewNameModal({
      isOpen: false,
      viewId: null,
      viewName: null,
    });
  };

  const handleSaveViewName = async (newName: string) => {
    if (!editViewNameModal.viewId) return;

    try {
      await viewsApi.updateView(editViewNameModal.viewId, { name: newName });
      // Перезагружаем список видов
      if (reportId) {
        fetchTableViews(reportId);
      }
    } catch (error) {
      logger.error("[FilterPanel] ❌ Ошибка при сохранении названия вида:", error);
      throw error;
    }
  };

  // Открывает модалку подтверждения удаления
  const handleDeleteView = () => {
    if (!viewActionsModal.viewId) return;

    setDeleteViewModal({
      isOpen: true,
      viewId: viewActionsModal.viewId,
      viewName: viewActionsModal.viewName,
    });
    handleCloseViewActionsModal();
  };

  // Закрывает модалку подтверждения удаления
  const handleCloseDeleteViewModal = useCallback(() => {
    setDeleteViewModal({
      isOpen: false,
      viewId: null,
      viewName: null,
    });
  }, []);

  // Выполняет удаление вида
  const handleConfirmDeleteView = async () => {
    if (!deleteViewModal.viewId) return;

    try {
      await viewsApi.deleteView(deleteViewModal.viewId);
      // Очищаем кэш для удаленного вида
      columnDisplaysCacheRef.current?.delete(deleteViewModal.viewId);

      // Если удаляем активный вид, переключаемся на "Текущий +"
      if (selectedViewId === deleteViewModal.viewId) {
        if (onViewSelect) {
          onViewSelect(null, true);
        }
      }
      // Перезагружаем список видов
      if (reportId) {
        fetchTableViews(reportId);
      }
    } catch (error) {
      logger.error("[FilterPanel] ❌ Ошибка при удалении вида:", error);
      throw error; // Пробрасываем ошибку для обработки в модалке
    }
  };

  // handleDragEnd — перенесён в useColumnManagement

  // Функция для обработки выбора вида — только 2 ветки: backend view и default
  const handleViewSelect = (
    viewId: string | null,
    isCurrentPlus: boolean = false
  ) => {
    // Игнорируем клик по уже выбранному виду
    const isAlreadySelected =
      (viewId === "default-view" && !selectedViewId && isCurrentViewPlus) ||
      (viewId && viewId !== "default-view" &&
        parseInt(viewId.replace("view-", ""), 10) === selectedViewId && !isCurrentPlus);
    if (isAlreadySelected) {
      return;
    }

    if (viewId && viewId !== "default-view" && !isCurrentPlus) {
      // === Branch 1: Backend view ===
      const actualViewId = parseInt(viewId.replace("view-", ""), 10);

      setIsColumnDisplaysLoaded(false);
      setDeletedFilters([]);

      // Уведомляем родителя — он обновит state, загрузит данные и передаст через props
      if (onViewSelect) {
        onViewSelect(actualViewId, false);
      }
    } else if (viewId === "default-view") {
      // === Branch 2: Default view ===
      setDeletedFilters([]);
      setIsColumnDisplaysLoaded(false);

      // Уведомляем родителя — он обновит state, загрузит данные и передаст через props
      if (onViewSelect) {
        onViewSelect(null, true);
      }
    }
  };

  // hasColumnChanges, hasDefaultViewColumnChanges — перенесены в useColumnManagement

  // saveColumnDisplaysChanges, applyColumnDisplays, fetchColumnDisplays
  // — перенесены в useColumnManagement

  // Функция для загрузки видов с бэка
  const fetchTableViews = useCallback(async (reportId: number) => {
    if (!reportId) return;

    setIsLoadingViews(true);
    try {
      const viewsData = await viewsApi.fetchViews({ reportId });
      setTableViews(viewsData);

      // Обновляем viewItems с реальными данными
      const realViews: ViewItem[] = [
        { id: "current", name: "Сохранить как новый", type: "view", isActive: true },
        ...viewsData.map((view: TableView) => ({
          id: `view-${view.id}`,
          name: view.name,
          type: "view" as const,
          isActive: false,
          userId: view.user_id, // Добавляем user_id для сравнения
        })),
      ];
      setViewItems(realViews);

      // selectedViewId управляется через props из ReportPage
    } catch (error) {
    } finally {
      setIsLoadingViews(false);
    }
  }, [isOpen, externalActiveViewId]);

  // Инициализация видов из initialViews (из reportFull.views)
  // Если initialViews переданы - используем их вместо загрузки с API
  useEffect(() => {
    if (initialViews && initialViews.length > 0) {
      // Трансформируем views из reportFull в формат TableView (для совместимости)
      const viewsData: TableView[] = initialViews.map((view) => ({
        id: view.id,
        name: view.name,
        user_id: view.user_id ?? 0,
      }));
      setTableViews(viewsData);

      // Трансформируем views из reportFull в формат ViewItem
      const realViews: ViewItem[] = [
        { id: "current", name: "Сохранить как новый", type: "view", isActive: true },
        ...initialViews.map((view) => ({
          id: `view-${view.id}`,
          name: view.name,
          type: "view" as const,
          isActive: false,
          userId: view.user_id,
          userName: view.user_name,
        })),
      ];
      setViewItems(realViews);
      setIsLoadingViews(false);
    }
  }, [initialViews]);

  // Загружаем виды при открытии панели или изменении reportId
  // Данные загружаются только когда панель открыта (isOpen), чтобы не делать лишних запросов
  // Пропускаем загрузку если есть initialViews
  const lastReportIdRef = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!isOpen) return;
    // Если есть initialViews - не загружаем виды с API
    if (initialViews && initialViews.length > 0) {
      return;
    }
    // Загружаем виды только если нет initialViews
    if (reportId && reportId !== lastReportIdRef.current) {
      lastReportIdRef.current = reportId;
      fetchTableViews(reportId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportId, isOpen, initialViews]); // Загружаем при открытии панели или смене reportId

  // columns, columnSearchQuery, columnsRef, updateColumnDisplaysForNewView — перенесены в useColumnManagement

  // useEffects для modeQuestions, columnDisplays, загрузки настроек — перенесены в useColumnManagement

  // Функция открытия модального окна для создания нового вида
  const handleCreateNewView = useCallback(() => {
    setCreateViewModalMode('create');
    setIsCreateViewModalOpen(true);
  }, []);

  // Функция создания вида — всегда создаём на сервере сразу
  const handleCreateView = useCallback(
    async (viewName: string) => {
      if (!reportId) return;

      try {
        // 1. Создаем вид на сервере
        const createdView = await viewsApi.createView({
          name: viewName,
          report_id: reportId,
        });

        // 2. Закрываем модалку
        setIsCreateViewModalOpen(false);

        // 3. Добавляем вид в локальные списки (без перезагрузки — устраняем мерцание)
        const newView: TableView = {
          id: createdView.id,
          name: createdView.name || viewName,
          user_id: createdView.user_id || currentUserId || 0,
        };

        setTableViews(prevViews => [...prevViews, newView]);
        setViewItems(prevItems => {
          const newViewItem: ViewItem = {
            id: `view-${newView.id}`,
            name: newView.name,
            type: "view",
            isActive: false,
            userId: newView.user_id,
          };
          return [
            prevItems[0], // "Сохранить как новый"
            newViewItem,
            ...prevItems.slice(1),
          ];
        });

        // 4. Переключаемся на новый вид через родителя
        if (onViewSelect) {
          onViewSelect(createdView.id, false);
        }

        // 5. Сохраняем текущие фильтры и колонки на сервер в фоне
        // (список видов уже обновлён локально в шаге 3, перезагрузка не нужна)
        Promise.all([
          saveAllFilterChanges(createdView.id, true).catch(error => {
            logger.error("[FilterPanel] Ошибка сохранения фильтров в фоне:", error);
          }),
          updateColumnDisplaysForNewView(createdView.id).catch(error => {
            logger.error("[FilterPanel] Ошибка сохранения колонок в фоне:", error);
          }),
        ]);

        if (onCreate) {
          onCreate();
        }
      } catch (error) {
        throw error;
      }
    },
    [
      reportId,
      onCreate,
      updateColumnDisplaysForNewView,
      saveAllFilterChanges,
      onViewSelect,
      currentUserId,
    ]
  );

  // useEffect для применения данных вида из props (однонаправленный поток: parent → child)
  // Реагирует на initialColumnDisplays (batch-данные из ReportPage), а не на selectedViewId.
  // Это устраняет race condition: useEffect не срабатывает пока batch-данные не пришли.
  useEffect(() => {
    if (!isOpen) return;

    // Проверяем: если вид уже инициализирован — пропускаем (сохраняем состояние при закрытии/открытии)
    const currentViewKey = isCurrentViewPlus ? 'default' : selectedViewId;
    if (initializedViewRef.current === currentViewKey) {
      return;
    }

    // Default view — сброс
    if (isCurrentViewPlus) {
      setColumnDisplays([]);
      setOriginalColumnDisplays([]);
      applyFiltersFromBatch([], 0);
      if (modeQuestions?.length) setColumns(createDefaultColumns(modeQuestions));
      if (onViewSettingsLoaded) onViewSettingsLoaded();
      initializedViewRef.current = 'default';
      return;
    }

    if (!selectedViewId || !modeQuestions?.length) return;

    // Batch-данные ещё не пришли — сброс и ожидание
    if (initialColumnDisplays === undefined) {
      setIsColumnDisplaysLoaded(false);
      setColumnDisplays([]);
      setOriginalColumnDisplays([]);
      applyFiltersFromBatch([], 0);
      return;
    }

    // Batch-данные пришли — применяем (fetchColumnDisplays найдёт их в initialColumnDisplays)
    setIsColumnDisplaysLoaded(false);
    setColumnDisplays([]);
    setOriginalColumnDisplays([]);

    fetchColumnDisplays(selectedViewId, true, false);
    applyFiltersFromBatch(initialFilters ?? [], selectedViewId);
    initializedViewRef.current = selectedViewId;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isCurrentViewPlus, selectedViewId, initialColumnDisplays, modeQuestions]);

  // УДАЛЕНО: useEffect fallback для fetchColumnDisplays
  // Причина: дублирует вызовы fetchColumnDisplays, которые уже происходят в useEffect syncExternal
  // и в handleViewSelect. Это приводит к 3 вызовам вместо 1 при смене вида.
  // Все необходимые загрузки происходят в useEffect syncExternal (строка ~4556) и handleViewSelect (строка ~1576)


  // Автосохранение фильтров теперь полностью в useFilterManagement

  // Мемоизированная проверка наличия несохраненных изменений
  // ВАЖНО: Должен быть ДО любого условного return, чтобы не нарушать порядок хуков
  const hasUnsavedChanges = useMemo(() => {
    // Для default view или когда нет выбранного вида, возвращаем false
    if (isCurrentViewPlus || !selectedViewId) return false;
    // Пока данные вида загружаются — изменений быть не может
    if (!isColumnDisplaysLoaded) return false;
    // Для существующего вида проверяем изменения
    const columnChanges = hasColumnChanges();
    const filterChanges = hasFilterChanges();
    return columnChanges || filterChanges;
  }, [selectedViewId, isCurrentViewPlus, isColumnDisplaysLoaded, columns, filters, originalColumnDisplays, loadedBackendFilters, deletedFilters]);

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black bg-opacity-30"
        style={{
          zIndex: 50,
        }}
        onClick={onClose}
      />

      {/* Панель фильтров */}
      <div
        data-filter-panel
        className="fixed right-0 top-0 h-full bg-[#F6F6F6] z-50 shadow-xl transform transition-transform duration-300 ease-in-out flex flex-col rounded-tl-[8px] overflow-hidden"
        style={{
          width: "65vw",
          transform: isOpen ? "translateX(0)" : "translateX(-100%)",
          zIndex: 60,
        }}
      >
        {/* Заголовок */}
        <div className="flex items-center justify-between p-[10px] flex-shrink-0 bg-[#F3F7FF]">
          <div className="flex items-center gap-[5px]">
            <button
              onClick={onClose}
              className="w-[20px] h-[20px] flex items-center justify-center text-[#67758F] hover:text-[#415170] transition-colors"
            >
              <img
                src={closeIcon}
                alt="Закрыть"
                className="w-[16px] h-[16px]"
              />
            </button>
            <div className="flex items-center gap-[8px]">
              <h2 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
              Настройки отображения
              </h2>
              {hasUnsavedChanges && (
                <div className="w-[8px] h-[8px] bg-[#F59E0B] rounded-full animate-pulse"></div>
              )}
            </div>
          </div>
        </div>

        {/* Основное содержимое - flex контейнер */}
        <div ref={mainContentRef} className="flex-1 flex flex-row overflow-x-hidden overflow-y-auto">
          {/* Flex контейнер для секций: слева - виды, справа - колонки и фильтры */}
          <div 
            ref={sectionsContainerRef}
            className="flex flex-row px-[10px] flex-1 overflow-hidden"
          >
              {/* 1. Секция "Выбор вида" (слева) */}
              <ViewsSection
                isLoadingViews={isLoadingViews}
                isSendingFilters={isSendingFilters}
                isSavingColumnDisplays={isSavingColumnDisplays}
                viewItems={viewItems}
                tableViews={tableViews}
                selectedViewId={selectedViewId}
                isCurrentViewPlus={isCurrentViewPlus}
                currentUserId={currentUserId}
                userData={userData}
                viewsSectionWidth={viewsSectionWidth}
                hasUnsavedChanges={hasUnsavedChanges}
                hasDefaultViewColumnChanges={hasDefaultViewColumnChanges}
                hasDefaultViewFilters={hasDefaultViewFilters}
                onViewSelect={handleViewSelect}
                onCreateNewView={handleCreateNewView}
                onCreateView={handleCreateView}
                onSaveColumnDisplaysChanges={saveColumnDisplaysChanges}
                onSetCreateViewModalOpen={(open: boolean) => {
                  if (open) {
                    setCreateViewModalMode('save');
                  }
                  setIsCreateViewModalOpen(open);
                }}
                onSetViewActionsModal={setViewActionsModal}
              />

          {/* Divider для изменения ширины секций */}
          <div
            className="relative flex items-center justify-center mt-[10px] resize-cursor-right group"
            style={{ width: `${RESIZE_HANDLE_WIDTH}px`, flexShrink: 0 }}
            onMouseDown={handleSectionResizeStart}
            onMouseEnter={() => setIsHoveringWidthResize(true)}
            onMouseLeave={() => {
              setIsHoveringWidthResize(false);
              setMouseY(null);
            }}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setMouseY(e.clientY - rect.top);
            }}
          >
            {/* Статичная серая линия (вертикальная на всю высоту) - всегда видима */}
            <div
              style={{
                position: 'absolute',
                pointerEvents: 'none',
                width: '1px',
                height: '100%',
                backgroundColor: '#EDEDED',
                left: '50%',
                top: '0',
                transform: 'translateX(-50%)',
                zIndex: 1,
              }}
            />
            {/* Линия с градиентом (CSS вместо SVG для производительности) */}
            <div
              style={{
                position: 'absolute',
                pointerEvents: 'none',
                width: '1px',
                height: '200px',
                left: '50%',
                top: 0,
                transform: `translate(-50%, ${mouseY !== null ? mouseY - 100 : 0}px)`,
                zIndex: 5,
                opacity: isHoveringWidthResize && mouseY !== null ? 1 : 0,
                transition: 'opacity 0.15s ease-out',
                background: 'linear-gradient(to bottom, transparent 0%, #0177FB 50%, transparent 100%)',
                willChange: 'transform, opacity',
              }}
            />
            {/* Невидимая область для захвата (расширенная за пределы разделителя) */}
            <div
              className="absolute inset-y-0 resize-cursor-right"
              style={{
                left: '-16px',
                right: '-16px',
                background: 'transparent',
                border: '0',
                boxShadow: 'none',
                zIndex: 10,
              }}
            />
          </div>

          {/* 2. Вертикальный контейнер для "Отображение колонок" и "Фильтры" (справа) */}
          <div
            className="flex flex-col gap-[8px] mt-[10px] ml-[4px] flex-1 overflow-hidden"
            style={{ flex: 1 }}
          >
                {/* 2.1. Секция "Фильтры" */}
                <div
                  ref={filtersSectionRef}
                  className="flex flex-col bg-[#FFFFFF] rounded-[10px] flex-shrink-0"
                  style={{
                    maxHeight: '50%',
                    height: filterSectionHeight !== null ? `${filterSectionHeight}px` : 'auto',
                  }}
                >
            <div className="flex items-center justify-between p-[10px] flex-shrink-0 border-b border-[#EFF6FF]">
              <div className="flex items-center gap-[8px]">
                <img src={filterIcon} alt="Фильтры" className="w-[22px] h-[22px]" />
                <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
                  Фильтры
                </h3>
                <div className="flex items-center gap-[8px]">
                  {isLoadingViewFilters ? (
                    <div className="flex items-center gap-[6px] text-[11px] text-[#0177FB] font-medium">
                      <div className="w-[12px] h-[12px] border-2 border-[#0177FB] border-t-transparent rounded-full animate-spin"></div>
                      Загрузка...
                    </div>
                  ) : null}
                  {!isLoadingViewFilters && hasInvalidFilters() && (
                    <div className="w-[8px] h-[8px] bg-[#F59E0B] rounded-full"></div>
                  )}
                </div>
              </div>

              {/* Кнопка "Добавить фильтр" в правом верхнем углу */}
              <button
                onClick={handleAddFilter}
                className="flex items-center gap-[6px] text-[#0177FB] hover:text-[#0159C7] transition-colors cursor-pointer"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                >
                  <path
                    d="M8 3V13M3 8H13"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%]">
                  Добавить фильтр
                </span>
              </button>
            </div>

              <div
                ref={filtersScrollContainerRef}
                className="px-[10px] py-[10px] flex-1 overflow-y-auto custom-scrollbar"
              >
                <div className="">
                {isLoadingViewFilters || (!isColumnDisplaysLoaded && !isCurrentViewPlus && !!selectedViewId) ? (
                  <div className="flex items-center justify-center py-[20px]">
                    <div className="flex items-center gap-[8px] text-[12px] text-[#67758F]">
                      <div className="w-[16px] h-[16px] border-2 border-[#0177FB] border-t-transparent rounded-full animate-spin"></div>
                      Загрузка фильтров...
                    </div>
                  </div>
                ) : filters.length > 0 ? (
                  <>
                    {filters.map((filter, index) => (
                      <div key={filter.id} className={`w-full ${index < filters.length - 1 ? 'mb-[10px]' : ''}`}>
                        <FilterRow
                          filter={filterItemToBaseFilter(filter, index)}
                          questions={(modeQuestions || []) as any}
                          filterOperations={DEFAULT_FILTER_OPERATIONS}
                          onUpdate={(_numericId, field, value) => handleFilterRowUpdate(filter.id, field, value)}
                          onRemove={() => handleRemoveFilter(filter.id)}
                          disabled={false}
                        />
                      </div>
                    ))}
                  </>
                ) : (
                  <div className="flex items-center justify-center bg-[#F9FAFB] rounded-[6px] p-[10px] h-[56px]">
                    <p className="font-['Montserrat'] font-medium text-[12px] text-[#67758F] leading-[100%]">
                      Фильтры не применены
                    </p>
                  </div>
                )}
                </div>
              </div>
            </div>

                {/* Divider для изменения высоты секции фильтров */}
                <div
                  className="relative flex items-center justify-center resize-cursor-up-down group"
                  style={{ height: `${RESIZE_HANDLE_HEIGHT}px`, flexShrink: 0 }}
                  onMouseDown={handleFilterSectionResizeStart}
                  onMouseEnter={() => setIsHoveringHeightResize(true)}
                  onMouseLeave={() => {
                    setIsHoveringHeightResize(false);
                    setMouseX(null);
                  }}
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setMouseX(e.clientX - rect.left);
                  }}
                >
                  {/* Статичная серая линия (горизонтальная на всю ширину) - всегда видима */}
                  <div
                    style={{
                      position: 'absolute',
                      pointerEvents: 'none',
                      width: '100%',
                      height: '1px',
                      backgroundColor: '#EDEDED',
                      left: '0',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      zIndex: 1,
                    }}
                  />
                  {/* Линия с градиентом (CSS вместо SVG для производительности) */}
                  <div
                    style={{
                      position: 'absolute',
                      pointerEvents: 'none',
                      width: '200px',
                      height: '1px',
                      left: 0,
                      top: '50%',
                      transform: `translate(${mouseX !== null ? mouseX - 100 : 0}px, -50%)`,
                      zIndex: 5,
                      opacity: isHoveringHeightResize && mouseX !== null ? 1 : 0,
                      transition: 'opacity 0.15s ease-out',
                      background: 'linear-gradient(to right, transparent 0%, #0177FB 50%, transparent 100%)',
                      willChange: 'transform, opacity',
                    }}
                  />
                  {/* Невидимая область для захвата (расширенная за пределы разделителя) */}
                  <div
                    className="absolute inset-x-0 resize-cursor-up-down"
                    style={{
                      top: '-16px',
                      bottom: '-16px',
                      background: 'transparent',
                      border: '0',
                      boxShadow: 'none',
                      zIndex: 10,
                    }}
                  />
                </div>

                {/* 2.2. Секция "Отображение колонок" */}
                <div
                  className="flex flex-col overflow-hidden bg-[#FFFFFF] rounded-[10px] flex-1 min-h-0"
                >
              <div className="flex items-center justify-between mb-[14px] p-[10px] flex-shrink-0 border-b border-[#EFF6FF]">
              <div className="flex items-center gap-[8px]">
                <img src={columnIcon} alt="Отображение колонок" className="w-[22px] h-[22px]" />
              <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
                    Отображение колонок
                  </h3>
                </div>
                </div>

                {/* Поле поиска по колонкам */}
                <div className="px-[10px] mb-[10px] flex-shrink-0">
                  <div className="relative">
                    <img
                      src={searchIcon}
                      alt="Поиск"
                      className="absolute left-[10px] top-1/2 transform -translate-y-1/2 w-[16px] h-[16px] pointer-events-none"
                    />
                    <input
                      type="text"
                      value={columnSearchQuery}
                      onChange={(e) => setColumnSearchQuery(e.target.value)}
                      placeholder="Поиск по колонкам..."
                      className="w-full h-[36px] pl-[34px] pr-[10px] border border-[#F6F6F6] bg-[#F6F6F6] rounded-[6px] font-['Montserrat'] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none"
                    />
                    {columnSearchQuery && (
                      <button
                        onClick={() => setColumnSearchQuery("")}
                        className="absolute right-[10px] top-1/2 transform -translate-y-1/2 w-[16px] h-[16px] flex items-center justify-center text-[#67758F] hover:text-[#415170] transition-colors"
                      >
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                          <path
                            d="M9 3L3 9M3 3L9 9"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>

                <div className="overflow-y-auto flex-1 px-[10px] custom-scrollbar">
                  {isLoadingColumns || (!isColumnDisplaysLoaded && !isCurrentViewPlus && !!selectedViewId) ? (
                    <div className="py-[20px] text-center">
                      <div className="flex flex-col items-center gap-[10px]">
                        <div className="w-[20px] h-[20px] border-2 border-[#0177FB] border-t-transparent rounded-full animate-spin"></div>
                        <span className="font-['Montserrat'] font-medium text-[12px] text-[#9CA3AF] leading-[100%]">
                          Загрузка настроек колонок...
                        </span>
                      </div>
                    </div>
                  ) : columns.length > 0 ? (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={handleDragEnd}
                    >
                      <SortableContext
                        items={columns.map((col) => col.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <div className="flex flex-col gap-[2px]">
                          {filteredColumns.length > 0 ? (
                            filteredColumns.map((column) => (
                              <SortableColumnItem
                                key={column.id}
                                id={column.id}
                                column={column}
                                onToggle={() => handleColumnToggle(column.id)}
                              />
                            ))
                          ) : (
                            <div className="py-[20px] text-center">
                              <span className="font-['Montserrat'] font-medium text-[12px] text-[#9CA3AF] leading-[100%]">
                                Ничего не найдено
                              </span>
                            </div>
                          )}
                        </div>
                      </SortableContext>
                    </DndContext>
                  ) : (
                    <div className="py-[20px] text-center">
                      <span className="font-['Montserrat'] font-medium text-[12px] text-[#9CA3AF] leading-[100%]">
                        Для отчета нет колонок
                      </span>
                    </div>
                  )}
                </div>
                </div>
                </div>
          </div>
        </div>

      </div>

      <CreateViewModal
        isOpen={isCreateViewModalOpen}
        onClose={() => setIsCreateViewModalOpen(false)}
        onCreate={handleCreateView}
        mode={createViewModalMode}
        initialName=""
      />

      {/* Модальное окно действий с видом */}
      <ViewActionsModal
        isOpen={viewActionsModal.isOpen}
        onClose={handleCloseViewActionsModal}
        position={viewActionsModal.position}
        onRename={handleRenameView}
        onExport={() => {
          handleCloseViewActionsModal();
          handleExportView(viewActionsModal.viewId!, viewActionsModal.viewName);
        }}
        onDelete={handleDeleteView}
      />

      {/* Модальное окно редактирования названия вида */}
      <EditViewNameModal
        isOpen={editViewNameModal.isOpen}
        onClose={handleCloseEditViewNameModal}
        onSave={handleSaveViewName}
        initialName={editViewNameModal.viewName || ""}
      />

      {/* Модальное окно подтверждения удаления вида */}
      <DeleteViewConfirmModal
        isOpen={deleteViewModal.isOpen}
        onClose={handleCloseDeleteViewModal}
        onConfirm={handleConfirmDeleteView}
        viewName={deleteViewModal.viewName}
      />

      {/* Модальное окно экспорта в CSV */}
      <ExportModal
        isOpen={exportModal.isOpen}
        onClose={handleCloseExportModal}
        totalCount={exportModal.totalCount}
        isLoading={exportModal.isLoading}
        fileName={exportModal.fileName}
        onFileNameChange={handleExportFileNameChange}
        onExport={handleExport}
        viewName={exportModal.viewName}
        isExporting={exportModal.isExporting}
        exportProgress={exportModal.exportProgress}
        exportSuccess={exportModal.exportSuccess}
        exportedFileUrl={exportModal.exportedFileUrl}
      />
    </>
  );
};

export default FilterPanel;
