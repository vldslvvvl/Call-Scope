/**
 * Типы для FilterPanel компонентов
 * Вынесены из FilterPanel.tsx для переиспользования
 */

// =====================================================
// FILTER TYPES
// =====================================================

/** Тип фильтра в UI */
export type FilterType = 'date' | 'number' | 'text' | 'list' | 'question';

/**
 * Локальный фильтр (UI)
 */
export interface FilterItem {
  id: string;                              // Локальный ID (filter1, filter2, ...)
  name: string;                            // Название вопроса
  filterType: FilterType;                  // Тип фильтра
  operator: string;                        // range, exact_date, contains, etc.
  value: string;
  valueTo?: string;                        // Для диапазона дат
  questionId?: number;                     // mode_question_id
}

/**
 * Загруженный фильтр с бэкенда (для отслеживания изменений)
 */
export interface LoadedFilter {
  id: number;
  table_settings_id: number;
  mode_question_id: number;
  operation: string;
  value: string;
}

/**
 * Удалённый фильтр (для batch delete)
 */
export interface DeletedFilter {
  id: number;                              // ID фильтра на бэке
  mode_question_id: number;
  operation: string;
  value: string;
}

/**
 * Изменение фильтра для diff
 */
export interface FilterChange {
  type: 'update' | 'create' | 'delete';
  filter: FilterItem;
  originalFilter?: LoadedFilter;           // для обновлений
  backendId?: number;                      // ID фильтра на бэке для обновлений
}

/**
 * Фильтр из batch endpoint (initialFilters)
 */
export interface FilterFromBatch {
  id: number;
  mode_question_id: number;
  operation: string;
  value: string;
}

/**
 * Ответ API создания фильтра
 */
export interface CreateFilterResponse {
  id: number;
  mode_question_id: number;
  operation: string;
  value: string;
}

// =====================================================
// COLUMN TYPES
// =====================================================

/**
 * Колонка таблицы (UI)
 */
export interface ColumnItem {
  id: string;
  name: string;
  label?: string;                          // Для совместимости с SortableColumnItem
  isVisible: boolean;
  questionId?: number;                     // ID вопроса из modeQuestions
  columnDisplayId?: number;                // ID записи column_display
}

/**
 * Column display из batch endpoint (initialColumnDisplays)
 * Упрощённая версия без table_settings_id
 */
export interface ColumnDisplayFromBatch {
  id: number;
  mode_question_id: number;
  is_on: boolean;
}

// =====================================================
// VIEW TYPES
// =====================================================

/**
 * Элемент списка видов
 */
export interface ViewItem {
  id: string;
  name: string;
  type: "view" | "user";
  avatarColor?: string;
  isActive?: boolean;
  userId?: number;
  userName?: string | null;
}

/**
 * Состояние модального окна действий над видом
 */
export interface ViewActionsModalState {
  isOpen: boolean;
  position: { x: number; y: number } | null;
  viewId: number | null;
  viewName: string | null;
}

/**
 * Данные вида с бэкенда
 */
export interface TableView {
  id: number;
  name: string;
  user_id: number;
  mode_id?: number;
}

/**
 * Настройка отображения колонки
 */
export interface ColumnDisplay {
  id: number;
  table_settings_id: number;
  mode_question_id: number;
  is_on: boolean;
}

/**
 * Данные пользователя из AuthContext
 */
export interface UserData {
  id?: string;
  user_id?: string;
  company_role?: string;
  is_admin?: boolean;
}

/**
 * Props для компонента ViewsSection
 */
export interface ViewsSectionProps {
  // Состояние загрузки
  isLoadingViews: boolean;
  isSendingFilters: boolean;
  isSavingColumnDisplays: boolean;

  // Данные видов
  viewItems: ViewItem[];
  tableViews: TableView[];
  selectedViewId: number | null;
  isCurrentViewPlus: boolean;

  // Пользователи
  currentUserId: number | null;
  userData: UserData | null;

  // Размеры
  viewsSectionWidth: number;

  // Флаги состояния
  hasUnsavedChanges: boolean;

  // Проверки состояния
  hasDefaultViewColumnChanges: () => boolean;
  hasDefaultViewFilters: () => boolean;

  // Callbacks
  onViewSelect: (viewId: string, isCurrentPlus: boolean) => void;
  onCreateNewView: () => void;
  onCreateView: (viewName: string) => void;
  onSaveColumnDisplaysChanges: () => void;
  onSetCreateViewModalOpen: (open: boolean) => void;
  onSetViewActionsModal: (state: ViewActionsModalState) => void;
}
