import React, { useState, useRef, useEffect } from "react";
import { ModeQuestion } from "./Step3FilterSelection";
import closeIcon from "../../../assets/icons/close.svg";
import checkIcon from "../../../assets/icons/check.svg";

type CriteriaMode = "columns" | "transcription";

interface Step4CriteriaSelectionProps {
  modeQuestions: ModeQuestion[];
  selectedColumns: number[];
  onSelectedColumnsChange: (columnIds: number[]) => void;
  useTranscripts: boolean;
  onUseTranscriptsChange: (useTranscripts: boolean) => void;
}

const Step4CriteriaSelection: React.FC<Step4CriteriaSelectionProps> = ({
  modeQuestions,
  selectedColumns,
  onSelectedColumnsChange,
  useTranscripts,
  onUseTranscriptsChange,
}) => {
  const [selectedMode, setSelectedMode] = useState<CriteriaMode>(useTranscripts ? "transcription" : "columns");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Синхронизация selectedMode с useTranscripts
  useEffect(() => {
    setSelectedMode(useTranscripts ? "transcription" : "columns");
  }, [useTranscripts]);

  // Закрытие дропдауна при клике вне его
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDropdownOpen]);

  const handleModeSelect = (mode: CriteriaMode) => {
    setSelectedMode(mode);
    if (mode === "transcription") {
      // Сбрасываем выбранные колонки при переключении на транскрибацию
      onSelectedColumnsChange([]);
      onUseTranscriptsChange(true);
    } else {
      // Режим "columns" - use_transcripts = false
      onUseTranscriptsChange(false);
    }
  };

  const handleColumnToggle = (columnId: number) => {
    if (selectedColumns.includes(columnId)) {
      onSelectedColumnsChange(selectedColumns.filter((id) => id !== columnId));
    } else {
      onSelectedColumnsChange([...selectedColumns, columnId]);
    }
  };

  const handleSelectAll = () => {
    if (selectedColumns.length === modeQuestions.length) {
      // Убрать все
      onSelectedColumnsChange([]);
    } else {
      // Выбрать все
      onSelectedColumnsChange(modeQuestions.map((q) => q.id));
    }
  };

  const allSelected = selectedColumns.length === modeQuestions.length && modeQuestions.length > 0;

  // Функция для отображения выбранных колонок в виде бейджей
  const renderSelectedColumns = () => {
    if (selectedColumns.length === 0) {
      return (
        <span className="font-['Montserrat'] text-[12px] text-[#415170] leading-[100%] h-[28px] flex items-center ml-[6px]">
          Выбрано (0)
        </span>
      );
    }

    const selectedQuestions = modeQuestions.filter((q) =>
      selectedColumns.includes(q.id)
    );

    return (
      <div className="flex flex-wrap items-center gap-[6px]">
        {selectedQuestions.map((question) => (
          <div
            key={question.id}
            className="px-[8px] h-[28px] bg-[#F6F6F6] rounded-[6px] flex items-center gap-[6px]"
          >
            <span className="font-['Montserrat'] text-[12px] font-medium text-[#0177FB] leading-[100%]">
              {question.short_name}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleColumnToggle(question.id);
              }}
              className="flex items-center justify-center w-[16px] h-[16px] hover:bg-[#E0E0E0] rounded-[4px] transition-colors cursor-pointer"
              title="Удалить колонку"
            >
              <img
                src={closeIcon}
                alt="Удалить"
                className="w-[12px] h-[12px] opacity-50 hover:opacity-80 transition-opacity"
                style={{
                  filter: "invert(0.3)",
                }}
              />
            </button>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-[#F6F6F6] rounded-[8px] p-[10px] gap-[10px]">
      {/* Выбор режима */}
      <div className="flex gap-[12px]">
        <button
          type="button"
          onClick={() => handleModeSelect("columns")}
          className={`flex-1 h-[44px] rounded-[8px] border px-[16px] flex items-center gap-[12px] bg-white transition-all ${
            selectedMode === "columns"
              ? "border-[#0177FB]"
              : "border-[transparent] bg-white hover:bg-[#F8FAFC]"
          }`}
        >
          {/* Чекбокс */}
          <div
            className={`w-[14px] h-[14px] rounded-[4px] border flex items-center bg-white justify-center transition-all ${
              selectedMode === "columns"
                ? "border-[#0177FB]"
                : "border-[#CACACA]"
            }`}
          >
            {selectedMode === "columns" && (
              <div className="w-[10px] h-[10px] rounded-[2px] bg-[#0177FB] animate-fadeIn" />
            )}
          </div>
          <span className="font-['Montserrat'] text-[12px] font-regular">
            Создать на основе выбора колонок
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleModeSelect("transcription")}
          className={`flex-1 h-[44px] rounded-[8px] border px-[16px] flex items-center gap-[12px] bg-white transition-all ${
            selectedMode === "transcription"
              ? "border-[#0177FB]"
              : "border-[transparent] bg-white hover:bg-[#F8FAFC]"
          }`}
        >
          {/* Чекбокс */}
          <div
            className={`w-[14px] h-[14px] rounded-[4px] border flex items-center bg-white justify-center transition-all ${
              selectedMode === "transcription"
                ? "border-[#0177FB]"
                : "border-[#CACACA]"
            }`}
          >
            {selectedMode === "transcription" && (
              <div className="w-[10px] h-[10px] rounded-[2px] bg-[#0177FB] animate-fadeIn" />
            )}
          </div>
          <span className="font-['Montserrat'] text-[12px] font-regular">
            Создать на основе транскрибации
          </span>
        </button>
      </div>

      {/* Секция выбора колонок */}
      {selectedMode === "columns" && (
        <div className="bg-white rounded-[8px] flex flex-col animate-fadeIn">
          {/* Заголовок */}
          <div className="flex items-center justify-between p-[10px] border-b border-[#EFF6FF]">
            <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170]">
              Выбор колонок
            </h3>
          </div>

          {/* Дропдаун с колонками */}
          <div ref={dropdownRef} className="border border-[#EFF6FF] rounded-[8px] m-[10px]">
            {/* Заголовок дропдауна */}
            <div
              className="w-full bg-[transparent] rounded-t-[8px] px-[4px] py-[4px] flex justify-between items-center cursor-pointer"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            >
              {renderSelectedColumns()}
              <svg
                width="22"
                height="22"
                viewBox="0 0 22 22"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className={`transform ${
                  isDropdownOpen ? "-rotate-90" : "rotate-90"
                }`}
                style={{
                  filter:
                    "invert(29%) sepia(91%) saturate(1954%) hue-rotate(202deg) brightness(95%) contrast(98%)",
                }}
              >
                <path
                  d="M8.25 5.5L13.75 11L8.25 16.5"
                  stroke="#0177FB"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Выпадающий список колонок */}
            {isDropdownOpen && (
              <div className="bg-white relative z-20 border-t border-[#EFF6FF]">
                {/* Кнопка "Выбрать все" */}
                <div className="px-[10px] py-[8px] border-b border-[#EFF6FF]">
                  <div
                    className="flex items-center py-[2px] cursor-pointer"
                    onClick={handleSelectAll}
                  >
                    <div className="w-[24px] h-[24px] flex items-center justify-center">
                      <div className="w-[14px] h-[14px] border border-[#0177FB] rounded-[4px] flex items-center justify-center">
                        {allSelected && (
                          <img
                            src={checkIcon}
                            alt="Выбрано"
                            className="w-[6px] h-[5px]"
                          />
                        )}
                      </div>
                    </div>
                    <div
                      className={`flex items-center ml-[2px] px-[6px] h-[24px] w-full ${
                        allSelected
                          ? "rounded-[8px]"
                          : "bg-transparent hover:bg-[#EFF6FF] hover:rounded-[8px]"
                      }`}
                    >
                      <span
                        className={`text-[12px] leading-[100%] ${
                          allSelected
                            ? "font-regular text-[#0177FB]"
                            : "font-regular text-[#415170]"
                        }`}
                      >
                        Выбрать все
                      </span>
                    </div>
                  </div>
                </div>

                {/* Список колонок */}
                <div className="max-h-[300px] overflow-y-auto custom-scroll pr-[4px] pb-[10px]">
                  {modeQuestions.map((question) => {
                    const isSelected = selectedColumns.includes(question.id);
                    return (
                      <div
                        key={question.id}
                        className="flex items-center py-[2px] cursor-pointer"
                        onClick={() => handleColumnToggle(question.id)}
                      >
                        <div className="w-[24px] h-[24px] flex items-center justify-center ml-[10px]">
                          <div className="w-[14px] h-[14px] border border-[#0177FB] rounded-[4px] flex items-center justify-center">
                            {isSelected && (
                              <img
                                src={checkIcon}
                                alt="Выбрано"
                                className="w-[6px] h-[5px]"
                              />
                            )}
                          </div>
                        </div>
                        <div
                          className={`flex items-center ml-[2px] px-[6px] h-[24px] w-full ${
                            isSelected
                              ? "bg-[#0177FB] rounded-[8px]"
                              : "bg-transparent hover:bg-[#EFF6FF] hover:rounded-[8px]"
                          }`}
                        >
                          <span
                            className={`text-[12px] leading-[100%] ${
                              isSelected
                                ? "font-bold text-[#FFFFFF]"
                                : "font-semibold text-[#415170]"
                            }`}
                          >
                            {question.short_name}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Секция транскрибации */}
      {selectedMode === "transcription" && (
        <div className="bg-white rounded-[8px] p-[10px] flex flex-col items-center justify-center py-[40px] animate-fadeIn">
          <p className="font-['Montserrat'] text-[14px] font-medium text-[#415170] mb-[4px]">
            Создание на основе транскрибации
          </p>
          <p className="font-['Montserrat'] text-[12px] text-[#94A3B8] text-center max-w-[400px]">
            Саммаризация будет создана на основе полной транскрибации звонков
          </p>
        </div>
      )}
    </div>
  );
};

export default Step4CriteriaSelection;
