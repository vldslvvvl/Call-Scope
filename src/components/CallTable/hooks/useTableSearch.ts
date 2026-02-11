import { useState, useRef, useCallback, useEffect } from 'react';
import type { ModeQuestion, TableRowData, CallAnalysisResult } from '../types';

/**
 * Результат поиска - одно совпадение в ячейке таблицы
 */
export interface SearchResult {
  /** Индекс строки в данных */
  rowIndex: number;
  /** ID вопроса (колонки) */
  questionId: number;
  /** Название колонки */
  questionName: string;
  /** Полный текст ответа */
  answer: string;
  /** Текст совпадения */
  matchText: string;
  /** ID задачи (опционально) */
  taskId?: number;
  /** Временная метка (опционально) */
  timestamp?: string;
}

/**
 * Выбранный результат поиска
 */
export interface SelectedSearchResult {
  rowIndex: number;
  questionId: number;
}

/**
 * Опции для хука useTableSearch
 */
export interface UseTableSearchOptions {
  /** Поисковый запрос от пользователя */
  searchQuery: string;
  /** Данные таблицы в новом формате */
  tableRowsData: TableRowData[];
  /** Данные таблицы в старом формате (для обратной совместимости) */
  localAnalysisResults?: CallAnalysisResult[];
  /** Список вопросов (колонок) */
  modeQuestions: ModeQuestion[];
  /** Ref на контейнер для скролла */
  scrollContainerRef: React.RefObject<HTMLDivElement>;
  /** Задержка debounce в миллисекундах (по умолчанию 500) */
  debounceMs?: number;
}

/**
 * Возвращаемое значение хука useTableSearch
 */
export interface UseTableSearchReturn {
  /** Массив результатов поиска */
  searchResults: SearchResult[];
  /** Поисковый запрос после debounce */
  debouncedSearchQuery: string;
  /** Выбранный результат поиска */
  selectedSearchResult: SelectedSearchResult | null;
  /** Функция для скролла к ячейке и выбора результата */
  scrollToCell: (rowIndex: number, questionId: number) => void;
  /** Проверка, подсвечена ли ячейка */
  isCellHighlighted: (rowIndex: number, questionId: number) => boolean;
  /** Проверка, выбрана ли ячейка из панели поиска */
  isCellSelectedFromPanel: (rowIndex: number, questionId: number) => boolean;
  /** Сброс выбранного результата */
  clearSelectedResult: () => void;
}

/**
 * Хук для поиска по таблице с debounce и скроллом к результатам
 *
 * @example
 * ```tsx
 * const {
 *   searchResults,
 *   debouncedSearchQuery,
 *   scrollToCell,
 *   isCellHighlighted,
 * } = useTableSearch({
 *   searchQuery,
 *   tableRowsData,
 *   modeQuestions,
 *   scrollContainerRef,
 * });
 * ```
 */
export function useTableSearch({
  searchQuery,
  tableRowsData,
  localAnalysisResults = [],
  modeQuestions,
  scrollContainerRef,
  debounceMs = 500,
}: UseTableSearchOptions): UseTableSearchReturn {
  // Состояние результатов поиска
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);

  // Состояние debounced запроса
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState<string>('');

  // Ref для таймера debounce
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Состояние выбранного результата
  const [selectedSearchResult, setSelectedSearchResult] = useState<SelectedSearchResult | null>(null);

  // Debounce для поиска (мгновенная очистка при пустом запросе)
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // При пустом запросе очищаем сразу без задержки
    if (!searchQuery.trim()) {
      setDebouncedSearchQuery('');
      setSearchResults([]);
      setSelectedSearchResult(null);
      return;
    }

    searchTimeoutRef.current = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, debounceMs);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery, debounceMs]);

  // Функция поиска по mode_answers
  const performSearch = useCallback(() => {
    if (!debouncedSearchQuery.trim()) {
      setSearchResults([]);
      setSelectedSearchResult(null);
      return;
    }

    const query = debouncedSearchQuery.trim().toLowerCase();
    const results: SearchResult[] = [];

    // Ищем в tableRowsData (новый формат) или localAnalysisResults (старый формат)
    const dataToSearch = tableRowsData.length > 0 ? tableRowsData : localAnalysisResults;

    dataToSearch.forEach((rowData, rowIndex) => {
      let answers: Record<number, string> = {};
      let taskId: number | undefined;
      let timestamp: string | undefined;

      if ('answers' in rowData) {
        // Новый формат: TableRowData
        answers = rowData.answers;
        taskId = rowData.task_id;
        timestamp = rowData.timestamp;
      } else if ('call_report' in rowData) {
        // Старый формат: CallAnalysisResult
        const callReport = rowData.call_report;
        taskId = rowData.id;
        timestamp = rowData.timestamp;
        modeQuestions.forEach((question) => {
          const answerText = callReport[question.short_name];
          if (answerText) {
            answers[question.id] = answerText;
          }
        });
      }

      // Ищем совпадения в ответах
      Object.entries(answers).forEach(([questionIdStr, answerText]) => {
        if (!answerText) return;

        const questionId = parseInt(questionIdStr, 10);
        const question = modeQuestions.find((q) => q.id === questionId);
        if (!question) return;

        const answerLower = answerText.toLowerCase();
        const matchIndex = answerLower.indexOf(query);

        if (matchIndex !== -1) {
          // Найдено совпадение
          const matchText = answerText.substring(
            matchIndex,
            matchIndex + query.length
          );

          results.push({
            rowIndex,
            questionId,
            questionName: question.short_name,
            answer: answerText,
            matchText,
            taskId,
            timestamp,
          });
        }
      });
    });

    setSearchResults(results);
    // Сбрасываем выбранный результат при новом поиске
    setSelectedSearchResult(null);
  }, [debouncedSearchQuery, tableRowsData, localAnalysisResults, modeQuestions]);

  // Выполняем поиск при изменении debouncedSearchQuery или данных
  useEffect(() => {
    performSearch();
  }, [performSearch]);

  // Функция для скролла к ячейке
  const scrollToCell = useCallback((rowIndex: number, questionId: number) => {
    const columnId = `col-question-${questionId}`;

    // Устанавливаем выбранный результат
    setSelectedSearchResult({ rowIndex, questionId });

    // Небольшая задержка для применения стилей перед скроллом
    setTimeout(() => {
      const cellElement = document.querySelector(
        `[data-row-index="${rowIndex}"][data-column-id="${columnId}"]`
      ) as HTMLElement;

      if (cellElement && scrollContainerRef.current) {
        const containerRect = scrollContainerRef.current.getBoundingClientRect();
        const cellRect = cellElement.getBoundingClientRect();

        // Вычисляем позицию для скролла
        const scrollLeft = scrollContainerRef.current.scrollLeft + (cellRect.left - containerRect.left) - 100;
        const scrollTop = scrollContainerRef.current.scrollTop + (cellRect.top - containerRect.top) - 100;

        scrollContainerRef.current.scrollTo({
          left: Math.max(0, scrollLeft),
          top: Math.max(0, scrollTop),
          behavior: 'smooth',
        });
      }
    }, 50);
  }, [scrollContainerRef]);

  // Проверка, подсвечена ли ячейка (есть в результатах поиска)
  const isCellHighlighted = useCallback((rowIndex: number, questionId: number): boolean => {
    return searchResults.some(
      (result) => result.rowIndex === rowIndex && result.questionId === questionId
    );
  }, [searchResults]);

  // Проверка, выбрана ли ячейка из панели поиска
  const isCellSelectedFromPanel = useCallback((rowIndex: number, questionId: number): boolean => {
    return selectedSearchResult?.rowIndex === rowIndex &&
           selectedSearchResult?.questionId === questionId;
  }, [selectedSearchResult]);

  // Сброс выбранного результата
  const clearSelectedResult = useCallback(() => {
    setSelectedSearchResult(null);
  }, []);

  return {
    searchResults,
    debouncedSearchQuery,
    selectedSearchResult,
    scrollToCell,
    isCellHighlighted,
    isCellSelectedFromPanel,
    clearSelectedResult,
  };
}
