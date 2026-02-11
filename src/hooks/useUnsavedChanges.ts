import { useRef, useState, useCallback } from 'react';

export interface ReportSaveableData {
  // Базовые фильтры (все интеграции)
  minDuration: number | null;
  maxDuration: number | null;
  isFirstCallOnly: boolean;
  activeCallTypeTab: string;
  blacklistedPhones: { id: number; phone: string }[];
  delayBeforeAnalysis: number | null;

  // CRM фильтры (amocrm, bitrix24)
  responsibleUsersInclude: number[];
  responsibleUsersExclude: number[];
  bitrixEntitiesIn: string[];
  pipelinesIn: number[];
  pipelinesNotIn: number[];
  statusesIn: (number | string)[];
  statusesNotIn: (number | string)[];
  customFieldsRules: unknown[];

  // Настройки сделок
  activeDealTab: string;
  selectedNumber: number;
  considerPreviousCall: boolean;

  // Экспорт
  checkboxes: Record<string, boolean>;
  noteTemplate: string;
  userFields: unknown[];
  crmFields: unknown[];

  // Прочее
  currentPrompt: string;
  sheetId: string | null;
}

export function useUnsavedChanges() {
  const originalValuesRef = useRef<ReportSaveableData | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const saveOriginalValues = useCallback((values: ReportSaveableData) => {
    originalValuesRef.current = JSON.parse(JSON.stringify(values));
    setHasUnsavedChanges(false);
  }, []);

  const checkForChanges = useCallback((currentValues: ReportSaveableData) => {
    if (!originalValuesRef.current) {
      setHasUnsavedChanges(false);
      return;
    }

    // Детальное логирование изменений
    const changedFields: string[] = [];
    const keys = Object.keys(originalValuesRef.current) as (keyof ReportSaveableData)[];

    for (const key of keys) {
      const originalStr = JSON.stringify(originalValuesRef.current[key]);
      const currentStr = JSON.stringify(currentValues[key]);

      if (originalStr !== currentStr) {
        changedFields.push(key);
      }
    }

    const hasChanges = changedFields.length > 0;

    setHasUnsavedChanges(hasChanges);
  }, []);

  const markAsSaved = useCallback((newValues: ReportSaveableData) => {
    originalValuesRef.current = JSON.parse(JSON.stringify(newValues));
    setHasUnsavedChanges(false);
  }, []);

  return { hasUnsavedChanges, saveOriginalValues, checkForChanges, markAsSaved };
}
