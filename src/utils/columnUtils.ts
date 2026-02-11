/**
 * Утилиты для работы с колонками FilterPanel
 * Извлечены из FilterPanel.tsx для устранения дублирования
 */

import type { ModeQuestion } from '../components/CallTable/types';
import type { ColumnItem } from '../components/FilterPanel/types';

/**
 * Создает дефолтные колонки из modeQuestions (все видимые)
 */
export function createDefaultColumns(modeQuestions: ModeQuestion[]): ColumnItem[] {
  return modeQuestions.map((question) => ({
    id: `col-question-${question.id}`,
    name: question.short_name,
    isVisible: true,
    questionId: question.id,
  }));
}

/**
 * Создает колонки из modeQuestions, сохраняя видимость из существующих колонок
 */
export function createColumnsPreservingVisibility(
  modeQuestions: ModeQuestion[],
  existingColumns: ColumnItem[]
): ColumnItem[] {
  const visibilityMap = new Map(existingColumns.map(col => [col.id, col.isVisible]));

  return modeQuestions.map((question) => {
    const columnId = `col-question-${question.id}`;
    const savedVisibility = visibilityMap.get(columnId);
    return {
      id: columnId,
      name: question.short_name,
      isVisible: savedVisibility !== undefined ? savedVisibility : true,
      questionId: question.id,
    };
  });
}

/**
 * Формирует Record<string, boolean> из массива колонок
 */
export function buildVisibilitySettings(columns: ColumnItem[]): Record<string, boolean> {
  const settings: Record<string, boolean> = {};
  columns.forEach(col => {
    settings[col.id] = col.isVisible;
  });
  return settings;
}

/**
 * Переупорядочивает колонки по порядку modeQuestions, сохраняя все свойства
 */
export function reorderColumnsFromQuestions(
  modeQuestions: ModeQuestion[],
  existingColumns: ColumnItem[]
): ColumnItem[] {
  const questionIdToColumn = new Map(existingColumns.map(col => [col.questionId, col]));

  return modeQuestions
    .map((question) => {
      const existingColumn = questionIdToColumn.get(question.id);
      if (existingColumn) {
        return existingColumn;
      }
      return {
        id: `col-question-${question.id}`,
        name: question.short_name,
        isVisible: true,
        questionId: question.id,
      };
    })
    .filter((col): col is ColumnItem => col !== undefined);
}

/**
 * Определяет структурные изменения колонок (добавление/удаление)
 */
export function detectColumnStructureChanges(
  modeQuestions: ModeQuestion[],
  existingColumns: ColumnItem[]
): { hasNewColumns: boolean; hasRemovedColumns: boolean } {
  const currentColumnIds = new Set(existingColumns.map(c => c.id));
  const newColumnIds = new Set(modeQuestions.map(q => `col-question-${q.id}`));

  const hasNewColumns = Array.from(newColumnIds).some(id => !currentColumnIds.has(id));
  const hasRemovedColumns = Array.from(currentColumnIds).some(id => !newColumnIds.has(id));

  return { hasNewColumns, hasRemovedColumns };
}

/**
 * Проверяет, изменился ли порядок колонок
 */
export function hasColumnOrderChanged(
  modeQuestions: ModeQuestion[],
  existingColumns: ColumnItem[]
): boolean {
  const currentOrder = existingColumns.map(c => c.id).join(',');
  const newOrder = modeQuestions.map(q => `col-question-${q.id}`).join(',');
  return currentOrder !== newOrder;
}
