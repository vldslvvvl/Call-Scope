import React from "react";
import { createPortal } from "react-dom";
import type { ChartFilter, ModeQuestion, FilterOperation } from "./CreateChartModal";
import { DeleteButton } from "./components";

/**
 * Селектор параметра фильтра
 */
interface FilterParameterSelectorProps {
  filterId: number;
  selectedQuestionId?: number;
  selectedReportId?: number;
  modeQuestions: ModeQuestion[];
  isLoading: boolean;
  error: string | null;
  availableQuestions: ModeQuestion[];
  onQuestionSelect: (filterId: number, questionId: number) => void;
  getQuestionText: (questionId: number | undefined) => string | null;
  isOpen: boolean;
  position: { top: number; left: number; width: number } | null;
  buttonRef: (el: HTMLButtonElement | null) => void;
  onToggle: () => void;
}

export const FilterParameterSelector: React.FC<FilterParameterSelectorProps> = ({
  filterId,
  selectedQuestionId,
  selectedReportId,
  modeQuestions,
  isLoading,
  error,
  availableQuestions,
  onQuestionSelect,
  getQuestionText,
  isOpen,
  position,
  buttonRef,
  onToggle,
}) => {
  if (isLoading) {
    return (
      <div className="bg-[#F6F6F6] w-full px-[10px] py-[11px] rounded-[8px] text-[12px] text-[#7685A1]">
        Загрузка параметров...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#FFF0F0] w-full px-[10px] py-[11px] rounded-[8px] text-[12px] text-[#FF4B55] border border-[#FF4B55]">
        Ошибка загрузки: {error}
      </div>
    );
  }

  return (
    <div style={{ minWidth: 140, flex: 1 }}>
      <div className="relative">
        <button
          type="button"
          ref={buttonRef}
          disabled={!selectedReportId || modeQuestions.length === 0}
          onClick={onToggle}
          className={`filter-parameter-dropdown-button w-full h-[38px] px-[10px] bg-[#EFF6FF] border border-[#D9E7FF] text-[12px] font-regular flex items-center justify-between rounded-tl-[8px] rounded-bl-[8px] ${
            !selectedReportId || modeQuestions.length === 0
              ? "bg-[#F6F6F6] text-[#C3C3C3] cursor-not-allowed"
              : "bg-[#EFF6FF] text-[#415170] cursor-pointer focus:outline-none focus:border-[#0177FB]"
          }`}
        >
          <span className="truncate">
            {!selectedReportId
              ? "Сначала выберите отчет"
              : modeQuestions.length === 0
              ? "Нет доступных параметров"
              : selectedQuestionId
              ? getQuestionText(selectedQuestionId) || "Выберите вопрос"
              : "Выберите вопрос"}
          </span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 12 12"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
          >
            <path
              d="M3 4.5L6 7.5L9 4.5"
              stroke={!selectedReportId || modeQuestions.length === 0 ? "#C3C3C3" : "#0177FB"}
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {isOpen && position && createPortal(
          <div
            className="filter-parameter-dropdown-content fixed bg-white border border-[#EBEDF1] rounded-[8px] shadow-lg z-50 max-h-[200px] overflow-y-auto"
            style={{
              top: position.top,
              left: position.left,
              width: position.width,
            }}
          >
            {availableQuestions.map((question) => {
              const isSelected = selectedQuestionId === question.id;
              return (
                <div
                  key={question.id}
                  onClick={() => onQuestionSelect(filterId, question.id)}
                  className={`px-[12px] py-[10px] cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-[#0177FB] text-white"
                      : "text-[#415170] hover:bg-[#F8FBFF]"
                  } ${
                    isSelected
                      ? "rounded-[6px] mx-[4px] my-[2px]"
                      : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-medium truncate">
                      {question.short_name || question.question_text}
                    </span>
                    {isSelected && (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M13 4L6 11L3 8"
                          stroke="white"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </div>
                </div>
              );
            })}
          </div>,
          document.body
        )}
      </div>
    </div>
  );
};

/**
 * Селектор операции фильтра
 */
interface FilterOperationSelectorProps {
  operations: FilterOperation[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export const FilterOperationSelector: React.FC<FilterOperationSelectorProps> = ({
  operations,
  value,
  onChange,
  placeholder = "Операция",
  disabled = false,
}) => {
  // Этот компонент будет использовать CustomDropdown из FilterPanel
  // Пока оставляем заглушку
  return (
    <div style={{ minWidth: 120 }}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-full h-[38px] px-[12px] bg-[#EFF6FF] border border-[#D9E7FF] text-[12px] font-regular text-[#415170] rounded-[6px] focus:outline-none focus:border-[#0177FB]"
      >
        <option value="">{placeholder}</option>
        {operations.map((op) => (
          <option key={op.operation} value={op.operation}>
            {op.display_name}
          </option>
        ))}
      </select>
    </div>
  );
};

/**
 * Базовый компонент для фильтров с общими элементами
 */
interface BaseFilterRowProps {
  filter: ChartFilter;
  onRemove: (filterId: number) => void;
  parameterSelector: React.ReactNode;
  operationSelector: React.ReactNode;
  valueInput: React.ReactNode;
}

export const BaseFilterRow: React.FC<BaseFilterRowProps> = ({
  filter,
  onRemove,
  parameterSelector,
  operationSelector,
  valueInput,
}) => {
  return (
    <div className="flex items-center w-full">
      {parameterSelector}
      {operationSelector}
      {valueInput}
      <DeleteButton onClick={() => onRemove(filter.id)} variant="icon" />
    </div>
  );
};

