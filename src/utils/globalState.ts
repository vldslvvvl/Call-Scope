// Глобальные объекты для отслеживания запросов
export const GLOBAL_BLOCKED_REQUESTS = new Set<string>();
export const GLOBAL_COMPLETED_REQUESTS = new Set<string>();
export const GLOBAL_IN_PROGRESS_REQUESTS = new Set<string>();

// Расширяем глобальный интерфейс Window
declare global {
  interface Window {
    GLOBAL_BLOCKED_REQUESTS: Set<string>;
    GLOBAL_COMPLETED_REQUESTS: Set<string>;
    GLOBAL_IN_PROGRESS_REQUESTS: Set<string>;
  }
}

// Инициализируем глобальные объекты в window
window.GLOBAL_BLOCKED_REQUESTS = GLOBAL_BLOCKED_REQUESTS;
window.GLOBAL_COMPLETED_REQUESTS = GLOBAL_COMPLETED_REQUESTS;
window.GLOBAL_IN_PROGRESS_REQUESTS = GLOBAL_IN_PROGRESS_REQUESTS; 