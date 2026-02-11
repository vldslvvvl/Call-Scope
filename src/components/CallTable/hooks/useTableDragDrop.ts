import { useState, useCallback } from 'react';
import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  DragOverEvent,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import type { ColumnOrder, ModeQuestion } from '../types';

/**
 * Опции для хука useTableDragDrop
 */
export interface UseTableDragDropOptions {
  /** Текущий порядок колонок */
  columnOrder: ColumnOrder[];
  /** Функция обновления порядка колонок */
  setColumnOrder: React.Dispatch<React.SetStateAction<ColumnOrder[]>>;
  /** Вопросы режима (колонки) */
  modeQuestions: ModeQuestion[];
  /** Функция обновления вопросов */
  setModeQuestions: React.Dispatch<React.SetStateAction<ModeQuestion[]>>;
  /** Настройки видимости колонок */
  columnVisibility: Record<string, boolean>;
  /** Функция обновления видимости колонок */
  setColumnVisibility: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  /** Ref на контейнер скролла */
  scrollContainerRef: React.RefObject<HTMLDivElement>;
  /** ID отчёта (для API) */
  reportId?: number;
  /** Функция обновления индекса вопроса через API */
  updateQuestionIndex: (questionId: number, newIndex: number) => Promise<unknown>;
  /** Callback при начале перемещения колонок (API вызовы) */
  onReorderStart?: () => void;
  /** Callback при завершении перемещения колонок (API вызовы) */
  onReorderEnd?: () => void;
  /** Callback при начале drag (когда пользователь начинает тянуть колонку) */
  onDragStart?: () => void;
  /** Callback при завершении drag (когда пользователь отпускает колонку) */
  onDragEnd?: () => void;
  /** Функция показа toast-уведомления */
  showToast?: (message: string) => void;
}

/**
 * Возвращаемое значение хука useTableDragDrop
 */
export interface UseTableDragDropReturn {
  /** ID активной (перетаскиваемой) колонки */
  activeId: string | null;
  /** Данные активной колонки */
  activeColumn: ColumnOrder | null;
  /** ID колонки, над которой курсор */
  overId: string | null;
  /** Сенсоры для DndContext */
  sensors: ReturnType<typeof useSensors>;
  /** Обработчик начала перетаскивания */
  handleDragStart: (event: DragStartEvent) => void;
  /** Обработчик наведения над колонкой */
  handleDragOver: (event: DragOverEvent) => void;
  /** Обработчик завершения перетаскивания */
  handleDragEnd: (event: DragEndEvent) => void;
  /** Получить CSS transform для ячейки */
  getCellTransform: (columnId: string) => string;
}

/**
 * Хук для drag & drop колонок таблицы
 *
 * @example
 * ```tsx
 * const {
 *   activeId,
 *   activeColumn,
 *   sensors,
 *   handleDragStart,
 *   handleDragOver,
 *   handleDragEnd,
 *   getCellTransform,
 * } = useTableDragDrop({
 *   columnOrder,
 *   setColumnOrder,
 *   modeQuestions,
 *   setModeQuestions,
 *   columnVisibility,
 *   setColumnVisibility,
 *   scrollContainerRef,
 *   reportId,
 *   updateQuestionIndex,
 *   onReorderStart: () => { isReorderingRef.current = true; },
 *   onReorderEnd: () => { isReorderingRef.current = false; },
 *   showToast: (msg) => { setToastMessage(msg); setToastVisible(true); },
 * });
 * ```
 */
export function useTableDragDrop({
  columnOrder,
  setColumnOrder,
  modeQuestions,
  setModeQuestions,
  columnVisibility,
  setColumnVisibility,
  scrollContainerRef,
  reportId,
  updateQuestionIndex,
  onReorderStart,
  onReorderEnd,
  onDragStart,
  onDragEnd,
  showToast,
}: UseTableDragDropOptions): UseTableDragDropReturn {
  // Состояние активной колонки (перетаскиваемой)
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeColumn, setActiveColumn] = useState<ColumnOrder | null>(null);

  // Колонка, над которой находится курсор
  const [overId, setOverId] = useState<string | null>(null);

  // Сенсоры для drag & drop
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // минимальное расстояние для начала перетаскивания
      },
    }),
    useSensor(KeyboardSensor)
  );

  // Обработчик начала перетаскивания
  const handleDragStart = useCallback((event: DragStartEvent) => {
    const { active } = event;
    setActiveId(active.id.toString());
    setOverId(null); // Сбрасываем overId при начале перетаскивания

    // Вызываем колбэк начала drag
    onDragStart?.();

    // Найти активную колонку
    const found = columnOrder.find((col) => col.id === active.id);
    if (found) {
      setActiveColumn(found);
    }
  }, [columnOrder, onDragStart]);

  // Обработчик наведения над колонкой
  const handleDragOver = useCallback((event: DragOverEvent) => {
    const { over } = event;
    if (over) {
      setOverId(over.id.toString());
    } else {
      setOverId(null);
    }
  }, []);

  // Функция для вычисления transform для ячейки колонки
  const getCellTransform = useCallback((columnId: string): string => {
    if (!activeId || !overId || activeId === overId) {
      return 'translateX(0)';
    }

    // Если это перетаскиваемая колонка, не применяем transform (она в DragOverlay)
    if (columnId === activeId) {
      return 'translateX(0)';
    }

    const activeIndex = columnOrder.findIndex((col) => col.id === activeId);
    const overIndex = columnOrder.findIndex((col) => col.id === overId);
    const currentIndex = columnOrder.findIndex((col) => col.id === columnId);

    if (activeIndex === -1 || overIndex === -1 || currentIndex === -1) {
      return 'translateX(0)';
    }

    // Вычисляем смещение на основе позиции колонки относительно перетаскиваемой
    let offset = 0;

    // Если перетаскиваем вправо (activeIndex < overIndex)
    if (activeIndex < overIndex) {
      // Колонки между activeIndex и overIndex (не включая activeIndex) смещаются влево
      if (currentIndex > activeIndex && currentIndex <= overIndex) {
        // Смещаем влево на ширину перетаскиваемой колонки
        const activeCol = columnOrder[activeIndex];
        const activeWidth =
          parseInt(String(activeCol.width.width || '220px').replace('px', '')) || 220;
        offset = -activeWidth;
      }
    }
    // Если перетаскиваем влево (activeIndex > overIndex)
    else if (activeIndex > overIndex) {
      // Колонки между overIndex и activeIndex (не включая activeIndex) смещаются вправо
      if (currentIndex >= overIndex && currentIndex < activeIndex) {
        // Смещаем вправо на ширину перетаскиваемой колонки
        const activeCol = columnOrder[activeIndex];
        const activeWidth =
          parseInt(String(activeCol.width.width || '220px').replace('px', '')) || 220;
        offset = activeWidth;
      }
    }

    return offset !== 0 ? `translateX(${offset}px)` : 'translateX(0)';
  }, [activeId, overId, columnOrder]);

  // Обработчик завершения перетаскивания
  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = columnOrder.findIndex((col) => col.id === active.id);
      const newIndex = columnOrder.findIndex((col) => col.id === over.id);

      // Обновляем локальное состояние СРАЗУ (optimistic update)
      setColumnOrder((columns) => {
        const newColumns = arrayMove(columns, oldIndex, newIndex);
        localStorage.setItem('tableColumnOrder', JSON.stringify(newColumns));
        return newColumns;
      });

      // Если это колонка с вопросами, обновляем индексы через API
      if (
        reportId &&
        typeof active.id === 'string' &&
        active.id.startsWith('col-question-')
      ) {
        // Устанавливаем флаг, что мы находимся в процессе перемещения колонок
        onReorderStart?.();

        // Сохраняем позицию скролла перед обновлением
        const savedScrollLeft = scrollContainerRef.current?.scrollLeft || 0;
        const savedScrollTop = scrollContainerRef.current?.scrollTop || 0;

        // Сохраняем текущие настройки видимости
        const currentVisibility = { ...columnVisibility };

        const questionId = parseInt(active.id.replace('col-question-', ''));

        // Вычисляем все изменённые колонки СРАЗУ
        const updatedColumns = arrayMove(columnOrder, oldIndex, newIndex);

        // Находим все колонки, которые изменили позицию
        const columnsToUpdate = updatedColumns
          .map((col, index) => {
            if (col.id.startsWith('col-question-')) {
              const colQuestionId = parseInt(col.id.replace('col-question-', ''));
              const question = modeQuestions.find((q) => q.id === colQuestionId);
              if (question && question.column_index !== index + 1) {
                return { questionId: colQuestionId, newIndex: index + 1 };
              }
            }
            return null;
          })
          .filter(
            (item): item is { questionId: number; newIndex: number } => item !== null
          );

        // Добавляем перетаскиваемую колонку если её нет в списке
        if (!columnsToUpdate.find((c) => c.questionId === questionId)) {
          columnsToUpdate.unshift({ questionId, newIndex: newIndex + 1 });
        }

        // Fire-and-forget: запускаем все API запросы БЕЗ await
        const allPromises = columnsToUpdate.map(({ questionId: qId, newIndex: nIdx }) =>
          updateQuestionIndex(qId, nIdx)
        );

        // Обрабатываем результаты в фоне
        Promise.all(allPromises)
          .then(() => {
            showToast?.('Порядок колонок сохранён');
          })
          .catch((error) => {
            // Ошибка — откатываем локальное состояние
            setColumnOrder((columns) => {
              const revertedColumns = arrayMove(columns, newIndex, oldIndex);
              localStorage.setItem('tableColumnOrder', JSON.stringify(revertedColumns));
              return revertedColumns;
            });
            showToast?.(
              `Ошибка при сохранении: ${error instanceof Error ? error.message : 'Неизвестная ошибка'}`
            );
          })
          .finally(() => {
            onReorderEnd?.();
          });

        // Обновляем modeQuestions СРАЗУ (не ждём API)
        setModeQuestions((prevQuestions) => {
          return prevQuestions
            .map((question) => {
              const newColumnIndex = updatedColumns.findIndex(
                (col) => col.id === `col-question-${question.id}`
              );
              if (newColumnIndex !== -1) {
                return { ...question, column_index: newColumnIndex + 1 };
              }
              return question;
            })
            .sort((a, b) => a.column_index - b.column_index);
        });

        // Восстанавливаем видимость колонок СРАЗУ
        setColumnVisibility((prev) => ({ ...prev, ...currentVisibility }));

        // Восстанавливаем позицию скролла
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (scrollContainerRef.current) {
              scrollContainerRef.current.scrollLeft = savedScrollLeft;
              scrollContainerRef.current.scrollTop = savedScrollTop;
            }
          });
        });
      }
    }

    // Вызываем колбэк завершения drag
    onDragEnd?.();

    setActiveId(null);
    setActiveColumn(null);
    setOverId(null); // Сбрасываем overId при завершении перетаскивания
  }, [
    columnOrder,
    setColumnOrder,
    modeQuestions,
    setModeQuestions,
    columnVisibility,
    setColumnVisibility,
    scrollContainerRef,
    reportId,
    updateQuestionIndex,
    onReorderStart,
    onReorderEnd,
    onDragEnd,
    showToast,
  ]);

  return {
    activeId,
    activeColumn,
    overId,
    sensors,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    getCellTransform,
  };
}
