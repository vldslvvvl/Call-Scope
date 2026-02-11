import React, { useEffect } from "react";

interface SelectedBaseSummarization {
  prompt?: string;
}

interface Step5FinalStepProps {
  summarizationName: string;
  onSummarizationNameChange: (name: string) => void;
  summarizationPrompt: string;
  onSummarizationPromptChange: (prompt: string) => void;
  periodStart: string;
  onPeriodStartChange: (start: string) => void;
  periodEnd: string;
  onPeriodEndChange: (end: string) => void;
  selectedBaseSummarization?: SelectedBaseSummarization | null;
  isLoadingPeriods?: boolean;
}

const Step5FinalStep: React.FC<Step5FinalStepProps> = ({
  summarizationName,
  onSummarizationNameChange,
  summarizationPrompt,
  onSummarizationPromptChange,
  selectedBaseSummarization,
  isLoadingPeriods = false,
}) => {
  // Автозаполнение промпта из выбранной базовой саммаризации при первом рендере
  useEffect(() => {
    if (selectedBaseSummarization && selectedBaseSummarization.prompt && !summarizationPrompt) {
      onSummarizationPromptChange(selectedBaseSummarization.prompt);
    }
  }, [selectedBaseSummarization]);

  return (
    <div className="flex flex-col gap-[16px] bg-[#F6F6F6] p-[10px] rounded-[10px]">
      {/* Индикатор загрузки периодов */}
      {isLoadingPeriods && (
        <div className="flex items-center justify-center py-[20px] bg-white rounded-[8px]">
          <div className="flex items-center gap-[8px]">
            <svg
              className="animate-spin h-5 w-5 text-[#0177FB]"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            <span className="font-['Montserrat'] text-[12px] text-[#415170]">
              Загрузка периодов...
            </span>
          </div>
        </div>
      )}

      {/* Название саммаризации */}
      <div className="flex flex-col bg-white rounded-[8px] overflow-hidden">
        <div className="bg-white border-b border-[#EBEDF1]">
          <label className="font-['Montserrat'] text-[14px] font-semibold text-[#415170] px-[10px] leading-[100%]">
            Название
          </label>
        </div>
        <div className="w-full px-[10px] py-[14px]">
          <input
            type="text"
            value={summarizationName}
            onChange={(e) => onSummarizationNameChange(e.target.value)}
            placeholder="Придумайте название"
            className="w-full h-[38px] px-[12px] rounded-[8px] border border-[transparent] font-['Montserrat'] bg-[#F6F6F6] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none"
          />
        </div>
      </div>

      {/* Промпт */}
      <div className="flex flex-col bg-white rounded-[8px] overflow-hidden">
        <div className="bg-white border-b border-[#EBEDF1]">
          <label className="font-['Montserrat'] text-[14px] font-semibold text-[#415170] px-[10px] leading-[100%]">
            Промпт
          </label>
        </div>
        <div className="w-full px-[10px] py-[14px]">
          <textarea
            value={summarizationPrompt}
            onChange={(e) => onSummarizationPromptChange(e.target.value)}
            placeholder="Введите промпт для саммаризации"
            rows={6}
            className="w-full px-[12px] py-[10px] rounded-[8px] border border-[transparent] font-['Montserrat'] bg-[#F6F6F6] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none resize-none custom-scroll"
          />
        </div>
      </div>
    </div>
  );
};

export default Step5FinalStep;
