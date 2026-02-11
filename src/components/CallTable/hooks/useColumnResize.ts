import { useState, useCallback, useEffect, Dispatch, SetStateAction } from 'react';
import { ColumnOrder, ModeQuestion } from '../types';
import { updateQuestion } from '../services/tableDataService';
import type { UpdateQuestionData } from '../services/tableDataService';

/**
 * Опции для хука useColumnResize
 */
interface UseColumnResizeOptions {
  /** Порядок колонок */
  columnOrder: ColumnOrder[];
  /** Setter для порядка колонок */
  setColumnOrder: Dispatch<SetStateAction<ColumnOrder[]>>;
  /** Список вопросов режима */
  modeQuestions: ModeQuestion[];
  /** Setter для вопросов режима */
  setModeQuestions: Dispatch<SetStateAction<ModeQuestion[]>>;
  /** Callback для показа toast-сообщения об ошибке */
  onToast?: (message: string) => void;
  /** Callback для обновления позиции drag-иконки во время ресайза (null = сброс) */
  onDragIconPositionUpdate?: (rect: DOMRect | null) => void;
  /** Callback для обновления hovered column ID после resize */
  onHoverChange?: (columnId: string | null) => void;
  /** Ref на флаг: идёт ли drag & drop колонки (для отключения resize во время перетаскивания) */
  isDraggingRef?: React.RefObject<boolean>;
}

/**
 * Возвращаемые значения хука useColumnResize
 */
interface UseColumnResizeReturn {
  /** ID колонки, которая будет resize-иться (может быть текущая или предыдущая) */
  hoveredResizeColumn: string | null;
  /** ID колонки, НА которой находится мышь в зоне resize (для курсора) */
  resizeZoneActiveOnColumn: string | null;
  /** Идёт ли resize */
  isResizing: boolean;
  /** ID колонки, которая resize-ится */
  resizeColumnId: string | null;
  /** ID колонки для визуального отображения (ховер, иконка) при ресайзе через левый край */
  resizeVisualColumnId: string | null;
  /** Позиция полоски resize */
  resizeLinePosition: { x: number; columnId: string | null };
  /** Обработчик движения мыши на заголовке колонки */
  handleColumnHeaderMouseMove: (
    event: React.MouseEvent,
    columnId: string,
    element: HTMLElement
  ) => void;
  /** Обработчик ухода мыши с заголовка колонки */
  handleColumnHeaderMouseLeave: () => void;
  /** Обработчик начала resize */
  handleResizeStart: (event: React.MouseEvent, columnId: string, fromLeftEdge?: boolean) => void;
  /** Глобальный обработчик движения мыши на контейнере заголовков */
  handleHeaderRowMouseMove: (event: React.MouseEvent) => void;
}

/**
 * Хук для управления resize колонок таблицы
 */
export function useColumnResize({
  columnOrder,
  setColumnOrder,
  modeQuestions,
  setModeQuestions,
  onToast,
  onDragIconPositionUpdate,
  onHoverChange,
  isDraggingRef,
}: UseColumnResizeOptions): UseColumnResizeReturn {
  // Состояния для resize колонок
  const [hoveredResizeColumn, setHoveredResizeColumn] = useState<string | null>(null);
  const [resizeZoneActiveOnColumn, setResizeZoneActiveOnColumn] = useState<string | null>(null);
  const [isResizing, setIsResizing] = useState<boolean>(false);
  const [resizeStartX, setResizeStartX] = useState<number>(0);
  const [resizeColumnId, setResizeColumnId] = useState<string | null>(null);
  const [resizeStartWidth, setResizeStartWidth] = useState<number>(0);
  const [resizeCurrentWidth, setResizeCurrentWidth] = useState<number>(0);
  const [resizeLinePosition, setResizeLinePosition] = useState<{
    x: number;
    columnId: string | null;
  }>({ x: 0, columnId: null });
  // ID колонки для визуального отображения при ресайзе через левый край (колонка Б, когда ресайзим А)
  const [resizeVisualColumnId, setResizeVisualColumnId] = useState<string | null>(null);

  // Функция для установки состояний resize
  const setResizeState = (targetColumnId: string | null, activeOnColumnId: string | null) => {
    setHoveredResizeColumn(targetColumnId);
    setResizeZoneActiveOnColumn(activeOnColumnId);
  };

  // Функция для обработки mouse move на заголовке колонки
  const handleColumnHeaderMouseMove = useCallback(
    (event: React.MouseEvent, columnId: string, element: HTMLElement) => {
      if (isResizing) return; // Не меняем курсор во время резайза

      const mouseX = event.clientX;
      const rect = element.getBoundingClientRect();

      const RESIZE_ZONE = 10; // px
      const rightZone = rect.right - RESIZE_ZONE;
      const leftZone = rect.left + RESIZE_ZONE;

      // Правая зона — resize текущей колонки
      if (mouseX >= rightZone) {
        setResizeState(columnId, columnId); // target = текущая, active = текущая
        setResizeLinePosition({ x: rect.right, columnId });
        return;
      }

      // Левая зона — resize предыдущей колонки (если есть)
      if (mouseX <= leftZone) {
        const currentIndex = columnOrder.findIndex((col) => col.id === columnId);

        if (currentIndex > 0) {
          const prevColumnId = columnOrder[currentIndex - 1].id;
          setResizeState(prevColumnId, columnId); // target = предыдущая, active = текущая
          // Позиция линии — левый край текущей колонки (= правый край предыдущей)
          setResizeLinePosition({ x: rect.left, columnId: prevColumnId });
          return;
        }
      }

      // Вне зон resize
      setResizeState(null, null);
      setResizeLinePosition({ x: 0, columnId: null });
    },
    [isResizing, columnOrder]
  );

  // Функция для обработки mouse leave с заголовка колонки
  const handleColumnHeaderMouseLeave = useCallback(() => {
    if (!isResizing) {
      setResizeState(null, null);
      setResizeLinePosition({ x: 0, columnId: null });
    }
  }, [isResizing]);

  // Сбрасываем resize состояние при начале drag & drop
  // Используем интервал для проверки ref, так как ref не вызывает ре-рендер
  useEffect(() => {
    if (!isDraggingRef) return;

    const checkDragging = () => {
      if (isDraggingRef.current) {
        setHoveredResizeColumn(null);
        setResizeZoneActiveOnColumn(null);
        setResizeLinePosition({ x: 0, columnId: null });
      }
    };

    // Проверяем сразу и подписываемся на изменения через короткий интервал
    const intervalId = setInterval(checkDragging, 50);
    checkDragging();

    return () => clearInterval(intervalId);
  }, [isDraggingRef]);

  // Глобальный обработчик движения мыши на контейнере заголовков
  // Гарантированно отслеживает позицию мыши, даже между колонками
  const handleHeaderRowMouseMove = useCallback(
    (event: React.MouseEvent) => {
      // Отключаем resize логику если идёт resize или drag & drop
      if (isResizing || isDraggingRef?.current) return;

      const mouseX = event.clientX;
      const RESIZE_ZONE = 10; // px с каждой стороны

      // Находим все колонки в контейнере
      const headerRow = event.currentTarget as HTMLElement;
      const columnHeaders = headerRow.querySelectorAll<HTMLElement>('[data-column-id]');

      let foundResizeZone = false;

      for (const columnElement of columnHeaders) {
        const rect = columnElement.getBoundingClientRect();
        const columnId = columnElement.getAttribute('data-column-id');

        if (!columnId) continue;

        // Проверяем, находится ли мышь в пределах этой колонки по горизонтали
        // Строгая граница: пиксель на границе принадлежит СЛЕДУЮЩЕЙ колонке
        // Это согласуется с поведением браузера (onMouseEnter)
        if (mouseX >= rect.left && mouseX < rect.right) {
          const rightZone = rect.right - RESIZE_ZONE;
          const leftZone = rect.left + RESIZE_ZONE;

          // Правая зона — resize текущей колонки
          if (mouseX >= rightZone) {
            setResizeState(columnId, columnId);
            setResizeLinePosition({ x: rect.right, columnId });
            foundResizeZone = true;
            break;
          }

          // Левая зона — resize предыдущей колонки (если есть)
          if (mouseX <= leftZone) {
            const currentIndex = columnOrder.findIndex((col) => col.id === columnId);

            if (currentIndex > 0) {
              const prevColumnId = columnOrder[currentIndex - 1].id;
              setResizeState(prevColumnId, columnId);
              setResizeLinePosition({ x: rect.left, columnId: prevColumnId });
              foundResizeZone = true;
              break;
            }
          }

          // Вне зон resize, но внутри колонки
          break;
        }

        // Проверяем gap между колонками (мышь между правым краем этой и левым краем следующей)
        const currentIndex = columnOrder.findIndex((col) => col.id === columnId);
        if (currentIndex >= 0 && currentIndex < columnOrder.length - 1) {
          const nextColumnId = columnOrder[currentIndex + 1].id;
          const nextElement = headerRow.querySelector<HTMLElement>(`[data-column-id="${nextColumnId}"]`);

          if (nextElement) {
            const nextRect = nextElement.getBoundingClientRect();
            // Мышь в gap между колонками
            if (mouseX > rect.right && mouseX < nextRect.left) {
              // Считаем это зоной resize текущей колонки
              setResizeState(columnId, columnId);
              setResizeLinePosition({ x: rect.right, columnId });
              foundResizeZone = true;
              break;
            }
          }
        }
      }

      // Если не нашли зону resize — сбрасываем состояние
      if (!foundResizeZone) {
        setResizeState(null, null);
        setResizeLinePosition({ x: 0, columnId: null });
      }
    },
    [isResizing, isDraggingRef, columnOrder]
  );

  // Функция для начала резайза колонки
  // fromLeftEdge: true если ресайзим через левый край следующей колонки
  const handleResizeStart = useCallback(
    (event: React.MouseEvent, columnId: string, fromLeftEdge?: boolean) => {
      event.preventDefault();
      event.stopPropagation();

      const currentColumn = columnOrder.find((col) => col.id === columnId);
      if (!currentColumn) {
        return;
      }

      // Извлекаем текущую ширину
      const currentWidth =
        parseInt(
          String(currentColumn.width.width || '220px').replace('px', '')
        ) || 220;

      // Получаем позицию края колонки
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      // Если ресайзим через левый край, используем левую границу элемента (= правый край ресайзимой колонки)
      const edgeX = fromLeftEdge ? rect.left : rect.right;

      // Находим ID визуальной колонки (той, на которой был курсор при начале ресайза)
      // При ресайзе через левый край - это текущий элемент (resizeZoneActiveOnColumn)
      const visualColumnId = fromLeftEdge ? resizeZoneActiveOnColumn : null;

      setIsResizing(true);
      setResizeStartX(event.clientX);
      setResizeColumnId(columnId);
      setResizeStartWidth(currentWidth);
      setResizeCurrentWidth(currentWidth);
      setResizeLinePosition({ x: edgeX, columnId });
      setResizeVisualColumnId(visualColumnId);
    },
    [columnOrder, resizeZoneActiveOnColumn]
  );

  // Функция для обработки движения мыши во время резайза
  const handleResizeMove = useCallback(
    (event: MouseEvent) => {
      if (!isResizing || !resizeColumnId) return;

      const deltaX = event.clientX - resizeStartX;
      const MAX_WIDTH = 1000;

      const desiredWidth = resizeStartWidth + deltaX;

      // Обновляем ширину колонки динамически, сохраняя minWidth
      setColumnOrder((prevColumns) => {
        // Получаем минимальную ширину из настроек колонки
        const currentColumn = prevColumns.find((col) => col.id === resizeColumnId);
        const minWidthFromColumn = currentColumn?.width?.minWidth
          ? parseInt(String(currentColumn.width.minWidth).replace('px', ''))
          : 29;
        const MIN_WIDTH = minWidthFromColumn;

        const clampedWidth = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, desiredWidth));
        setResizeCurrentWidth(clampedWidth);

        const updatedColumns = prevColumns.map((col) =>
          col.id === resizeColumnId
            ? {
                ...col,
                width: {
                  ...col.width,
                  width: `${clampedWidth}px`,
                  minWidth: col.width.minWidth || `${MIN_WIDTH}px`,
                },
              }
            : col
        );

        // Обновляем позицию полоски и drag-иконки после обновления DOM
        requestAnimationFrame(() => {
          // Находим элемент ресайзимой колонки в DOM
          const columnElement = document.querySelector(
            `[data-column-id="${resizeColumnId}"]`
          ) as HTMLElement;

          if (columnElement) {
            const rect = columnElement.getBoundingClientRect();
            setResizeLinePosition({ x: rect.right, columnId: resizeColumnId });

            // Если есть визуальная колонка (ресайз через левый край), обновляем иконку по ней
            if (resizeVisualColumnId) {
              const visualColumnElement = document.querySelector(
                `[data-column-id="${resizeVisualColumnId}"]`
              ) as HTMLElement;
              if (visualColumnElement) {
                const visualRect = visualColumnElement.getBoundingClientRect();
                onDragIconPositionUpdate?.(visualRect);
              }
            } else {
              // Обычный ресайз - обновляем позицию drag-иконки по ресайзимой колонке
              onDragIconPositionUpdate?.(rect);
            }
          } else {
            // Fallback: используем позицию курсора, если элемент не найден
            setResizeLinePosition({ x: event.clientX, columnId: resizeColumnId });
          }
        });

        return updatedColumns;
      });
    },
    [isResizing, resizeColumnId, resizeVisualColumnId, resizeStartX, resizeStartWidth, setColumnOrder, onDragIconPositionUpdate]
  );

  // Функция для сохранения ширины колонки через демо-режим (localStorage)
  const saveColumnWidth = useCallback(
    async (columnId: string, newWidth: number) => {
      try {
        // Извлекаем ID вопроса из columnId (формат: col-question-{id})
        const questionId = parseInt(columnId.replace('col-question-', ''));

        const question = modeQuestions.find((q) => q.id === questionId);

        if (!question) {
          return;
        }

        // Получаем существующие данные CSS или создаем новые
        let cssData = {
          width: newWidth,
          fixed: false,
          filled: false,
          inversion: false,
        };

        // Получаем существующие данные frontend для сохранения всех полей
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let frontendData: any = {
          css: cssData,
        };

        // Если есть существующие данные, сохраняем их
        if (question.data) {
          try {
            const parsedData = JSON.parse(question.data);
            if (parsedData?.frontend) {
              // Сохраняем весь объект frontend
              frontendData = {
                ...parsedData.frontend,
                css: {
                  ...parsedData.frontend.css,
                  width: newWidth, // Обновляем только ширину
                },
              };
            }
          } catch {
            // Игнорируем ошибку парсинга
          }
        }

        // ДЕМО-РЕЖИМ: Используем моковую функцию updateQuestion вместо API запроса
        const updateData: UpdateQuestionData = {
          name: question.short_name || '',
          index: question.column_index || 1,
          reportId: question.report_id || 1,
          question: question.question_text || question.formula || null,
          context: question.context || null,
          answer_format: question.answer_format || '',
          answer_type: question.answer_type || '',
          data: {
            frontend: frontendData,
          },
        };

        // Сохраняем через моковую функцию
        await updateQuestion(questionId, updateData);

        // Обновляем локальные данные modeQuestions
        setModeQuestions((prevQuestions) =>
          prevQuestions.map((q) =>
            q.id === questionId
              ? {
                  ...q,
                  data: JSON.stringify({
                    frontend: frontendData,
                  }),
                }
              : q
          )
        );

        // Также обновляем columnOrder, чтобы изменения сразу отражались в интерфейсе
        setColumnOrder((prevColumns) => {
          const updatedColumns = prevColumns.map((col) =>
            col.id === columnId ? { ...col, width: { width: `${newWidth}px` } } : col
          );
          localStorage.setItem('tableColumnOrder', JSON.stringify(updatedColumns));
          return updatedColumns;
        });
      } catch (error) {
        console.error('[Demo] Ошибка при сохранении ширины колонки:', error);
        onToast?.('Ошибка при сохранении ширины колонки');
      }
    },
    [modeQuestions, setModeQuestions, setColumnOrder, onToast]
  );

  // Функция для завершения резайза колонки
  const handleResizeEnd = useCallback((event?: MouseEvent) => {
    if (!isResizing || !resizeColumnId) {
      return;
    }

    // Используем текущую ширину
    const finalWidth = resizeCurrentWidth || resizeStartWidth;

    // Сохраняем финальную ширину в localStorage, сохраняя minWidth
    setColumnOrder((prevColumns) => {
      const updatedColumns = prevColumns.map((col) =>
        col.id === resizeColumnId
          ? {
              ...col,
              width: {
                ...col.width,
                width: `${finalWidth}px`,
                minWidth: col.width.minWidth,
              },
            }
          : col
      );
      localStorage.setItem('tableColumnOrder', JSON.stringify(updatedColumns));
      return updatedColumns;
    });

    // Сохраняем новую ширину через API
    const columnIdToSave = resizeColumnId;
    const widthToSave = finalWidth;

    saveColumnWidth(columnIdToSave, widthToSave);

    setIsResizing(false);
    setResizeStartX(0);
    setResizeColumnId(null);
    setResizeStartWidth(0);
    setResizeCurrentWidth(0);
    setResizeVisualColumnId(null);

    // После resize обновляем состояние на основе позиции курсора
    if (event) {
      const mouseX = event.clientX;
      const RESIZE_ZONE = 10;
      // Находим колонку под курсором
      const headerRow = document.querySelector('tr[class*="flex"]');
      if (headerRow) {
        const columnHeaders = headerRow.querySelectorAll<HTMLElement>('[data-column-id]');
        let foundColumn = false;
        for (const columnElement of columnHeaders) {
          const rect = columnElement.getBoundingClientRect();
          if (mouseX >= rect.left && mouseX < rect.right) {
            const colId = columnElement.getAttribute('data-column-id');
            // Обновляем иконку и hover
            onDragIconPositionUpdate?.(rect);
            onHoverChange?.(colId);
            foundColumn = true;

            // Проверяем, находится ли курсор в зоне resize
            const rightZone = rect.right - RESIZE_ZONE;
            const leftZone = rect.left + RESIZE_ZONE;

            if (mouseX >= rightZone && colId) {
              // Правая зона — resize текущей колонки
              setResizeState(colId, colId);
              setResizeLinePosition({ x: rect.right, columnId: colId });
            } else if (mouseX <= leftZone && colId) {
              // Левая зона — resize предыдущей колонки
              const allColumns = Array.from(columnHeaders);
              const currentIndex = allColumns.indexOf(columnElement);
              if (currentIndex > 0) {
                const prevElement = allColumns[currentIndex - 1];
                const prevColId = prevElement.getAttribute('data-column-id');
                if (prevColId) {
                  setResizeState(prevColId, colId);
                  setResizeLinePosition({ x: rect.left, columnId: prevColId });
                }
              } else {
                setResizeState(null, null);
                setResizeLinePosition({ x: 0, columnId: null });
              }
            } else {
              // Вне зоны resize
              setResizeState(null, null);
              setResizeLinePosition({ x: 0, columnId: null });
            }
            break;
          }
        }
        if (!foundColumn) {
          // Курсор вне колонок
          onDragIconPositionUpdate?.(null);
          onHoverChange?.(null);
          setResizeState(null, null);
          setResizeLinePosition({ x: 0, columnId: null });
        }
      }
    } else {
      setResizeLinePosition({ x: 0, columnId: null });
    }
  }, [
    isResizing,
    resizeColumnId,
    resizeCurrentWidth,
    resizeStartWidth,
    setColumnOrder,
    saveColumnWidth,
    onDragIconPositionUpdate,
    onHoverChange,
  ]);

  // Effect для обработки resize колонок
  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleResizeMove);
      document.addEventListener('mouseup', handleResizeEnd);

      return () => {
        document.removeEventListener('mousemove', handleResizeMove);
        document.removeEventListener('mouseup', handleResizeEnd);
      };
    }
  }, [isResizing, handleResizeMove, handleResizeEnd]);

  return {
    hoveredResizeColumn,
    resizeZoneActiveOnColumn,
    isResizing,
    resizeColumnId,
    resizeVisualColumnId,
    resizeLinePosition,
    handleColumnHeaderMouseMove,
    handleColumnHeaderMouseLeave,
    handleResizeStart,
    handleHeaderRowMouseMove,
  };
}
