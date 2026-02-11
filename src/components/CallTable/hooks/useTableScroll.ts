import { useState, useRef, useCallback, useEffect, RefObject } from 'react';

/**
 * Настройки чувствительности скроллбара
 */
const WHEEL_SENSITIVITY = 2.0;
const KEYBOARD_SCROLL_STEP = 0.2;
const KEYBOARD_PAGE_STEP = 0.9;

interface UseTableScrollOptions {
  /** Ref на контейнер с контентом для скролла */
  scrollContainerRef: RefObject<HTMLDivElement>;
  /** Количество колонок для определения необходимости скроллбара */
  columnsCount: number;
  /** Callback при скролле (например, для скрытия drag иконки) */
  onScroll?: () => void;
}

interface UseTableScrollReturn {
  /** Ширина thumb в процентах */
  scrollThumbWidth: number;
  /** Позиция thumb в процентах */
  scrollThumbLeft: number;
  /** Нужно ли показывать скроллбар */
  showScrollbar: boolean;
  /** Идёт ли перетаскивание thumb */
  isDraggingScrollbar: boolean;
  /** Ref для scrollbar контейнера */
  scrollbarRef: RefObject<HTMLDivElement>;
  /** Ref для thumb элемента */
  scrollThumbRef: RefObject<HTMLDivElement>;
  /** Ref для wrapper скроллбара */
  scrollbarWrapperRef: RefObject<HTMLDivElement>;
  /** Обработчик клика по скроллбару */
  handleScrollbarClick: (event: React.MouseEvent<HTMLDivElement>) => void;
  /** Обработчик mousedown на скроллбаре */
  handleScrollbarMouseDown: (event: React.MouseEvent<HTMLDivElement>) => void;
  /** Обработчик mousedown на thumb */
  handleScrollThumbMouseDown: (event: React.MouseEvent) => void;
  /** Обработчик клавиатуры для скролла */
  handleKeyDown: (event: React.KeyboardEvent) => void;
  /** Принудительное обновление размеров скроллбара */
  updateScrollThumb: () => void;
}

/**
 * Хук для управления горизонтальным скроллом таблицы
 * с кастомным скроллбаром
 */
export function useTableScroll({
  scrollContainerRef,
  columnsCount,
  onScroll,
}: UseTableScrollOptions): UseTableScrollReturn {
  // Состояния thumb
  const [scrollThumbWidth, setScrollThumbWidth] = useState<number>(20);
  const [scrollThumbLeft, setScrollThumbLeft] = useState<number>(0);
  const [showScrollbar, setShowScrollbar] = useState<boolean>(false);

  // Состояния для перетаскивания
  const [isDraggingScrollbar, setIsDraggingScrollbar] = useState(false);
  const [dragStartX, setDragStartX] = useState(0);
  const [, setDragStartScrollLeft] = useState(0);

  // Refs
  const scrollbarRef = useRef<HTMLDivElement>(null);
  const scrollThumbRef = useRef<HTMLDivElement>(null);
  const scrollbarWrapperRef = useRef<HTMLDivElement>(null);
  const isScrollbarMouseDownRef = useRef(false);
  const thumbOffsetRef = useRef<number>(0);
  // Синхронный флаг для блокировки click после drag
  const isDraggingRef = useRef(false);

  // Обновление размеров thumb
  const updateScrollThumb = useCallback(() => {
    if (!scrollContainerRef.current) return;

    const { scrollWidth, clientWidth, scrollLeft } = scrollContainerRef.current;

    // Показываем скроллбар если есть колонки
    setShowScrollbar(columnsCount > 0);

    if (scrollWidth <= clientWidth) {
      setScrollThumbWidth(100);
      setScrollThumbLeft(0);
      return;
    }

    const thumbSize = (clientWidth / scrollWidth) * 100;
    const thumbPos = (scrollLeft / (scrollWidth - clientWidth)) * (100 - thumbSize);

    setScrollThumbWidth(thumbSize);
    setScrollThumbLeft(thumbPos);
  }, [scrollContainerRef, columnsCount]);

  // Клик по скроллбару (не на thumb)
  const handleScrollbarClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      // Блокируем click если был drag (isDraggingRef устанавливается синхронно)
      if (isDraggingRef.current || isScrollbarMouseDownRef.current) {
        isDraggingRef.current = false;
        isScrollbarMouseDownRef.current = false;
        return;
      }

      if (!scrollContainerRef.current || !scrollbarRef.current) return;

      const scrollbarRect = scrollbarRef.current.getBoundingClientRect();
      const clickX = event.clientX - scrollbarRect.left;
      const scrollbarWidth = scrollbarRect.width;
      const clickPercentage = clickX / scrollbarWidth;

      const { scrollWidth, clientWidth } = scrollContainerRef.current;
      const maxScrollLeft = scrollWidth - clientWidth;
      const newScrollLeft = clickPercentage * maxScrollLeft;

      scrollContainerRef.current.scrollTo({
        left: newScrollLeft,
        behavior: 'smooth',
      });
    },
    [scrollContainerRef]
  );

  // MouseDown на скроллбаре
  const handleScrollbarMouseDown = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (
        scrollThumbRef.current &&
        (event.target === scrollThumbRef.current ||
          scrollThumbRef.current.contains(event.target as Node))
      ) {
        return;
      }

      event.preventDefault();
      isScrollbarMouseDownRef.current = true;
      isDraggingRef.current = true;

      if (!scrollContainerRef.current || !scrollbarRef.current) return;

      setIsDraggingScrollbar(true);
      setDragStartX(event.clientX);

      const scrollbarRect = scrollbarRef.current.getBoundingClientRect();
      const clickX = event.clientX - scrollbarRect.left;
      const scrollbarWidth = scrollbarRect.width;

      if (!scrollThumbRef.current) return;
      const thumbWidth = scrollThumbRef.current.offsetWidth;

      const { scrollWidth, clientWidth } = scrollContainerRef.current;
      const maxScrollLeft = scrollWidth - clientWidth;

      const thumbCenterX = clickX;
      const thumbLeftX = Math.max(
        0,
        Math.min(scrollbarWidth - thumbWidth, thumbCenterX - thumbWidth / 2)
      );

      const maxThumbX = scrollbarWidth - thumbWidth;
      const scrollPercentage = maxThumbX > 0 ? thumbLeftX / maxThumbX : 0;
      const newScrollLeft = scrollPercentage * maxScrollLeft;

      scrollContainerRef.current.scrollLeft = newScrollLeft;
      setDragStartScrollLeft(newScrollLeft);
      thumbOffsetRef.current = thumbWidth / 2;

      document.body.style.userSelect = 'none';
    },
    [scrollContainerRef]
  );

  // MouseDown на thumb
  const handleScrollThumbMouseDown = useCallback(
    (event: React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      isDraggingRef.current = true;

      if (!scrollContainerRef.current || !scrollbarRef.current || !scrollThumbRef.current) return;

      setIsDraggingScrollbar(true);
      setDragStartX(event.clientX);
      setDragStartScrollLeft(scrollContainerRef.current.scrollLeft);

      const thumbRect = scrollThumbRef.current.getBoundingClientRect();
      thumbOffsetRef.current = event.clientX - thumbRect.left;

      document.body.style.userSelect = 'none';
    },
    [scrollContainerRef]
  );

  // Обработка движения мыши при перетаскивании
  const handleMouseMove = useCallback(
    (event: MouseEvent) => {
      if (
        !isDraggingScrollbar ||
        !scrollContainerRef.current ||
        !scrollbarRef.current ||
        !scrollThumbRef.current
      )
        return;

      const scrollbarRect = scrollbarRef.current.getBoundingClientRect();
      const scrollbarWidth = scrollbarRect.width;
      const { scrollWidth, clientWidth } = scrollContainerRef.current;
      const maxScrollLeft = scrollWidth - clientWidth;

      const currentMouseX = event.clientX - scrollbarRect.left;
      const desiredThumbLeftX = currentMouseX - thumbOffsetRef.current;

      const thumbWidth = scrollThumbRef.current.offsetWidth;
      const maxThumbX = scrollbarWidth - thumbWidth;
      const clampedThumbLeftX = Math.max(0, Math.min(maxThumbX, desiredThumbLeftX));

      const scrollPercentage = maxThumbX > 0 ? clampedThumbLeftX / maxThumbX : 0;
      const newScrollLeft = scrollPercentage * maxScrollLeft;

      scrollContainerRef.current.scrollLeft = newScrollLeft;
    },
    [isDraggingScrollbar, scrollContainerRef]
  );

  // Обработка отпускания мыши
  const handleMouseUp = useCallback(() => {
    setIsDraggingScrollbar(false);
    isScrollbarMouseDownRef.current = false;
    document.body.style.userSelect = '';
    // Отложенный сброс isDraggingRef — после click события
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 0);
  }, []);

  // Обработка колеса мыши
  const handleWheelScroll = useCallback(
    (event: WheelEvent) => {
      if (!scrollContainerRef.current) return;

      if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        event.preventDefault();
        const scrollDelta = event.deltaX || event.deltaY;
        scrollContainerRef.current.scrollLeft += scrollDelta * WHEEL_SENSITIVITY;
      }
    },
    [scrollContainerRef]
  );

  // Обработка клавиатуры
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (!scrollContainerRef.current) return;

      const { scrollWidth, clientWidth, scrollLeft } = scrollContainerRef.current;
      const maxScrollLeft = scrollWidth - clientWidth;
      const scrollStep = clientWidth * KEYBOARD_SCROLL_STEP;

      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          scrollContainerRef.current.scrollLeft = Math.max(0, scrollLeft - scrollStep);
          break;
        case 'ArrowRight':
          event.preventDefault();
          scrollContainerRef.current.scrollLeft = Math.min(maxScrollLeft, scrollLeft + scrollStep);
          break;
        case 'Home':
          if (event.ctrlKey) {
            event.preventDefault();
            scrollContainerRef.current.scrollLeft = 0;
          }
          break;
        case 'End':
          if (event.ctrlKey) {
            event.preventDefault();
            scrollContainerRef.current.scrollLeft = maxScrollLeft;
          }
          break;
        case 'PageUp':
          event.preventDefault();
          scrollContainerRef.current.scrollLeft = Math.max(
            0,
            scrollLeft - clientWidth * KEYBOARD_PAGE_STEP
          );
          break;
        case 'PageDown':
          event.preventDefault();
          scrollContainerRef.current.scrollLeft = Math.min(
            maxScrollLeft,
            scrollLeft + clientWidth * KEYBOARD_PAGE_STEP
          );
          break;
      }
    },
    [scrollContainerRef]
  );

  // Effect для обработки перетаскивания
  useEffect(() => {
    if (isDraggingScrollbar) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);

      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDraggingScrollbar, dragStartX, handleMouseMove, handleMouseUp]);

  // Effect для wheel события
  useEffect(() => {
    const scrollElement = scrollContainerRef.current;
    if (!scrollElement) return;

    const handleScroll = () => {
      updateScrollThumb();
      onScroll?.();
    };

    scrollElement.addEventListener('wheel', handleWheelScroll, { passive: false });
    scrollElement.addEventListener('scroll', handleScroll);

    return () => {
      scrollElement.removeEventListener('wheel', handleWheelScroll);
      scrollElement.removeEventListener('scroll', handleScroll);
    };
  }, [scrollContainerRef, handleWheelScroll, updateScrollThumb, onScroll]);

  // Effect для обновления thumb при изменении размеров
  useEffect(() => {
    const scrollElement = scrollContainerRef.current;
    if (!scrollElement) return;

    scrollElement.addEventListener('scroll', updateScrollThumb);
    updateScrollThumb();

    window.addEventListener('resize', updateScrollThumb);

    return () => {
      scrollElement.removeEventListener('scroll', updateScrollThumb);
      window.removeEventListener('resize', updateScrollThumb);
    };
  }, [scrollContainerRef, updateScrollThumb, columnsCount]);

  // Effect для обновления после небольшой задержки (DOM update)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      updateScrollThumb();
    }, 100);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [columnsCount, updateScrollThumb]);

  return {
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
  };
}
