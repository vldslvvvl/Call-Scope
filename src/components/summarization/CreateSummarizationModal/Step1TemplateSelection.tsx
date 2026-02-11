import React, { useEffect, useState } from "react";
import { CreationMode, SummarizationItem } from "./types";
import { getSummarizations, SummarizationFilter } from "../../../services/summarizationService";
import MarkdownPreview from "../MarkdownPreview";
import SummarizationSkeleton from "./SummarizationSkeleton";
import { logger } from "../../../utils/logger";

interface Step1TemplateSelectionProps {
  selectedMode: CreationMode | null;
  onModeSelect: (mode: CreationMode) => void;
  selectedBaseSummarization: SummarizationItem | null;
  onBaseSummarizationSelect: (summarization: SummarizationItem | null) => void;
}

// Функция для форматирования значения фильтра
const formatFilterValue = (value: string | string[]): string => {
  if (Array.isArray(value)) {
    return value.join(", ");
  }
  return value;
};

// Функция для форматирования даты из ISO в dd.mm.yyyy
const formatDate = (isoDate: string): string => {
  try {
    const date = new Date(isoDate);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  } catch {
    return isoDate;
  }
};

// Названия месяцев на русском
const monthNames = [
  "янв",
  "фев",
  "мар",
  "апр",
  "май",
  "июн",
  "июл",
  "авг",
  "сен",
  "окт",
  "ноя",
  "дек",
];

// Функция для форматирования периода
const formatPeriod = (
  periodStart: string,
  periodEnd: string
): { label: string; value: string } => {
  try {
    const startDate = new Date(periodStart);
    const endDate = new Date(periodEnd);

    const startDay = startDate.getDate();
    const startMonth = monthNames[startDate.getMonth()];
    const endDay = endDate.getDate();
    const endMonth = monthNames[endDate.getMonth()];

    // Проверяем, один ли это день
    const isSameDay =
      startDate.getDate() === endDate.getDate() &&
      startDate.getMonth() === endDate.getMonth() &&
      startDate.getFullYear() === endDate.getFullYear();

    if (isSameDay) {
      return {
        label: "Дата:",
        value: `${startDay} ${startMonth}`,
      };
    }

    // Проверяем, один ли месяц
    const isSameMonth =
      startDate.getMonth() === endDate.getMonth() &&
      startDate.getFullYear() === endDate.getFullYear();

    if (isSameMonth) {
      return {
        label: "Период:",
        value: `${startDay} - ${endDay} ${startMonth}`,
      };
    }

    // Разные месяцы
    return {
      label: "Период:",
      value: `${startDay} ${startMonth} - ${endDay} ${endMonth}`,
    };
  } catch {
    return {
      label: "Период:",
      value: "не указан",
    };
  }
};

// Функция для получения статус бейджа
const getStatusBadge = (status: "completed" | "in_progress" | "error") => {
  switch (status) {
    case "completed":
      return null;
    case "in_progress":
      return (
        <div className="flex items-center gap-[4px] rounded-[8px] bg-[#FFF4E5] px-[10px] py-[6px]">
          <span className="font-['Montserrat'] text-[11px] font-semibold text-[#FF9500]">
            В процессе
          </span>
        </div>
      );
    case "error":
      return (
        <div className="flex items-center gap-[4px] rounded-[8px] bg-[#FFE5E5] px-[10px] py-[6px]">
          <span className="font-['Montserrat'] text-[11px] font-semibold text-[#FF3B30]">
            Ошибка
          </span>
        </div>
      );
    default:
      return null;
  }
};

// Функция для преобразования ошибок в понятные сообщения для пользователя
const getErrorMessage = (error: unknown): string => {
  if (!error) {
    return "Произошла неизвестная ошибка. Попробуйте обновить страницу.";
  }

  // Проверяем, является ли ошибка объектом Error с дополнительными полями
  if (error instanceof Error) {
    const errorAny = error as any;
    
    // Проверяем статус HTTP ошибки
    if (errorAny.status) {
      const status = errorAny.status;
      
      // Ошибки авторизации
      if (status === 401) {
        return "Сессия истекла. Пожалуйста, войдите в систему заново.";
      }
      
      // Ошибки доступа
      if (status === 403) {
        return "У вас нет доступа к этому ресурсу. Обратитесь к администратору.";
      }
      
      // Ошибки не найдено
      if (status === 404) {
        return "Шаблоны саммаризаций не найдены. Попробуйте позже.";
      }
      
      // Ошибки сервера
      if (status >= 500) {
        return "Сервер временно недоступен. Пожалуйста, попробуйте позже.";
      }
      
      // Прочие ошибки клиента
      if (status >= 400) {
        const originalMessage = errorAny.originalMessage || error.message;
        if (originalMessage && originalMessage !== error.message) {
          return originalMessage;
        }
        return "Не удалось загрузить шаблоны. Проверьте введенные данные и попробуйте снова.";
      }
    }
    
    // Проверяем сообщение об ошибке
    const message = error.message || error.toString();
    
    // Ошибки сети
    if (message.includes("fetch") || message.includes("network") || message.includes("Failed to fetch")) {
      return "Нет соединения с сервером. Проверьте подключение к интернету.";
    }
    
    // Ошибки таймаута
    if (message.includes("timeout") || message.includes("timeout")) {
      return "Превышено время ожидания ответа сервера. Попробуйте еще раз.";
    }
    
    // Если есть оригинальное сообщение, используем его
    if (errorAny.originalMessage) {
      return errorAny.originalMessage;
    }
    
    // Возвращаем сообщение об ошибке, если оно есть
    if (message && message !== "Error") {
      return message;
    }
  }
  
  // Если ошибка - строка
  if (typeof error === "string") {
    return error;
  }
  
  // Общее сообщение
  return "Не удалось загрузить шаблоны саммаризаций. Попробуйте обновить страницу или обратитесь в поддержку.";
};

const Step1TemplateSelection: React.FC<Step1TemplateSelectionProps> = ({
  selectedMode,
  onModeSelect,
  selectedBaseSummarization,
  onBaseSummarizationSelect,
}) => {
  const [summarizations, setSummarizations] = useState<SummarizationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const limit = 10;

  // Загрузка саммаризаций при выборе режима "Создать на основе"
  useEffect(() => {
    if (selectedMode === "based_on") {
      // Небольшая задержка для плавности анимации
      const timer = setTimeout(() => {
        loadSummarizations();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [selectedMode, currentPage]);

  const loadSummarizations = async () => {
    try {
      setLoading(true);
      setError(null);
      const offset = (currentPage - 1) * limit;
      const response = await getSummarizations(limit, offset, "completed");

      // Преобразуем данные из API
      const transformedData: SummarizationItem[] = response.items.map((item) => ({
          id: String(item.id),
          name: item.name,
          count: item.tasks_count ?? 0,
          date: formatDate(item.created_at),
          period_start: item.period_start,
          period_end: item.period_end,
          text: item.summary_text,
          prompt: item.user_prompt,
          filters: (item.filters || []).map((filter: SummarizationFilter) => ({
            mode_question_id: filter.mode_question_id,
            short_name: filter.short_name,
            operation: filter.operation,
            column: filter.short_name || `Колонка #${filter.mode_question_id}`,
            value: formatFilterValue(filter.value),
          })),
          status: item.status,
          error_message: item.error_message,
          report_id: item.report_id,
          mode_question_ids: item.mode_question_ids || [],
        }));

      setSummarizations(transformedData);
      setTotalCount(response.total_count);

      // Сохраняем данные в localStorage для использования в Step5
      try {
        localStorage.setItem('summarizationTemplates', JSON.stringify({
          items: transformedData,
          totalCount: response.total_count,
          timestamp: Date.now()
        }));
      } catch (storageError) {
        logger.warn("Не удалось сохранить данные в localStorage:", storageError);
      }
    } catch (err) {
      logger.error("Ошибка при загрузке саммаризаций:", err);
      const userFriendlyError = getErrorMessage(err);
      setError(userFriendlyError);
    } finally {
      setLoading(false);
    }
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    const totalPages = Math.ceil(totalCount / limit);
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  return (
    <div className="flex flex-col gap-[16px]">
      {/* Выбор режима создания */}
      <div className="flex gap-[12px] bg-[#EFF6FF] p-[10px] rounded-[8px]">
        {/* Создать с нуля */}
        <button
          type="button"
          onClick={() => {
            onModeSelect("from_scratch");
            onBaseSummarizationSelect(null);
          }}
          className={`flex-1 h-[44px] rounded-[8px] border px-[16px] flex items-center gap-[12px] bg-white transition-all ${
            selectedMode === "from_scratch"
              ? "border-[#0177FB]"
              : "border-[transparent] bg-white hover:bg-[#F8FAFC]"
          }`}
        >
          {/* Чекбокс */}
          <div
            className={`w-[14px] h-[14px] rounded-[4px] border flex items-center bg-white justify-center transition-all ${
              selectedMode === "from_scratch"
                ? "border-[#0177FB]"
                : "border-[#CACACA]"
            }`}
          >
            {selectedMode === "from_scratch" && (
              <div className="w-[10px] h-[10px] rounded-[2px] bg-[#0177FB] animate-fadeIn" />
            )}
          </div>
          <span
            className="font-['Montserrat'] text-[12px] font-regular"
          >
            Создать с нуля
          </span>
        </button>

        {/* Создать на основе */}
        <button
          type="button"
          onClick={() => {
            onModeSelect("based_on");
            onBaseSummarizationSelect(null);
          }}
          className={`flex-1 h-[44px] rounded-[8px] border px-[16px] bg-white flex items-center gap-[12px] transition-all ${
            selectedMode === "based_on"
              ? "border-[#0177FB]"
              : "border-[transparent] hover:bg-[#F8FAFC]"
          }`}
        >
          {/* Чекбокс */}
          <div
            className={`w-[14px] h-[14px] rounded-[4px] border flex items-center bg-white justify-center transition-all ${
              selectedMode === "based_on"
                ? "border-[#0177FB]"
                : "border-[#CACACA]"
            }`}
          >
            {selectedMode === "based_on" && (
              <div className="w-[10px] h-[10px] rounded-[2px] bg-[#0177FB] animate-fadeIn" />
            )}
          </div>
          <span
            className="font-['Montserrat'] text-[12px] font-regular text-[#415170]">
            Создать на основе
          </span>
        </button>
      </div>

      {/* Список саммаризаций (если выбран режим "Создать на основе") */}
      {selectedMode === "based_on" && (
        <div className="flex flex-col gap-[12px] animate-fadeIn">
          {loading ? (
            <div className="grid grid-cols-2 gap-[12px] animate-fadeIn">
              {[1, 2, 3, 4].map((i) => (
                <SummarizationSkeleton key={i} />
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-[40px] bg-[#FEF2F2] border border-[#FEE2E2] rounded-[8px] animate-fadeIn">
              <div className="mb-[12px] w-[48px] h-[48px] flex items-center justify-center">
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 20 21"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="text-black"
                >
                  <path
                    d="M17.9386 15.6725L10.7218 3.17253C10.401 2.61697 9.59913 2.61697 9.27838 3.17253L2.0615 15.6725C1.74075 16.2281 2.14168 16.9225 2.78318 16.9225H17.2169C17.8584 16.9225 18.2594 16.2281 17.9386 15.6725Z"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M9.9585 13.5892H10.0418V13.6726H9.9585V13.5892Z"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M10 7.75586V11.0892"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <p className="font-['Montserrat'] text-[14px] font-medium text-[#DC2626] mb-[4px] text-center">
                Ошибка загрузки шаблонов
              </p>
              <p className="font-['Montserrat'] text-[12px] text-[#991B1B] text-center max-w-[400px]">
                {error}
              </p>
              <button
                onClick={loadSummarizations}
                className="mt-[16px] h-[32px] rounded-[8px] px-[12px] font-['Montserrat'] text-[12px] font-semibold text-white bg-[#0177FB] hover:bg-[#0159C7] transition-colors"
                type="button"
              >
                Попробовать снова
              </button>
            </div>
          ) : summarizations.length === 0 ? (
            <div className="flex items-center justify-center py-[40px] animate-fadeIn">
              <p className="font-['Montserrat'] text-[12px] text-[#94A3B8]">
                Нет доступных саммаризаций
              </p>
            </div>
          ) : (
            <>
              {/* Контейнер с заголовком и grid */}
              <div className="bg-[#F6F6F6] p-[10px] rounded-[8px] animate-fadeIn">
                {/* Заголовок и пагинация */}
                <div className="flex items-center justify-between mb-[10px]">
                  <p className="font-['Montserrat'] text-[14px] font-medium text-[#415170]">
                    Выбор шаблона
                  </p>
                  
                  {/* Пагинация */}
                  {totalCount > limit && (
                    <div className="flex items-center gap-[4px]">
                      <button
                        onClick={handlePreviousPage}
                        disabled={currentPage <= 1 || loading}
                        className={`h-[20px] w-[20px] flex items-center justify-center rounded-md ${
                          currentPage <= 1 || loading
                            ? "opacity-50 cursor-not-allowed bg-white text-[#415170]"
                            : "cursor-pointer bg-white text-[#415170] hover:bg-[#D6E8FF]"
                        }`}
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 23 22"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M14.9043 5L8.9043 11L14.9043 17"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          />
                        </svg>
                      </button>

                      {(() => {
                        const totalPages = Math.ceil(totalCount / limit);

                        const generatePageNumbers = () => {
                          if (totalPages <= 5) {
                            return Array.from({ length: totalPages }, (_, i) => i + 1);
                          }

                          const pages: (number | string)[] = [];

                          if (currentPage <= 3) {
                            pages.push(1, 2, 3, "...", totalPages);
                          } else if (currentPage >= totalPages - 2) {
                            pages.push(
                              1,
                              "...",
                              totalPages - 2,
                              totalPages - 1,
                              totalPages
                            );
                          } else {
                            pages.push(
                              1,
                              "...",
                              currentPage,
                              "...",
                              totalPages
                            );
                          }

                          return pages;
                        };

                        return generatePageNumbers().map((page, index) => (
                          <button
                            key={index}
                            onClick={() =>
                              typeof page === "number" && handlePageChange(page)
                            }
                            disabled={page === "..." || loading}
                            className={`h-[20px] min-w-[20px] flex items-center justify-center rounded-md px-[4px] font-medium text-[11px] ${
                              page === currentPage
                                ? "bg-[#0177FB] text-white"
                                : page === "..." || loading
                                ? "bg-white text-[#415170] opacity-50 cursor-not-allowed"
                                : "bg-white text-[#415170] cursor-pointer hover:bg-[#D6E8FF]"
                            }`}
                          >
                            {page}
                          </button>
                        ));
                      })()}

                      <button
                        onClick={handleNextPage}
                        disabled={
                          currentPage >= Math.ceil(totalCount / limit) || loading
                        }
                        className={`h-[20px] w-[20px] flex items-center justify-center rounded-md ${
                          currentPage >= Math.ceil(totalCount / limit) || loading
                            ? "opacity-50 cursor-not-allowed bg-white text-[#415170]"
                            : "cursor-pointer bg-white text-[#415170] hover:bg-[#D6E8FF]"
                        }`}
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M9 18L15 12L9 6"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>

                {/* Grid с саммаризациями */}
                <div className="grid grid-cols-2 gap-[12px] max-h-[400px] overflow-y-auto custom-scroll">
                  {summarizations.map((item) => {
                  const periodData = formatPeriod(
                    item.period_start,
                    item.period_end
                  );
                  const isSelected = selectedBaseSummarization?.id === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onBaseSummarizationSelect(item)}
                      className={`text-left transition-colors rounded-[8px] flex gap-[20px] p-[10px] bg-white h-[150px] overflow-hidden ${
                        isSelected
                          ? "border border-[#0177FB]"
                          : "border border-[transparent] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      {/* Чекбокс слева */}
                      <div className="flex-shrink-0 pt-[2px] content-center">
                        <div
                          className={`w-[14px] h-[14px] rounded-[4px] border flex items-center bg-white justify-center transition-all ${
                            isSelected
                              ? "border-[#0177FB]"
                              : "border-[#CACACA]"
                          }`}
                        >
                          {isSelected && (
                            <div className="w-[10px] h-[10px] rounded-[2px] bg-[#0177FB] animate-fadeIn" />
                          )}
                        </div>
                      </div>

                      {/* Контент карточки */}
                      <div className="flex-1 flex flex-col min-w-0">
                        {/* Шапка */}
                        <div className="flex items-start justify-between pb-[8px] border-b border-[#EFF6FF]">
                          <span className="font-['Montserrat'] text-[14px] font-semibold text-[#415170] leading-[100%]">
                            {item.name}
                          </span>
                          <span className="font-['Montserrat'] text-[14px] font-semibold text-[#67758F] leading-[100%] flex-shrink-0 ml-[8px]">
                            {item.date}
                          </span>
                        </div>

                        {/* Бейджи */}
                        <div className="flex flex-wrap gap-[8px] py-[8px] border-b border-[#EFF6FF]">
                          <div className="flex items-center gap-[4px] rounded-[8px] bg-[#F3F7FF] px-[10px] py-[6px]">
                            <span className="font-['Montserrat'] text-[11px] text-[#67758F]">
                              Звонков:
                            </span>
                            <span className="font-['Montserrat'] text-[11px] font-semibold text-[#415170]">
                              {item.count}
                            </span>
                          </div>
                          <div className="flex items-center gap-[4px] rounded-[8px] bg-[#F3F7FF] px-[10px] py-[6px]">
                            <span className="font-['Montserrat'] text-[11px] text-[#67758F]">
                              {periodData.label}
                            </span>
                            <span className="font-['Montserrat'] text-[11px] font-semibold text-[#415170]">
                              {periodData.value}
                            </span>
                          </div>
                          {getStatusBadge(item.status)}
                        </div>

                        {/* Превью текста */}
                        <div className="pt-[8px]">
                          <MarkdownPreview content={item.text} maxLines={3} />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default Step1TemplateSelection;
