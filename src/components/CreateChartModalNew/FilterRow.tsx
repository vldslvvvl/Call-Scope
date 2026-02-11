import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ModeQuestion } from './types';
import {
  BaseFilter,
  FilterDataType,
  FilterOperation,
  DEFAULT_FILTER_OPERATIONS,
  getFilterDataType,
} from '../../types/filters';
import { parseAnswerOptions } from '../../utils/questionUtils';
import DatePickerModal from './DatePickerModal';
import { useSmartDropdownPosition } from '../../hooks/useSmartDropdownPosition';

// Re-export для обратной совместимости
export type { FilterDataType, FilterOperation };
export type { BaseFilter as ChartFilter };
export { getFilterDataType, DEFAULT_FILTER_OPERATIONS };

/**
 * Маппинг operation code → отображение в UI
 * Соответствует операциям из DEFAULT_FILTER_OPERATIONS (src/types/filters.ts)
 */
const OPERATION_DISPLAY: Record<string, { symbol?: string; label?: string; fullLabel?: string; textOnly?: string }> = {
  // integer / percent — математические символы
  equal: { symbol: '=', fullLabel: 'Равно' },
  greater_or_equal: { symbol: '≥', fullLabel: 'Больше или равно' },
  less_or_equal: { symbol: '≤', fullLabel: 'Меньше или равно' },
  // string / list_of_values
  contains: { textOnly: 'Содержит' },
  not_contains: { textOnly: 'Не содержит' },
  starts_with: { textOnly: 'Начинается с' },
  // multiple_choice
  contains_one_of: { textOnly: 'Содержит одно из' },
  not_contains_any_of: { textOnly: 'Не содержит ни одно из' },
  // date
  greater_than: { textOnly: 'Дата от' },
  less_than: { textOnly: 'Дата до' },
  range: { textOnly: 'Дата от-до' },
  exact_date: { textOnly: 'Конкретная дата' },
  last_x_days: { textOnly: 'Последние X дней' },
};

/** Получить данные для отображения операции */
const getOperationDisplayData = (operation: string, _dataType?: FilterDataType): { symbol?: string; label?: string; fullLabel?: string; textOnly?: string } | null => {
  return OPERATION_DISPLAY[operation] || null;
};

// DEFAULT_FILTER_OPERATIONS перенесены в src/types/filters.ts

/** Получить варианты ответа (использует общую утилиту) */
const getAnswerOptions = (question: ModeQuestion): string[] => {
  return parseAnswerOptions(question.answer_options);
};

/** Иконки для разных типов данных */
const DataTypeIcons: Record<FilterDataType, React.ReactNode> = {
  string: (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
      <path d="M3 12H13M5 4H11M8 4V12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  integer: (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
      <text x="50%" y="70%" textAnchor="middle" fill="currentColor" fontSize="10" fontFamily="'Montserrat', sans-serif" fontWeight="600">
        123
      </text>
    </svg>
  ),
  percent: (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
      <path d="M3 13L13 3M5.5 5.5C5.5 6.32843 4.82843 7 4 7C3.17157 7 2.5 6.32843 2.5 5.5C2.5 4.67157 3.17157 4 4 4C4.82843 4 5.5 4.67157 5.5 5.5ZM13.5 10.5C13.5 11.3284 12.8284 12 12 12C11.1716 12 10.5 11.3284 10.5 10.5C10.5 9.67157 11.1716 9 12 9C12.8284 9 13.5 9.67157 13.5 10.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  date: (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
      <rect x="2" y="3" width="12" height="11" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M2 6H14M5 1V4M11 1V4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  multiple_choice: (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
      <path d="M2 4H14M2 8H14M2 12H14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  list_of_values: (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
      <path d="M2 4H14M2 8H14M2 12H14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
};

// =====================================================
// ДРОПДАУН ВЫБОРА ПАРАМЕТРА (с поиском)
// =====================================================

interface ParameterDropdownProps {
  value: number | null;
  questions: ModeQuestion[];
  onChange: (questionId: number) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

const ParameterDropdown: React.FC<ParameterDropdownProps> = ({
  value,
  questions,
  onChange,
  placeholder = 'Параметр',
  disabled = false,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const triggerRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedQuestion = questions.find(q => q.id === value);
  const selectedDataType = selectedQuestion ? getFilterDataType(selectedQuestion) : null;

  // Stable dimensions object to prevent infinite re-renders in useSmartDropdownPosition
  const parameterDropdownDimensions = useMemo(
    () => ({ height: 250, minWidth: 250, matchTriggerWidth: true, offset: 4 }),
    []
  );

  // Умное позиционирование dropdown
  const dropdownPosition = useSmartDropdownPosition({
    triggerRef,
    dropdownRef: portalRef,
    isOpen,
    dimensions: parameterDropdownDimensions,
  });

  // Фильтрация по поиску
  const filteredQuestions = questions.filter(q => {
    const searchLower = searchQuery.toLowerCase();
    return q.short_name.toLowerCase().includes(searchLower) ||
           q.question_text.toLowerCase().includes(searchLower);
  });

  // Закрытие при клике вне
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const isClickInsideTrigger = triggerRef.current?.contains(target);
      const isClickInsidePortal = portalRef.current?.contains(target);

      if (!isClickInsideTrigger && !isClickInsidePortal) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Фокус на поле поиска при открытии
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  const handleSelect = (questionId: number) => {
    onChange(questionId);
    setIsOpen(false);
    setSearchQuery('');
  };

  const handleToggle = () => {
    if (disabled) return;
    setIsOpen(!isOpen);
    if (!isOpen) {
      setSearchQuery('');
    }
  };

  return (
    <div ref={triggerRef} className={`min-w-0 ${className}`}>
      {/* Триггер */}
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        className={`relative w-full h-[36px] pl-[8px] pr-[24px] bg-white border border-[#EDEDED] font-['Montserrat'] rounded-l-[4px] rounded-r-none text-[12px] focus:outline-none focus:ring-1 focus:ring-[#0177FB] flex items-center gap-[6px] transition-colors ${
          disabled
            ? 'bg-[#F9FAFB] cursor-not-allowed opacity-60'
            : 'cursor-pointer hover:bg-[#F9FAFB] hover:border-[#0177FB]/30 hover:z-10'
        }`}
      >
        {selectedQuestion && selectedDataType && (
          <span className="text-[#7F8899] flex-shrink-0">{DataTypeIcons[selectedDataType]}</span>
        )}
        <span className={`truncate text-left flex-1 ${selectedQuestion ? 'text-[#415170]' : 'text-[#BCBCBC]'}`}>
          {selectedQuestion?.short_name || placeholder}
        </span>
        <svg
          width="10"
          height="6"
          viewBox="0 0 10 6"
          fill="none"
          className={`absolute right-[8px] top-1/2 -translate-y-1/2 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        >
          <path d="M1 1L5 5L9 1" stroke="#7F8899" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Выпадающий список */}
      {isOpen && dropdownPosition && createPortal(
        <div
          ref={portalRef}
          className={`fixed z-[9999] bg-white rounded-[6px] shadow-[0px_4px_12px_rgba(0,0,0,0.1)] border border-[#EDEDED] overflow-hidden ${
            dropdownPosition.placement === 'up' ? 'origin-bottom' : 'origin-top'
          }`}
          style={{
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
            width: dropdownPosition.width === 'auto'
              ? 'auto'
              : `${dropdownPosition.width}px`,
          }}
        >
          {/* Поле поиска */}
          <div className="p-[8px] border-b border-[#EDEDED]">
            <div className="relative">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                className="absolute left-[8px] top-1/2 -translate-y-1/2 text-[#7F8899]"
              >
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                <path d="M20 20L16 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск..."
                className="w-full h-[32px] pl-[28px] pr-[8px] bg-[#F9FAFB] border-0 font-['Montserrat'] rounded-[4px] text-[12px] text-[#415170] placeholder:text-[#BCBCBC] focus:outline-none focus:ring-1 focus:ring-[#0177FB]"
              />
            </div>
          </div>

          {/* Список параметров */}
          <div className="max-h-[200px] overflow-y-auto">
            {filteredQuestions.length > 0 ? (
              filteredQuestions.map((question) => {
                const isSelected = question.id === value;
                const dataType = getFilterDataType(question);
                return (
                  <button
                    key={question.id}
                    type="button"
                    onClick={() => handleSelect(question.id)}
                    className={`w-full flex items-center gap-[8px] px-[12px] py-[8px] font-['Montserrat'] text-[12px] text-left transition-colors ${
                      isSelected
                        ? 'bg-[#0177FB] text-white'
                        : 'text-[#415170] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    <span className={isSelected ? 'text-white' : 'text-[#7F8899]'}>
                      {DataTypeIcons[dataType]}
                    </span>
                    <span className="flex-1 truncate">{question.short_name}</span>
                    {isSelected && (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M2 7L5.5 10.5L12 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-[12px] py-[16px] text-center font-['Montserrat'] text-[12px] text-[#BCBCBC]">
                {questions.length === 0 ? 'Выберите отчёт' : 'Нет параметров'}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

// =====================================================
// ДРОПДАУН ВЫБОРА ОПЕРАТОРА
// =====================================================

interface OperatorDropdownProps {
  value: string;
  operations: FilterOperation[];
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
  dataType?: FilterDataType;
}

const OperatorDropdown: React.FC<OperatorDropdownProps> = ({
  value,
  operations,
  onChange,
  disabled = false,
  className = '',
  dataType,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const triggerRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);

  const selectedOperation = operations.find(op => op.operation === value);

  // Stable dimensions object to prevent infinite re-renders in useSmartDropdownPosition
  const operatorDropdownDimensions = useMemo(
    () => ({ height: 200, matchTriggerWidth: false, offset: 4 }),
    []
  );

  // Умное позиционирование dropdown
  const dropdownPosition = useSmartDropdownPosition({
    triggerRef,
    dropdownRef: portalRef,
    isOpen,
    dimensions: operatorDropdownDimensions,
  });

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const isClickInsideTrigger = triggerRef.current?.contains(target);
      const isClickInsidePortal = portalRef.current?.contains(target);

      if (!isClickInsideTrigger && !isClickInsidePortal) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSelect = (operationValue: string) => {
    onChange(operationValue);
    setIsOpen(false);
  };

  const handleToggle = () => {
    if (disabled) return;
    setIsOpen(!isOpen);
  };

  const selectedDisplayData = selectedOperation ? getOperationDisplayData(selectedOperation.operation, dataType) : null;
  const isMathOperator = selectedDisplayData && selectedDisplayData.symbol && !selectedDisplayData.label && !selectedDisplayData.textOnly;

  return (
    <div ref={triggerRef} className={`${className} -ml-[1px]`}>
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        className={`group relative w-full h-[36px] px-[6px] bg-white border border-[#EDEDED] rounded-none font-['Montserrat'] focus:outline-none focus:ring-1 focus:ring-[#0177FB] flex items-center transition-colors ${
          isMathOperator ? 'justify-center' : 'justify-between'
        } ${
          disabled
            ? 'bg-[#F9FAFB] cursor-not-allowed opacity-60'
            : 'cursor-pointer hover:bg-[#F9FAFB] hover:border-[#0177FB]/30 hover:z-10'
        }`}
      >
        <div className={`flex items-center min-w-0 ${!isMathOperator ? 'flex-1 pr-[4px]' : ''}`}>
          {selectedOperation ? (
            (() => {
              const displayData = getOperationDisplayData(selectedOperation.operation, dataType);
              if (displayData) {
                // Текстовый режим (для string типа)
                if (displayData.textOnly) {
                  return (
                    <div className="relative flex-1 min-w-0">
                      <span className="text-[12px] text-[#415170] truncate block">{displayData.textOnly}</span>
                      {!isMathOperator && (
                        <div className="absolute right-0 top-0 bottom-0 w-[20px] pointer-events-none">
                          <div className={`w-full h-full bg-gradient-to-l to-transparent transition-colors ${
                            disabled ? 'from-[#F9FAFB]' : 'from-white group-hover:from-[#F9FAFB]'
                          }`} />
                        </div>
                      )}
                    </div>
                  );
                }
                // Символьный режим
                const isMath = displayData.symbol && !displayData.label;
                return (
                  <div className="relative flex items-center gap-[4px] text-[#415170] min-w-0 flex-1">
                    {displayData.symbol && <span className={`text-[18px] font-medium leading-none flex-shrink-0 ${isMath ? 'opacity-90' : ''}`}>{displayData.symbol}</span>}
                    {displayData.label && <span className="text-[10px] text-[#7F8899] truncate">{displayData.label}</span>}
                    {!isMath && displayData.label && (
                      <div className="absolute right-0 top-0 bottom-0 w-[20px] pointer-events-none">
                        <div className={`w-full h-full bg-gradient-to-l to-transparent transition-colors ${
                          disabled ? 'from-[#F9FAFB]' : 'from-white group-hover:from-[#F9FAFB]'
                        }`} />
                      </div>
                    )}
                  </div>
                );
              }
              return (
                <div className="relative flex-1 min-w-0">
                  <span className="text-[12px] text-[#415170] truncate block">{selectedOperation.display_name}</span>
                  {!isMathOperator && (
                    <div className="absolute right-0 top-0 bottom-0 w-[20px] pointer-events-none">
                      <div className={`w-full h-full bg-gradient-to-l to-transparent transition-colors ${
                        disabled ? 'from-[#F9FAFB]' : 'from-white group-hover:from-[#F9FAFB]'
                      }`} />
                    </div>
                  )}
                </div>
              );
            })()
          ) : (
            <span className="text-[12px] text-[#BCBCBC]">Оператор</span>
          )}
        </div>
        {!isMathOperator && (
          <svg
            width="10"
            height="6"
            viewBox="0 0 10 6"
            fill="none"
            className={`transition-transform flex-shrink-0 ml-[4px] ${isOpen ? 'rotate-180' : ''}`}
          >
            <path d="M1 1L5 5L9 1" stroke="#7F8899" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>

      {isOpen && dropdownPosition && createPortal(
        <div
          ref={portalRef}
          className={`fixed z-[9999] bg-white rounded-[6px] shadow-[0px_4px_12px_rgba(0,0,0,0.1)] border border-[#EDEDED] overflow-hidden ${
            dropdownPosition.placement === 'up' ? 'origin-bottom' : 'origin-top'
          }`}
          style={{
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
            width: 'auto',
            minWidth: '180px',
          }}
        >
          <div className="max-h-[200px] overflow-y-auto">
            {operations.map((op) => {
              const isSelected = op.operation === value;
              const displayData = getOperationDisplayData(op.operation, dataType);
              return (
                <button
                  key={op.operation}
                  type="button"
                  onClick={() => handleSelect(op.operation)}
                  className={`w-full flex items-center justify-between px-[12px] py-[8px] font-['Montserrat'] text-left transition-colors ${
                    isSelected
                      ? 'bg-[#0177FB] text-white'
                      : 'text-[#415170] hover:bg-[#F9FAFB]'
                  }`}
                >
                  {displayData ? (
                    displayData.textOnly ? (
                      <span className="text-[12px]">{displayData.textOnly}</span>
                    ) : (
                      <span className="flex items-center gap-[6px]">
                        {displayData.symbol && <span className="text-[18px] font-medium leading-none">{displayData.symbol}</span>}
                        {(displayData.fullLabel || displayData.label) && (
                          <span className={`text-[11px] ${isSelected ? 'text-white/80' : 'text-[#7F8899]'}`}>
                            {displayData.fullLabel || displayData.label}
                          </span>
                        )}
                      </span>
                    )
                  ) : (
                    <span className="text-[12px] truncate">{op.display_name}</span>
                  )}
                  {isSelected && (
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M2 7L5.5 10.5L12 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

// =====================================================
// МУЛЬТИСЕЛЕКТ ДЛЯ ВАРИАНТОВ ОТВЕТА
// =====================================================

interface MultiSelectDropdownProps {
  options: string[];
  value: string; // JSON array
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

const MultiSelectDropdown: React.FC<MultiSelectDropdownProps> = ({
  options,
  value,
  onChange,
  placeholder = 'Выберите',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const triggerRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);

  // Парсинг JSON массива
  const getSelectedValues = useCallback((): string[] => {
    if (!value) return [];
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [value]);

  const selectedValues = getSelectedValues();

  // Stable dimensions object to prevent infinite re-renders in useSmartDropdownPosition
  const multiSelectDropdownDimensions = useMemo(
    () => ({ height: 250, matchTriggerWidth: true, offset: 4 }),
    []
  );

  // Умное позиционирование dropdown
  const dropdownPosition = useSmartDropdownPosition({
    triggerRef,
    dropdownRef: portalRef,
    isOpen,
    dimensions: multiSelectDropdownDimensions,
  });

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const isClickInsideTrigger = triggerRef.current?.contains(target);
      const isClickInsidePortal = portalRef.current?.contains(target);

      if (!isClickInsideTrigger && !isClickInsidePortal) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleToggle = () => {
    if (disabled) return;
    setIsOpen(!isOpen);
  };

  const handleOptionClick = (optionValue: string) => {
    const current = getSelectedValues();
    const newSelected = current.includes(optionValue)
      ? current.filter(v => v !== optionValue)
      : [...current, optionValue];
    onChange(JSON.stringify(newSelected));
  };

  const getDisplayText = (): string => {
    if (selectedValues.length === 0) return placeholder;
    if (selectedValues.length === 1) return selectedValues[0];
    return `Выбрано: ${selectedValues.length}`;
  };

  return (
    <div ref={triggerRef} className="w-full min-w-[100px]">
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        className={`relative w-full h-[36px] px-[10px] bg-white border border-[#EDEDED] rounded-r-[4px] font-['Montserrat'] text-[12px] focus:outline-none focus:ring-1 focus:ring-[#0177FB] flex items-center justify-between transition-colors -ml-[1px] ${
          disabled
            ? 'bg-[#F9FAFB] cursor-not-allowed opacity-60'
            : 'cursor-pointer hover:bg-[#F9FAFB] hover:border-[#0177FB]/30 hover:z-10'
        }`}
      >
        <span className={`truncate ${selectedValues.length > 0 ? 'text-[#415170]' : 'text-[#BCBCBC]'}`}>
          {getDisplayText()}
        </span>
        <svg
          width="10"
          height="6"
          viewBox="0 0 10 6"
          fill="none"
          className={`transition-transform flex-shrink-0 ml-[4px] ${isOpen ? 'rotate-180' : ''}`}
        >
          <path d="M1 1L5 5L9 1" stroke="#7F8899" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {isOpen && dropdownPosition && createPortal(
        <div
          ref={portalRef}
          className={`fixed z-[9999] bg-white rounded-[6px] shadow-[0px_4px_12px_rgba(0,0,0,0.1)] border border-[#EDEDED] overflow-hidden ${
            dropdownPosition.placement === 'up' ? 'origin-bottom' : 'origin-top'
          }`}
          style={{
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
            width: dropdownPosition.width === 'auto'
              ? 'auto'
              : `${dropdownPosition.width}px`,
          }}
        >
          <div className="max-h-[200px] overflow-y-auto">
            {options.map((option) => {
              const isSelected = selectedValues.includes(option);
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleOptionClick(option)}
                  className={`w-full flex items-center gap-[8px] px-[12px] py-[8px] font-['Montserrat'] text-[12px] text-left transition-colors ${
                    isSelected
                      ? 'bg-[#EFF6FF] text-[#0177FB]'
                      : 'text-[#415170] hover:bg-[#F9FAFB]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    readOnly
                    className="pointer-events-none w-[14px] h-[14px] accent-[#0177FB]"
                  />
                  <span className="truncate">{option}</span>
                </button>
              );
            })}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

// =====================================================
// ГЛАВНЫЙ КОМПОНЕНТ - СТРОКА ФИЛЬТРА
// =====================================================

interface FilterRowProps {
  filter: BaseFilter;
  questions: ModeQuestion[];
  filterOperations?: Record<string, FilterOperation[]>;
  onUpdate: (filterId: number, field: keyof BaseFilter, value: string | number | null) => void;
  onRemove: (filterId: number) => void;
  disabled?: boolean;
}

/**
 * Строка общего фильтра
 * Автоматически подбирает операторы и поле ввода по типу выбранного параметра
 */
const FilterRow: React.FC<FilterRowProps> = ({
  filter,
  questions,
  filterOperations = {},
  onUpdate,
  onRemove,
  disabled = false,
}) => {
  // Получаем выбранный вопрос и его тип
  const selectedQuestion = questions.find(q => q.id === filter.questionId);
  const dataType: FilterDataType = selectedQuestion ? getFilterDataType(selectedQuestion) : 'string';

  // Операции для текущего типа (из API или fallback)
  const operations: FilterOperation[] = filterOperations[dataType] || DEFAULT_FILTER_OPERATIONS[dataType];

  // Варианты ответа для multiple_choice
  const answerOptions = selectedQuestion ? getAnswerOptions(selectedQuestion) : [];

  // При смене параметра - сбрасываем оператор и значение
  const handleQuestionChange = (questionId: number) => {
    const question = questions.find(q => q.id === questionId);
    const newDataType = question ? getFilterDataType(question) : 'string';
    const newOperations = filterOperations[newDataType] || DEFAULT_FILTER_OPERATIONS[newDataType];
    const defaultOperator = newOperations[0]?.operation || 'contains';

    onUpdate(filter.id, 'questionId', questionId);
    // Сбрасываем оператор и значение для нового типа
    setTimeout(() => {
      onUpdate(filter.id, 'operator', defaultOperator);
      onUpdate(filter.id, 'value', newDataType === 'multiple_choice' ? '[]' : '');
      onUpdate(filter.id, 'valueTo', '');
    }, 0);
  };

  // При смене оператора - сбрасываем значение
  const handleOperatorChange = (operator: string) => {
    onUpdate(filter.id, 'operator', operator);
    onUpdate(filter.id, 'value', dataType === 'multiple_choice' ? '[]' : '');
    onUpdate(filter.id, 'valueTo', '');
  };

  // Динамические размеры в зависимости от типа данных и оператора
  const getLayoutSizes = () => {
    // Для числовых типов (integer, percent) - математические символы
    if (dataType === 'integer' || dataType === 'percent') {
      return {
        parameterFlex: 'flex-[65]',
        operatorFlex: 'flex-[10]',
        valueFlex: 'flex-[25]',
      };
    }

    // Для дат - специальная логика в зависимости от оператора
    if (dataType === 'date') {
      switch (filter.operator) {
        case 'range':
          return {
            parameterFlex: 'flex-[40]',
            operatorFlex: 'flex-[20]',
            valueFlex: 'flex-[40]',
          };
        case 'exact_date':
          return {
            parameterFlex: 'flex-[50]',
            operatorFlex: 'flex-[30]',
            valueFlex: 'flex-[20]',
          };
        case 'last_x_days':
          return {
            parameterFlex: 'flex-[50]',
            operatorFlex: 'flex-[30]',
            valueFlex: 'flex-[20]',
          };
        default:
          return {
            parameterFlex: 'flex-[40]',
            operatorFlex: 'flex-[20]',
            valueFlex: 'flex-[40]',
          };
      }
    }

    // Для всех остальных типов (text, multiple_choice, list_of_values)
    return {
      parameterFlex: 'flex-[40]',
      operatorFlex: 'flex-[20]',
      valueFlex: 'flex-[40]',
    };
  };

  const layoutSizes = getLayoutSizes();

  // Рендер поля ввода значения в зависимости от типа
  const renderValueInput = () => {
    // Дата
    if (dataType === 'date') {
      if (filter.operator === 'range') {
        return (
          <div className={`flex items-center gap-0 ${layoutSizes.valueFlex}`}>
            <DatePickerModal
              value={filter.value}
              onChange={(val) => onUpdate(filter.id, 'value', val)}
              disabled={disabled || !filter.questionId}
              placeholder="От"
              className="w-[115px] -ml-[1px]"
              buttonClassName="rounded-r-none"
            />
            <DatePickerModal
              value={filter.valueTo || ''}
              onChange={(val) => onUpdate(filter.id, 'valueTo', val)}
              disabled={disabled || !filter.questionId}
              placeholder="До"
              className="w-[115px]"
              buttonClassName="rounded-l-none border-l-0"
            />
          </div>
        );
      }

      if (filter.operator === 'last_x_days') {
        return (
          <input
            type="number"
            min={1}
            value={filter.value}
            onChange={(e) => onUpdate(filter.id, 'value', e.target.value)}
            disabled={disabled || !filter.questionId}
            placeholder="Кол-во дней"
            className={`relative min-w-[90px] h-[36px] px-[10px] bg-white border border-[#EDEDED] rounded-r-[4px] font-['Montserrat'] text-[12px] text-[#415170] placeholder:text-[#BCBCBC] focus:outline-none focus:ring-1 focus:ring-[#0177FB] disabled:bg-[#F9FAFB] disabled:cursor-not-allowed hover:border-[#0177FB]/30 hover:z-10 transition-colors -ml-[1px] ${layoutSizes.valueFlex}`}
          />
        );
      }

      // exact_date
      return (
        <DatePickerModal
          value={filter.value}
          onChange={(val) => onUpdate(filter.id, 'value', val)}
          disabled={disabled || !filter.questionId}
          placeholder="Дата"
          className="w-[115px] -ml-[1px]"
        />
      );
    }

    // Число или процент
    if (dataType === 'integer' || dataType === 'percent') {
      return (
        <input
          type="number"
          value={filter.value}
          onChange={(e) => onUpdate(filter.id, 'value', e.target.value)}
          disabled={disabled || !filter.questionId}
          placeholder="Значение"
          className={`relative min-w-[100px] h-[36px] px-[10px] bg-white border border-[#EDEDED] rounded-r-[4px] font-['Montserrat'] text-[12px] text-[#415170] placeholder:text-[#BCBCBC] focus:outline-none focus:ring-1 focus:ring-[#0177FB] disabled:bg-[#F9FAFB] disabled:cursor-not-allowed hover:border-[#0177FB]/30 hover:z-10 transition-colors -ml-[1px] ${layoutSizes.valueFlex}`}
        />
      );
    }

    // Выбор из вариантов
    if ((dataType === 'multiple_choice' || dataType === 'list_of_values') && answerOptions.length > 0) {
      return (
        <div className={`${layoutSizes.valueFlex} -ml-[1px]`}>
          <MultiSelectDropdown
            options={answerOptions}
            value={filter.value}
            onChange={(val) => onUpdate(filter.id, 'value', val)}
            placeholder="Выберите"
            disabled={disabled || !filter.questionId}
          />
        </div>
      );
    }

    // Текст (по умолчанию)
    return (
      <input
        type="text"
        value={filter.value}
        onChange={(e) => onUpdate(filter.id, 'value', e.target.value)}
        disabled={disabled || !filter.questionId}
        placeholder="Значение"
        className={`relative min-w-[100px] h-[36px] px-[10px] bg-white border border-[#EDEDED] rounded-r-[4px] font-['Montserrat'] text-[12px] text-[#415170] placeholder:text-[#BCBCBC] focus:outline-none focus:ring-1 focus:ring-[#0177FB] disabled:bg-[#F9FAFB] disabled:cursor-not-allowed hover:border-[#0177FB]/30 hover:z-10 transition-colors -ml-[1px] ${layoutSizes.valueFlex}`}
      />
    );
  };

  return (
    <div className="flex items-center gap-[8px] bg-[#F9FAFB] rounded-[6px] p-[10px]">
      <div className="flex items-center flex-1 min-w-0">
        {/* Параметр */}
        <ParameterDropdown
          value={filter.questionId}
          questions={questions}
          onChange={handleQuestionChange}
          placeholder="Параметр"
          disabled={disabled}
          className={layoutSizes.parameterFlex}
        />

        {/* Оператор */}
        <OperatorDropdown
          value={filter.operator}
          operations={operations}
          onChange={handleOperatorChange}
          disabled={disabled || !filter.questionId}
          className={layoutSizes.operatorFlex}
          dataType={dataType}
        />

        {/* Значение */}
        {renderValueInput()}
      </div>

      {/* Кнопка удаления */}
      <button
        type="button"
        onClick={() => onRemove(filter.id)}
        className="w-[36px] h-[36px] flex items-center justify-center bg-transparent hover:bg-[#FFE5E5] text-[#FF4B55] rounded-[4px] transition-colors flex-shrink-0"
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <path d="M12 4L4 12M4 4L12 12" stroke="#FF4B55" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
};

export default FilterRow;
