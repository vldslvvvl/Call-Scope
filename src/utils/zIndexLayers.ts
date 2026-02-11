/**
 * Централизованная система z-index слоёв
 *
 * Использование:
 * import { Z_INDEX } from '@/utils/zIndexLayers';
 * style={{ zIndex: Z_INDEX.TOAST }}
 * className={`z-[${Z_INDEX.MODAL}]`}
 *
 * ВАЖНО: При добавлении новых элементов всегда используйте эти константы
 * вместо произвольных z-index значений.
 */

/**
 * Система слоёв z-index в приложении
 *
 * Уровни (от низкого к высокому):
 * 1. BASE (0-99) - Базовые UI элементы
 * 2. STICKY (100-199) - Sticky headers, fixed columns
 * 3. DROPDOWN (1000-1999) - Dropdowns, tooltips, autocomplete
 * 4. MODAL (2000-2999) - Модальные окна, overlay
 * 5. POPOVER (3000-3999) - Popovers поверх модалов
 * 6. NOTIFICATION (9000-9999) - Уведомления, alerts
 * 7. TOAST (MAX) - Toast сообщения (всегда поверх всего)
 */
export const Z_INDEX = {
  // ============================================================================
  // Уровень 1: Базовые элементы (0-99)
  // ============================================================================

  /** Базовый уровень (по умолчанию для всех элементов) */
  BASE: 0,

  /** UI элементы с небольшим приоритетом (карточки, переключатели) */
  UI_ELEMENT: 1,

  /** Элементы с минимальным поднятием (badges, icons) */
  RAISED: 5,

  /** Активные элементы при hover/focus */
  INTERACTIVE: 10,

  /** Элементы таблицы с приоритетом (фиксированные строки) */
  TABLE_CELL: 40,

  // ============================================================================
  // Уровень 2: Sticky & Fixed элементы (100-199)
  // ============================================================================

  /** Sticky table cells (фиксированные ячейки таблицы) */
  TABLE_STICKY_CELL: 100,

  /** Sticky headers (заголовки таблиц, навигация) */
  STICKY_HEADER: 110,

  /** Fixed sidebars (боковые панели) */
  SIDEBAR: 120,

  // ============================================================================
  // Уровень 3: Dropdowns & Tooltips (1000-1999)
  // ============================================================================

  /** Базовые dropdowns, select меню */
  DROPDOWN: 1000,

  /** Tooltips, hints */
  TOOLTIP: 1100,

  /** Autocomplete меню */
  AUTOCOMPLETE: 1200,

  /** Context меню (правый клик) */
  CONTEXT_MENU: 1300,

  /** Color picker, date picker */
  PICKER: 1400,

  // ============================================================================
  // Уровень 4: Модальные окна (2000-2999)
  // ============================================================================

  /** Overlay для модальных окон (затемнение фона) */
  MODAL_OVERLAY: 2000,

  /** Базовые модальные окна */
  MODAL: 2001,

  /** Модальные окна второго уровня (модал поверх модала) */
  MODAL_NESTED: 2100,

  /** Панели (FilterPanel, SidePanel) */
  PANEL: 2200,

  // ============================================================================
  // Уровень 5: Popovers (3000-3999)
  // ============================================================================

  /** Popovers поверх модалов (например, подтверждение внутри модала) */
  POPOVER: 3000,

  /** Confirmation dialogs внутри модалов */
  CONFIRMATION: 3100,

  // ============================================================================
  // Уровень 6: Уведомления (9000-9999)
  // ============================================================================

  /** Alerts, banners */
  ALERT: 9000,

  /** Notifications */
  NOTIFICATION: 9100,

  /** Loading overlays */
  LOADING_OVERLAY: 9200,

  // ============================================================================
  // Уровень 7: Toast (Максимальный приоритет)
  // ============================================================================

  /**
   * Toast уведомления - ВСЕГДА поверх всего
   * Использует максимально возможное значение для 32-bit signed integer
   */
  TOAST: 2147483647,

} as const;

/**
 * Типы z-index слоёв
 */
export type ZIndexLayer = typeof Z_INDEX[keyof typeof Z_INDEX];

/**
 * Утилита для получения z-index с offset
 *
 * @param layer - Базовый слой
 * @param offset - Смещение относительно базового слоя
 * @returns Финальное значение z-index
 *
 * @example
 * // Dropdown на 5 уровней выше базового
 * getZIndex(Z_INDEX.DROPDOWN, 5) // => 1005
 */
export function getZIndex(layer: ZIndexLayer, offset: number = 0): number {
  return layer + offset;
}

/**
 * Проверка что z-index находится в правильном диапазоне
 *
 * @param zIndex - Значение для проверки
 * @returns true если значение валидно
 */
export function isValidZIndex(zIndex: number): boolean {
  return zIndex >= Z_INDEX.BASE && zIndex <= Z_INDEX.TOAST;
}

/**
 * Получить описание слоя по z-index значению
 *
 * @param zIndex - Значение z-index
 * @returns Название слоя или 'UNKNOWN'
 */
export function getLayerName(zIndex: number): string {
  const entries = Object.entries(Z_INDEX);
  const found = entries.find(([, value]) => value === zIndex);
  return found ? found[0] : 'UNKNOWN';
}

/**
 * Константы для часто используемых комбинаций
 */
export const Z_INDEX_PRESETS = {
  /** Dropdown внутри модала */
  MODAL_DROPDOWN: getZIndex(Z_INDEX.MODAL, 50),

  /** Tooltip внутри модала */
  MODAL_TOOLTIP: getZIndex(Z_INDEX.MODAL, 100),

  /** Context menu внутри таблицы */
  TABLE_CONTEXT_MENU: getZIndex(Z_INDEX.CONTEXT_MENU, 1),

} as const;
