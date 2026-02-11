import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ModeQuestion, getParameterDataType, ParameterDataType } from './types';
import { useSmartDropdownPosition } from '../../hooks/useSmartDropdownPosition';

interface QuestionDropdownProps {
  value: number | null;
  questions: ModeQuestion[];
  onChange: (questionId: number) => void;
  placeholder?: string;
  disabled?: boolean;
  /** ID вопросов, уже выбранных в других параметрах */
  usedQuestionIds?: number[];
  /** Признак ошибки валидации */
  hasError?: boolean;
}

/** Иконка для типа Число (integer) */
const NumberIcon = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
    <text x="50%" y="70%" textAnchor="middle" fill="currentColor" fontSize="10" fontFamily="'Montserrat', sans-serif" fontWeight="600">
      123
    </text>
  </svg>
);

/** Иконка для типа Процент (percent) */
const PercentIcon = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
    <path d="M3 13L13 3M5.5 5.5C5.5 6.32843 4.82843 7 4 7C3.17157 7 2.5 6.32843 2.5 5.5C2.5 4.67157 3.17157 4 4 4C4.82843 4 5.5 4.67157 5.5 5.5ZM13.5 10.5C13.5 11.3284 12.8284 12 12 12C11.1716 12 10.5 11.3284 10.5 10.5C10.5 9.67157 11.1716 9 12 9C12.8284 9 13.5 9.67157 13.5 10.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Иконка для типа Выбор из вариантов (multiple_choice) */
const ChoiceIcon = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
    <path d="M2 4H14M2 8H14M2 12H14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Получить иконку по типу данных */
const getIconByType = (dataType: ParameterDataType | null): React.ReactNode => {
  switch (dataType) {
    case 'integer':
      return <NumberIcon />;
    case 'percent':
      return <PercentIcon />;
    case 'multiple_choice':
      return <ChoiceIcon />;
    default:
      return <NumberIcon />;
  }
};

/**
 * Dropdown с поиском для выбора вопроса (параметра) из отчёта
 * Показывает иконку в зависимости от типа данных вопроса
 */
const QuestionDropdown: React.FC<QuestionDropdownProps> = ({
  value,
  questions,
  onChange,
  placeholder = 'Выберите параметр',
  disabled = false,
  usedQuestionIds = [],
  hasError = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const triggerRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedQuestion = questions.find(q => q.id === value);
  const selectedDataType = selectedQuestion ? getParameterDataType(selectedQuestion) : null;

  // Умное позиционирование dropdown
  const dropdownPosition = useSmartDropdownPosition({
    triggerRef,
    dropdownRef: portalRef,
    isOpen,
    dimensions: { height: 250, matchTriggerWidth: true, offset: 4 },
  });

  // Фильтрация: убираем уже используемые (кроме текущего) и по поиску
  const availableQuestions = questions.filter(q => {
    // Не показываем уже выбранные (кроме текущего)
    if (usedQuestionIds.includes(q.id) && q.id !== value) {
      return false;
    }
    // Фильтр по поиску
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
    <div ref={triggerRef} className="relative">
      {/* Триггер */}
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        className={`flex-1 min-w-0 h-[36px] pl-[8px] pr-[24px] bg-white border font-['Montserrat'] rounded-[4px] text-[12px] focus:outline-none appearance-none flex items-center gap-[6px] transition-colors w-full ${
          hasError
            ? 'border-[#FF4B55] focus:ring-1 focus:ring-[#FF4B55]'
            : 'border-[#EDEDED] focus:ring-1 focus:ring-[#0177FB]'
        } ${
          disabled
            ? 'bg-[#F9FAFB] cursor-not-allowed opacity-60'
            : 'cursor-pointer hover:bg-[#F9FAFB] hover:border-[#0177FB]/30'
        }`}
      >
        {selectedQuestion && (
          <span className="text-[#7F8899] flex-shrink-0">{getIconByType(selectedDataType)}</span>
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

      {/* Выпадающий список через портал */}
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
                placeholder="Поиск параметра..."
                className="w-full h-[36px] pl-[28px] pr-[8px] bg-[#F9FAFB] border-0 font-['Montserrat'] rounded-[4px] text-[12px] text-[#415170] placeholder:text-[#BCBCBC] focus:outline-none focus:ring-1 focus:ring-[#0177FB]"
              />
            </div>
          </div>

          {/* Список вопросов */}
          <div className="max-h-[200px] overflow-y-auto">
            {availableQuestions.length > 0 ? (
              availableQuestions.map((question) => {
                const isSelected = question.id === value;
                const dataType = getParameterDataType(question);
                return (
                  <button
                    key={question.id}
                    type="button"
                    onClick={() => handleSelect(question.id)}
                    className={`w-full flex items-center gap-[8px] px-[12px] py-[10px] font-['Montserrat'] text-[12px] text-left transition-colors ${
                      isSelected
                        ? 'bg-[#0177FB] text-white'
                        : 'text-[#415170] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    {/* Иконка типа */}
                    <span className={isSelected ? 'text-white' : 'text-[#7F8899]'}>
                      {getIconByType(dataType)}
                    </span>

                    {/* Название */}
                    <span className="flex-1 truncate">{question.short_name}</span>

                    {/* Галочка для выбранного */}
                    {isSelected && (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path
                          d="M2 7L5.5 10.5L12 4"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-[12px] py-[16px] text-center font-['Montserrat'] text-[12px] text-[#BCBCBC]">
                {questions.length === 0 ? 'Выберите отчёт' : 'Нет доступных параметров'}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default QuestionDropdown;
