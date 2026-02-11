/**
 * Hook для управления видами таблицы в ReportPage
 *
 * Инкапсулирует:
 * - Состояния selectedViewId, isCurrentViewPlus, isLoadingViewFromUrl
 * - Кэширование viewId в localStorage
 * - Синхронизацию с URL параметром view
 * - Проверку существования вида
 */

import { useState, useRef, useCallback, useEffect } from "react";
import { checkViewExists as checkViewExistsService } from "../services/reportTasksService";

// ==================== TYPES ====================

export interface ViewBatch {
  id: number;
  name: string;
  report_id: number;
  user_id: number;
  user_name: string | null;
  short_name?: string;
  is_default?: boolean;
}

// Import and re-export TempFilter from canonical location
import type { TempFilter } from '../types/filterPanel';
export type { TempFilter };

interface UseViewModeParams {
  reportId: string | undefined;
  searchParams: URLSearchParams;
  setSearchParams: (
    params: URLSearchParams,
    options?: { replace?: boolean }
  ) => void;
  hasFiltersFromNavigation: boolean;
  initialFiltersFromState: TempFilter[] | undefined;
  isSummarizationMode: boolean;
  isChartViewMode: boolean;
  cachedViews: ViewBatch[] | null;
}

interface UseViewModeReturn {
  // States
  selectedViewId: number | null;
  isCurrentViewPlus: boolean;
  isLoadingViewFromUrl: boolean;
  lastUsedTempFilters: TempFilter[] | null;

  // Setters
  setSelectedViewId: (viewId: number | null) => void;
  setIsCurrentViewPlus: (isCurrentPlus: boolean) => void;
  setIsLoadingViewFromUrl: (isLoading: boolean) => void;
  setLastUsedTempFilters: (filters: TempFilter[] | null) => void;

  // Refs
  cachedViewLoadedRef: React.MutableRefObject<number | null>;
  lastFetchRequestRef: React.MutableRefObject<FetchRequest | null>;

  // Functions
  getCachedViewId: (reportId: number) => number | null;
  saveCachedViewId: (reportId: number, viewId: number | null) => void;
  checkViewExists: (viewId: number, reportId: number) => Promise<boolean>;
  handleInvalidViewId: (fetchCallback: () => void) => void;
  handleViewSettingsLoaded: () => void;
}

interface FetchRequest {
  reportId: string | number;
  viewId: number | null;
  isCurrentPlus: boolean;
  currentPage: number;
  limit: number;
  timestamp: number;
}

// ==================== CACHE CONSTANTS ====================

const CACHE_DURATION = 60000; // 60 секунд

// ==================== HOOK ====================

export function useViewMode({
  reportId,
  searchParams,
  setSearchParams,
  hasFiltersFromNavigation,
  initialFiltersFromState,
  // Reserved for future useEffect to handle summarization/chart mode
  isSummarizationMode: _isSummarizationMode,
  isChartViewMode: _isChartViewMode,
  cachedViews,
}: UseViewModeParams): UseViewModeReturn {
  // Suppress unused variable warnings for reserved parameters
  void _isSummarizationMode;
  void _isChartViewMode;
  // URL view параметр
  const urlViewId = searchParams.get("view");

  // ==================== STATES ====================

  // Состояние для управления видом таблицы
  // Инициализация: приоритет URL параметра, но если есть фильтры из navigation - используем их
  const [selectedViewId, setSelectedViewId] = useState<number | null>(() => {
    // Если есть фильтры из navigation state - не используем view из URL
    if (hasFiltersFromNavigation) return null;
    return urlViewId ? parseInt(urlViewId, 10) : null;
  });

  const [isCurrentViewPlus, setIsCurrentViewPlus] = useState<boolean>(() => {
    // Если есть фильтры из navigation state - это "Текущий +"
    if (hasFiltersFromNavigation) return true;
    return !urlViewId;
  });

  // Состояние для отслеживания загрузки настроек вида из URL
  const [isLoadingViewFromUrl, setIsLoadingViewFromUrl] = useState<boolean>(
    () => {
      const shouldLoad = !!urlViewId;
      return shouldLoad;
    }
  );

  // Состояние для хранения последних использованных temp_filters
  const [lastUsedTempFilters, setLastUsedTempFilters] = useState<
    TempFilter[] | null
  >(() => {
    // Инициализируем из location.state если есть
    if (initialFiltersFromState && initialFiltersFromState.length > 0) {
      return initialFiltersFromState;
    }
    return null;
  });

  // ==================== REFS ====================

  // Ref для отслеживания загрузки вида из кэша (чтобы предотвратить повторные загрузки)
  const cachedViewLoadedRef = useRef<number | null>(null);

  // Ref для отслеживания последнего запроса (защита от дублирующих запросов)
  const lastFetchRequestRef = useRef<FetchRequest | null>(null);

  // Кэш для проверки существования видов (предотвращает повторные запросы)
  const viewExistsCacheRef = useRef<Map<string, boolean>>(new Map());
  const viewExistsCacheTimestampRef = useRef<Map<string, number>>(new Map());

  // ==================== CACHE FUNCTIONS ====================

  // Функция для получения кэшированного viewId для отчета
  const getCachedViewId = useCallback((reportIdNum: number): number | null => {
    try {
      const cached = localStorage.getItem(
        `reportView_${reportIdNum}_selectedViewId`
      );
      return cached ? parseInt(cached, 10) : null;
    } catch {
      return null;
    }
  }, []);

  // Функция для сохранения viewId в кэш
  const saveCachedViewId = useCallback(
    (reportIdNum: number, viewId: number | null) => {
      try {
        if (viewId !== null) {
          localStorage.setItem(
            `reportView_${reportIdNum}_selectedViewId`,
            viewId.toString()
          );
        } else {
          localStorage.removeItem(`reportView_${reportIdNum}_selectedViewId`);
        }
      } catch {
        // Игнорируем ошибки localStorage
      }
    },
    []
  );

  // ==================== VIEW EXISTS CHECK ====================

  // Функция для проверки существования вида (с локальным кэшированием)
  const checkViewExists = useCallback(
    async (viewId: number, reportIdNum: number): Promise<boolean> => {
      // Проверяем cachedViews из batch endpoint (приоритет)
      if (cachedViews) {
        return cachedViews.some(
          (view) => view.id === viewId && view.report_id === reportIdNum
        );
      }

      const cacheKey = `${reportIdNum}-${viewId}`;
      const now = Date.now();

      // Проверяем локальный кэш
      const cachedResult = viewExistsCacheRef.current.get(cacheKey);
      const cacheTimestamp = viewExistsCacheTimestampRef.current.get(cacheKey);

      if (
        cachedResult !== undefined &&
        cacheTimestamp &&
        now - cacheTimestamp < CACHE_DURATION
      ) {
        return cachedResult;
      }

      // Делегируем в сервис
      const viewExists = await checkViewExistsService(viewId, reportIdNum);

      // Сохраняем в локальный кэш
      viewExistsCacheRef.current.set(cacheKey, viewExists);
      viewExistsCacheTimestampRef.current.set(cacheKey, now);

      return viewExists;
    },
    [cachedViews]
  );

  // ==================== HANDLERS ====================

  // Обработчик для сброса невалидного viewId
  const handleInvalidViewId = useCallback(
    (fetchCallback: () => void) => {
      setSelectedViewId(null);
      setIsCurrentViewPlus(true);
      setIsLoadingViewFromUrl(false);

      const newSearchParams = new URLSearchParams(searchParams);
      newSearchParams.delete("view");
      setSearchParams(newSearchParams);

      fetchCallback();
    },
    [searchParams, setSearchParams]
  );

  // Обработчик для завершения загрузки настроек вида
  const handleViewSettingsLoaded = useCallback(() => {
    setIsLoadingViewFromUrl(false);
  }, []);

  // ==================== EFFECTS ====================

  // Сбрасываем ref кэша при смене reportId
  useEffect(() => {
    cachedViewLoadedRef.current = null;
  }, [reportId]);

  return {
    // States
    selectedViewId,
    isCurrentViewPlus,
    isLoadingViewFromUrl,
    lastUsedTempFilters,

    // Setters
    setSelectedViewId,
    setIsCurrentViewPlus,
    setIsLoadingViewFromUrl,
    setLastUsedTempFilters,

    // Refs
    cachedViewLoadedRef,
    lastFetchRequestRef,

    // Functions
    getCachedViewId,
    saveCachedViewId,
    checkViewExists,
    handleInvalidViewId,
    handleViewSettingsLoaded,
  };
}

export default useViewMode;
