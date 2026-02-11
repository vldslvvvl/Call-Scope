import React, { useEffect, useRef, useState, useCallback } from "react";
import { estimateSummarizationCost, SummarizationCostEstimate, convertToISO8601 } from "../../services/summarizationService";
import { logger } from "../../utils/logger";

interface SummarizationFilter {
  mode_question_id: number;
  operation: string;
  value: string;
}

interface SummarizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalCount: number;
  earliestDate: string | null;
  latestDate: string | null;
  isLoading: boolean;
  name: string;
  onNameChange: (value: string) => void;
  prompt: string;
  onPromptChange: (value: string) => void;
  onSubmit: () => void;
  // Новые пропсы для предпросмотра данных
  reportId?: number;
  modeQuestionIds?: number[];
  filters?: SummarizationFilter[];
  modeQuestions?: Array<{ id: number; question: string }>;
}

const formatDate = (value: string | null): string => {
  if (!value) {
    return "--.--";
  }

  const trimmed = value.trim();

  const ruMatch = trimmed.match(
    /(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?(?:[^\d].*)?$/u
  );
  if (ruMatch) {
    const day = ruMatch[1].padStart(2, "0");
    const month = ruMatch[2].padStart(2, "0");
    return `${day}.${month}`;
  }

  const parsedDate = new Date(trimmed);
  if (!Number.isNaN(parsedDate.getTime())) {
    return parsedDate.toLocaleDateString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
    });
  }

  return "--.--";
};

const SummarizationModal: React.FC<SummarizationModalProps> = ({
  isOpen,
  onClose,
  totalCount,
  earliestDate,
  latestDate,
  isLoading,
  prompt,
  name,
  onNameChange,
  onPromptChange,
  onSubmit,
  reportId,
  modeQuestionIds = [],
  filters = [],
  modeQuestions: _modeQuestions = [],
}) => {
  const modalRef = useRef<HTMLDivElement | null>(null);
  const [costEstimate, setCostEstimate] = useState<SummarizationCostEstimate | null>(null);
  const [isEstimating, setIsEstimating] = useState(false);
  const estimateTimeoutRef = useRef<number | null>(null);

  // Функция для запроса стоимости
  const fetchCostEstimate = useCallback(async () => {
    // Проверяем, что все необходимые данные заполнены
    if (!name.trim() || !prompt.trim() || !reportId || totalCount === 0) {
      setCostEstimate(null);
      return;
    }

    setIsEstimating(true);
    
    try {
      // Определяем use_transcripts: если выбраны колонки (modeQuestionIds не пустой), то false, иначе true
      const useTranscripts = modeQuestionIds.length === 0;
      
      const requestData = {
        name: name.trim(),
        report_id: reportId,
        period_start: convertToISO8601(earliestDate),
        period_end: convertToISO8601(latestDate),
        user_prompt: prompt.trim(),
        mode_question_ids: modeQuestionIds,
        filters: filters.map(f => ({
          mode_question_id: f.mode_question_id,
          operation: f.operation,
          value: f.value,
        })),
        use_transcripts: useTranscripts,
      };

      const result = await estimateSummarizationCost(requestData);
      setCostEstimate(result);
    } catch (error) {
      logger.error('[SummarizationModal] Ошибка при получении стоимости:', error);
      setCostEstimate(null);
    } finally {
      setIsEstimating(false);
    }
  }, [name, prompt, reportId, earliestDate, latestDate, modeQuestionIds, filters, totalCount]);

  // Эффект для дебаунс-запроса стоимости при изменении name и prompt
  useEffect(() => {
    // Очищаем предыдущий таймер
    if (estimateTimeoutRef.current) {
      clearTimeout(estimateTimeoutRef.current);
    }

    // Запускаем новый таймер с задержкой 500мс
    estimateTimeoutRef.current = window.setTimeout(() => {
      fetchCostEstimate();
    }, 500);

    // Очистка при размонтировании
    return () => {
      if (estimateTimeoutRef.current) {
        clearTimeout(estimateTimeoutRef.current);
      }
    };
  }, [name, prompt, fetchCostEstimate]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleOverlayClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
      onClose();
    }
  };

  const handlePromptChange = (
    event: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    onPromptChange(event.target.value);
  };

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onNameChange(event.target.value);
  };

  const handleSubmit = () => {
    if (isLoading || !prompt.trim() || !name.trim() || totalCount === 0) {
      return;
    }

    onSubmit();
  };

  const latestFormatted = formatDate(latestDate);
  const earliestFormatted = formatDate(earliestDate);

  const haveLatest = latestFormatted !== "--.--";
  const haveEarliest = earliestFormatted !== "--.--";

  let rangeText = "--.--";
  if (haveLatest && haveEarliest) {
    rangeText =
      latestFormatted === earliestFormatted
        ? latestFormatted
        : `${latestFormatted} - ${earliestFormatted}`;
  } else if (haveLatest) {
    rangeText = latestFormatted;
  } else if (haveEarliest) {
    rangeText = earliestFormatted;
  }

  return (
    <div
      className="fixed inset-0 z-[12000] flex items-center justify-center bg-[#050810]/60 backdrop-blur-sm p-4"
      onMouseDown={handleOverlayClick}
    >
      <div
        ref={modalRef}
        className="w-[430px] rounded-[12px] bg-white shadow-xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between p-[10px] bg-[#F3F7FF] rounded-t-[8px]">
          <p className="font-['Montserrat'] text-[14px] font-semibold text-[#415170]">
            Создание саммаризации
          </p>
          <button
            onClick={onClose}
            className="flex w-[20px] h-[20px] items-center justify-center rounded-[6px] text-[#67758F] transition-colors hover:bg-[#F3F7FF] hover:text-[#0177FB]"
            aria-label="Закрыть"
            type="button"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 4L4 12M4 4L12 12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <div className="flex flex-col gap-[10px] px-[10px] py-[10px]">
          <div className="flex items-center justify-between">
            <div className="flex flex-wrap gap-[10px]">
              <div className="flex items-center gap-[6px] rounded-[8px] bg-[#F3F7FF] px-[10px] py-[8px]">
                <span className="font-['Montserrat'] text-[12px] font-medium text-[#67758F]">
                  Звонков:
                </span>
                <span className="font-['Montserrat'] text-[12px] font-medium text-[#415170]">
                  {isLoading ? "..." : totalCount}
                </span>
              </div>
              <div className="flex items-center gap-[6px] rounded-[8px] bg-[#F3F7FF] px-[10px] py-[8px]">
                <span className="font-['Montserrat'] text-[12px] font-medium text-[#67758F]">
                  Период:
                </span>
                <span className="font-['Montserrat'] text-[12px] font-medium text-[#415170]">
                  {isLoading ? "..." : rangeText}
                </span>
              </div>
            </div>

          </div>

          <div className="h-[1px] w-full bg-[#EFF6FF]" />

          <div className="flex flex-col">
            <label className="font-['Montserrat'] text-[14px] font-regular text-[#415170] ml-[6px]">
              Название
            </label>
            <input
              value={name}
              onChange={handleNameChange}
              placeholder="Придумайте название"
              className="h-[38px] rounded-[8px] border border-[transparent] bg-[#F6F6F6] px-[10px] font-['Montserrat'] text-[12px] text-[#415170] outline-none transition-colors placeholder:text-[#A9B3C1] placeholder:font-semibold focus:border-[#0177FB]"
            />
          </div>

          <div className="flex flex-col mt-[4px]">
            <label className="font-['Montserrat'] text-[14px] font-regular text-[#415170] ml-[6px]">
              Промпт для саммаризации
            </label>
            <textarea
              value={prompt}
              onChange={handlePromptChange}
              placeholder="Введите значение"
              className="h-[120px] resize-none rounded-[8px] border border-[transparent] bg-[#F6F6F6] px-[10px] py-[10px] font-['Montserrat'] text-[12px] text-[#415170] outline-none transition-colors placeholder:text-[#A9B3C1] placeholder:font-semibold focus:border-[#0177FB]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#EFF6FF] mx-[10px] py-[10px]">
          {isLoading ? (
            <div className="flex items-center gap-[8px] text-[#67758F]">
              <svg
                className="h-[16px] w-[16px] animate-spin text-[#0177FB]"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span className="font-['Montserrat'] text-[12px] text-[#67758F]">
                Считаем диапазон звонков...
              </span>
            </div>
          ) : isEstimating ? (
            <div className="flex items-center gap-[8px] text-[#67758F]">
              <svg
                className="h-[16px] w-[16px] animate-spin text-[#0177FB]"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span className="font-['Montserrat'] text-[12px] text-[#67758F]">
                Рассчитываем стоимость...
              </span>
            </div>
          ) : costEstimate ? (
            <div className="font-['Montserrat'] text-[12px] text-[#415170] font-medium">
              Спишется с баланса:{" "}
              <span className="font-medium text-[#0177FB]">
                ~ {Math.round(costEstimate.max_cost / 60)} минут
              </span>
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-[12px]">
            <button
              onClick={handleSubmit}
              disabled={
                isLoading || !prompt.trim() || !name.trim() || totalCount === 0
              }
              className={`h-[28px] rounded-[8px] px-[10px] font-['Montserrat'] text-[12px] font-semibold text-white transition-colors ${
                isLoading || !prompt.trim() || !name.trim() || totalCount === 0
                  ? "bg-[#C5D5F5] cursor-not-allowed"
                  : "bg-[#0177FB] hover:bg-[#0159C7]"
              }`}
              type="button"
            >
              Списать минуты
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SummarizationModal;

