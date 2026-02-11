/**
 * Hook для управления resize секций в FilterPanel
 *
 * Управляет:
 * - Шириной секции видов (горизонтальный resize)
 * - Высотой секции фильтров (вертикальный resize)
 * - Авто-расчётом высоты по количеству фильтров
 * - Персистенцией в localStorage
 */

import { useState, useRef, useCallback, useEffect } from 'react';

// ==================== CONSTANTS ====================

const MIN_SECTION_WIDTH = 200; // Минимальная ширина секции в пикселях
const DEFAULT_VIEWS_WIDTH = 50; // Ширина секции "Виды" по умолчанию в процентах
const MIN_FILTER_SECTION_HEIGHT = 120; // Минимальная высота секции фильтров для ручного resize

// Экспортируем для использования в JSX
export const RESIZE_HANDLE_WIDTH = 8; // Ширина области для захвата resize в пикселях
export const RESIZE_HANDLE_HEIGHT = 8; // Высота области для захвата resize в пикселях

// ==================== TYPES ====================

interface UseResizablePanelsParams {
  isOpen: boolean; // Открыта ли панель (зарезервировано для оптимизации)
  viewId?: number | null; // ID текущего вида — при смене сбрасывается высота фильтров
}

interface UseResizablePanelsReturn {
  // === Ширина секции видов ===
  viewsSectionWidth: number;
  isResizingSections: boolean;
  handleSectionResizeStart: (e: React.MouseEvent) => void;

  // Hover state для width divider
  mouseY: number | null;
  isHoveringWidthResize: boolean;
  setIsHoveringWidthResize: (v: boolean) => void;
  setMouseY: (v: number | null) => void;

  // === Высота секции фильтров ===
  filterSectionHeight: number | null;
  isResizingFilterSection: boolean;
  handleFilterSectionResizeStart: (e: React.MouseEvent) => void;

  // Hover state для height divider
  mouseX: number | null;
  isHoveringHeightResize: boolean;
  setIsHoveringHeightResize: (v: boolean) => void;
  setMouseX: (v: number | null) => void;

  // === Утилиты для управления высотой ===
  checkIfFiltersOverflow: (filtersCount: number) => boolean;
  increaseHeightForNewFilter: () => void;
  decreaseHeightForRemovedFilter: () => void;

  // === Refs для JSX ===
  mainContentRef: React.RefObject<HTMLDivElement>;
  sectionsContainerRef: React.RefObject<HTMLDivElement>;
  filtersSectionRef: React.RefObject<HTMLDivElement>; // Вся секция фильтров (для измерения высоты)
  filtersScrollContainerRef: React.RefObject<HTMLDivElement>; // Внутренний контейнер (для скролла)
}

// ==================== HOOK ====================

export function useResizablePanels({
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  isOpen: _isOpen,
  viewId,
}: UseResizablePanelsParams): UseResizablePanelsReturn {
  // Suppress unused variable warning for reserved parameter
  void _isOpen;

  // === Состояния для изменения ширины секций ===
  const [viewsSectionWidth, setViewsSectionWidth] = useState<number>(() => {
    const saved = localStorage.getItem('filterPanelViewsSectionWidth');
    return saved ? parseFloat(saved) : DEFAULT_VIEWS_WIDTH;
  });
  const [isResizingSections, setIsResizingSections] = useState(false);
  const [resizeStartX, setResizeStartX] = useState(0);
  const [resizeStartWidth, setResizeStartWidth] = useState(0);
  const [mouseY, setMouseY] = useState<number | null>(null); // Позиция курсора для ресайза ширины
  const [isHoveringWidthResize, setIsHoveringWidthResize] = useState(false);

  // === Состояния для изменения высоты секции фильтров ===
  const [filterSectionHeight, setFilterSectionHeight] = useState<number | null>(null); // null = CSS height: 'auto'
  const [isResizingFilterSection, setIsResizingFilterSection] = useState(false);
  const [resizeStartY, setResizeStartY] = useState(0);
  const [resizeStartHeight, setResizeStartHeight] = useState(0);
  const [mouseX, setMouseX] = useState<number | null>(null); // Позиция курсора для ресайза высоты
  const [isHoveringHeightResize, setIsHoveringHeightResize] = useState(false);

  // === Refs ===
  const mainContentRef = useRef<HTMLDivElement>(null);
  const sectionsContainerRef = useRef<HTMLDivElement>(null);
  const filtersSectionRef = useRef<HTMLDivElement>(null); // Вся секция фильтров (для измерения высоты)
  const filtersScrollContainerRef = useRef<HTMLDivElement>(null); // Внутренний контейнер (для скролла)

  // === Функции для изменения ширины секций ===

  const handleSectionResizeStart = useCallback((event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();

    if (!mainContentRef.current) return;

    const containerWidth = mainContentRef.current.offsetWidth;
    const currentWidthPx = (viewsSectionWidth / 100) * containerWidth;

    setIsResizingSections(true);
    setResizeStartX(event.clientX);
    setResizeStartWidth(currentWidthPx);

    // Предотвращаем выделение текста при перетаскивании
    document.body.style.userSelect = 'none';
  }, [viewsSectionWidth]);

  const handleSectionResizeMove = useCallback((event: MouseEvent) => {
    if (!mainContentRef.current) return;

    const containerWidth = mainContentRef.current.offsetWidth;
    const deltaX = event.clientX - resizeStartX;
    const newWidthPx = resizeStartWidth + deltaX;

    // Ширина всех отступов: 4px (mr секции видов) + RESIZE_HANDLE_WIDTH + 4px (ml секции колонок)
    const totalGapWidth = 4 + RESIZE_HANDLE_WIDTH + 4;

    // Ограничиваем ширину с учетом минимальных значений для обеих секций
    const minWidthPx = MIN_SECTION_WIDTH;
    const maxWidthPx = containerWidth - MIN_SECTION_WIDTH - totalGapWidth;

    const clampedWidthPx = Math.max(minWidthPx, Math.min(maxWidthPx, newWidthPx));
    const newWidthPercent = (clampedWidthPx / containerWidth) * 100;

    setViewsSectionWidth(newWidthPercent);
  }, [resizeStartX, resizeStartWidth]);

  const handleSectionResizeEnd = useCallback(() => {
    setIsResizingSections(false);
    document.body.style.userSelect = '';

    // Сохраняем ширину в localStorage сразу
    setViewsSectionWidth((currentWidth) => {
      localStorage.setItem('filterPanelViewsSectionWidth', currentWidth.toString());
      return currentWidth;
    });
  }, []);

  // useEffect для обработки событий мыши при resize секций
  useEffect(() => {
    if (isResizingSections) {
      document.addEventListener('mousemove', handleSectionResizeMove);
      document.addEventListener('mouseup', handleSectionResizeEnd);

      return () => {
        document.removeEventListener('mousemove', handleSectionResizeMove);
        document.removeEventListener('mouseup', handleSectionResizeEnd);
      };
    }
  }, [isResizingSections, handleSectionResizeMove, handleSectionResizeEnd]);

  // === Функции для изменения высоты секции фильтров ===

  const handleFilterSectionResizeStart = useCallback((event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();

    if (!mainContentRef.current) return;

    // Определяем текущую высоту (используем getBoundingClientRect для точности)
    let currentHeight: number;
    if (filterSectionHeight !== null) {
      // Уже есть явно заданная высота
      currentHeight = filterSectionHeight;
    } else if (filtersSectionRef.current) {
      // При auto берём реальную высоту ВСЕЙ секции фильтров через getBoundingClientRect
      currentHeight = filtersSectionRef.current.getBoundingClientRect().height;
    } else {
      // Fallback на MIN
      currentHeight = MIN_FILTER_SECTION_HEIGHT;
    }

    // НЕ применяем MIN при старте — фиксируем текущую высоту как есть
    // MIN будет применяться только при движении мыши
    setFilterSectionHeight(currentHeight);

    setIsResizingFilterSection(true);
    setResizeStartY(event.clientY);
    setResizeStartHeight(currentHeight);

    // Предотвращаем выделение текста при перетаскивании
    document.body.style.userSelect = 'none';
  }, [filterSectionHeight]);

  const handleFilterSectionResizeMove = useCallback((event: MouseEvent) => {
    if (!mainContentRef.current) return;

    const containerHeight = mainContentRef.current.offsetHeight;
    const deltaY = event.clientY - resizeStartY; // Тянуть вниз = увеличение высоты фильтров
    const newHeight = resizeStartHeight + deltaY;

    // Ограничиваем высоту: минимум 140px, максимум - 50% от контейнера
    const minHeight = MIN_FILTER_SECTION_HEIGHT;
    const maxHeight = containerHeight * 0.5;
    const clampedHeight = Math.max(minHeight, Math.min(maxHeight, newHeight));

    setFilterSectionHeight(clampedHeight);
  }, [resizeStartY, resizeStartHeight]);

  const handleFilterSectionResizeEnd = useCallback(() => {
    setIsResizingFilterSection(false);
    document.body.style.userSelect = '';
  }, []);

  // useEffect для обработки событий мыши при resize секции фильтров
  useEffect(() => {
    if (isResizingFilterSection) {
      document.addEventListener('mousemove', handleFilterSectionResizeMove);
      document.addEventListener('mouseup', handleFilterSectionResizeEnd);

      return () => {
        document.removeEventListener('mousemove', handleFilterSectionResizeMove);
        document.removeEventListener('mouseup', handleFilterSectionResizeEnd);
      };
    }
  }, [isResizingFilterSection, handleFilterSectionResizeMove, handleFilterSectionResizeEnd]);

  // useEffect для сброса высоты фильтров при смене вида
  useEffect(() => {
    // При смене вида сбрасываем высоту к auto
    setFilterSectionHeight(null);
  }, [viewId]);

  // === Утилиты для управления высотой ===
  // При filterSectionHeight === null используется CSS height: 'auto' — браузер сам определяет высоту

  // При height: 'auto' браузер сам определяет overflow — всегда false
  const checkIfFiltersOverflow = useCallback((_count: number): boolean => {
    // При auto-режиме браузер сам справляется с overflow через maxHeight + скролл
    return false;
  }, []);

  // При height: 'auto' браузер сам увеличивает высоту — функция-заглушка
  const increaseHeightForNewFilter = useCallback(() => {
    // При auto-режиме браузер сам подстраивает высоту под содержимое
  }, []);

  // При height: 'auto' браузер сам уменьшает высоту — функция-заглушка
  const decreaseHeightForRemovedFilter = useCallback(() => {
    // При auto-режиме браузер сам подстраивает высоту под содержимое
  }, []);

  return {
    // Ширина секции видов
    viewsSectionWidth,
    isResizingSections,
    handleSectionResizeStart,
    mouseY,
    isHoveringWidthResize,
    setIsHoveringWidthResize,
    setMouseY,

    // Высота секции фильтров
    filterSectionHeight,
    isResizingFilterSection,
    handleFilterSectionResizeStart,
    mouseX,
    isHoveringHeightResize,
    setIsHoveringHeightResize,
    setMouseX,

    // Утилиты
    checkIfFiltersOverflow,
    increaseHeightForNewFilter,
    decreaseHeightForRemovedFilter,

    // Refs
    mainContentRef,
    sectionsContainerRef,
    filtersSectionRef,
    filtersScrollContainerRef,
  };
}
