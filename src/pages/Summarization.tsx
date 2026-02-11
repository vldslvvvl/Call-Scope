import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import {
  getSummarizations,
  SummarizationStatus,
  SummarizationFilter,
} from "../services/summarizationService";
import MarkdownRenderer from "../components/summarization/MarkdownRenderer";
import MarkdownPreview from "../components/summarization/MarkdownPreview";
import CreateSummarizationModal from "../components/summarization/CreateSummarizationModal";
import { useAuth } from "../utils/AuthContext";
import { useAdminCompany } from "../utils/AdminCompanyContext";
import { logger } from "../utils/logger";
import plusPrimeIcon from "../assets/icons/plus-prime.svg";

interface SummarizationFilterItem {
  column: string;
  value: string;
}

// Функция для форматирования значения фильтра
const formatFilterValue = (value: string | string[]): string => {
  if (Array.isArray(value)) {
    return value.join(", ");
  }
  return value;
}

interface SummarizationItem {
  id: string;
  name: string;
  count: number;
  date: string; // Дата создания
  period_start: string; // Начало периода (ISO)
  period_end: string; // Конец периода (ISO)
  text: string;
  prompt: string;
  filters: SummarizationFilterItem[];
  status: SummarizationStatus;
  error_message: string | null;
  report_id: number; // ID отчета для перехода в таблицу
}

const SummarizationPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Получаем данные пользователя и контекст компании
  const { userData } = useAuth();
  const { selectedCompanyId: adminCompanyId, isAdminMode } = useAdminCompany();

  // Вычисляем эффективный companyId: для суперадминов из контекста, для остальных из userData
  const selectedCompanyId = isAdminMode
    ? adminCompanyId || undefined
    : userData?.company_id?.toString();

  const [activeMenu, setActiveMenu] = useState<string>("summarization");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [summarizations, setSummarizations] = useState<SummarizationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [limit] = useState(10);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const observerTarget = useRef<HTMLDivElement>(null);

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

  // Сброс страницы при смене компании
  useEffect(() => {
    setCurrentPage(1);
    setSummarizations([]);
  }, [selectedCompanyId]);

  // Загрузка саммаризаций с бэкенда
  useEffect(() => {
    const fetchSummarizations = async () => {
      try {
        if (currentPage === 1) {
          setLoading(true);
        } else {
          setLoadingMore(true);
        }
        setError(null);
        const offset = (currentPage - 1) * limit;
        const response = await getSummarizations(limit, offset, undefined, selectedCompanyId);

        // Преобразуем данные из API в формат для отображения
        const transformedData: SummarizationItem[] = response.items.map(
          (item) => ({
            id: String(item.id),
            name: item.name,
            count: item.tasks_count ?? 0,
            date: formatDate(item.created_at),
            period_start: item.period_start,
            period_end: item.period_end,
            text: item.summary_text,
            prompt: item.user_prompt,
            filters: (item.filters || []).map((filter: SummarizationFilter) => ({
              column: filter.short_name || `Колонка #${filter.mode_question_id}`,
              value: formatFilterValue(filter.value),
            })),
            status: item.status,
            error_message: item.error_message,
            report_id: item.report_id,
          })
        );

        // Для первой страницы - заменяем, для остальных - добавляем
        if (currentPage === 1) {
          setSummarizations(transformedData);
          setHasMore(transformedData.length < response.total_count);
        } else {
          const newTotal = summarizations.length + transformedData.length;
          setSummarizations(prev => [...prev, ...transformedData]);
          setHasMore(newTotal < response.total_count);
        }
      } catch (err) {
        logger.error("Ошибка при загрузке саммаризаций:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Не удалось загрузить саммаризации"
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    };

    fetchSummarizations();
  }, [currentPage, limit, selectedCompanyId]);

  useEffect(() => {
    setActiveMenu("summarization");
  }, [location.pathname]);

  // Автоматически выбираем первый элемент после загрузки данных
  useEffect(() => {
    if (!loading && summarizations.length > 0) {
      // Если ничего не выбрано или выбранный элемент не в текущем списке, выбираем первый
      const isSelectedInList = selectedId && summarizations.some(item => item.id === selectedId);
      if (!isSelectedInList) {
        setSelectedId(summarizations[0].id);
      }
    } else if (!loading && summarizations.length === 0) {
      setSelectedId(null);
    }
  }, [summarizations, loading, selectedId]);

  // IntersectionObserver для бесконечного скролла
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading && !loadingMore) {
          setCurrentPage(prev => prev + 1);
        }
      },
      { threshold: 0.1 }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [hasMore, loading, loadingMore]);

  const handleMenuChange = (menu: string) => {
    navigate(`/${menu}`);
  };

  const handleOpenCreateModal = () => {
    setIsCreateModalOpen(true);
  };

  const handleCloseCreateModal = () => {
    setIsCreateModalOpen(false);
  };

  const handleCreateSuccess = () => {
    // Перезагружаем список саммаризаций
    setCurrentPage(1);
    refetchSummarizations();
  };

  const selectedSummary =
    summarizations.find((item) => item.id === selectedId) || null;
  
  const refetchSummarizations = async () => {
    try {
      setLoading(true);
      setError(null);
      setSummarizations([]);
      const response = await getSummarizations(limit, 0, undefined, selectedCompanyId);

      const transformedData: SummarizationItem[] = response.items.map(
        (item) => ({
          id: String(item.id),
          name: item.name,
          count: item.tasks_count ?? 0,
          date: formatDate(item.created_at),
          period_start: item.period_start,
          period_end: item.period_end,
          text: item.summary_text,
          prompt: item.user_prompt,
          filters: (item.filters || []).map((filter: SummarizationFilter) => ({
            column: filter.short_name || `Колонка #${filter.mode_question_id}`,
            value: formatFilterValue(filter.value),
          })),
          status: item.status,
          error_message: item.error_message,
          report_id: item.report_id,
        })
      );

      setSummarizations(transformedData);
      setHasMore(transformedData.length < response.total_count);
    } catch (err) {
      logger.error("Ошибка при загрузке саммаризаций:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Не удалось загрузить саммаризации"
      );
    } finally {
      setLoading(false);
    }
  };

  // Функция для получения статус бейджа
  const getStatusBadge = (status: SummarizationStatus) => {
    switch (status) {
      case "completed":
        return null; // Не показываем бейдж для завершенных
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

  return (
    <>
      <div className="flex h-screen w-full overflow-hidden bg-[#f9f9f9]">
        <Sidebar activeMenu={activeMenu} onMenuChange={handleMenuChange} />
        <main className="flex h-screen flex-1 flex-col bg-[#f9f9f9] mt-[10px]">
        {/* Шапка (унифицирована с Reports) */}
        <div className="bg-white rounded-[10px] px-[16px] flex items-center justify-between mb-[10px] mx-[10px] h-[44px]">
          <div className="flex items-center gap-[20px]">
            <span className="font-['Montserrat'] font-semibold text-[16px] leading-[100%] text-[#415170]">
              Саммаризации
            </span>
          </div>
          <button
            onClick={handleOpenCreateModal}
            className="bg-[#0177FB] text-white h-[34px] px-[14px] rounded-[8px] text-[12px] flex items-center gap-[8px] font-['Montserrat'] font-semibold transition-colors hover:bg-[#0159C7]"
          >
            <img src={plusPrimeIcon} alt="" className="w-[20px] h-[20px] brightness-0 invert" />
            Создать саммаризацию
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden px-[10px] pb-[10px]">
          <section className="mr-[10px] flex flex-1 flex-col overflow-hidden rounded-[12px] bg-white">
            {loading ? (
              <div className="flex flex-1 items-center justify-center">
                <p className="font-['Montserrat'] text-[14px] text-[#94A3B8]">
                  Загрузка...
                </p>
              </div>
            ) : error ? (
              <div className="flex flex-1 items-center justify-center">
                <div className="flex flex-col items-center gap-[10px]">
                  <p className="font-['Montserrat'] text-[14px] font-medium text-[#FF3B30]">
                    Ошибка загрузки
                  </p>
                  <p className="font-['Montserrat'] text-[12px] text-[#94A3B8]">
                    {error}
                  </p>
                </div>
              </div>
            ) : selectedSummary ? (
              <>
                <header className="border-b border-[#EFF6FF]">
                  <div className="flex flex-col">
                     <div className="flex items-center justify-between border-b border-[#EFF6FF] px-[10px] py-[8px]">
                      <p className="font-['Montserrat'] text-[14px] font-semibold text-[#415170] leading-[100%]">
                      {selectedSummary.name}
                      </p>
                      </div>
                    <div className="flex flex-wrap items-start gap-[10px] px-[10px] py-[10px]">
                      <div className="flex-1">
                        <BadgesRow
                          count={selectedSummary.count}
                          periodStart={selectedSummary.period_start}
                          periodEnd={selectedSummary.period_end}
                          filters={selectedSummary.filters}
                          status={selectedSummary.status}
                        />
                      </div>
                      {selectedSummary.status === "completed" && (
                      <div className="ml-auto">
                        <button
                          type="button"
                          onClick={() => {
                            // Переходим на страницу отчета с параметром summarization
                            navigate(`/reports/${selectedSummary.report_id}?summarization=${selectedSummary.id}`);
                          }}
                          className="h-[30px] rounded-[8px] px-[10px] font-['Montserrat'] text-[12px] font-semibold text-[#0177FB] transition-colors hover:bg-[#EEF4FF]"
                        >
                          В таблицу
                        </button>
                      </div>
                      )}
                    </div>
                  </div>
                </header>

                <div className="custom-scroll flex-1 overflow-y-auto px-[10px] py-[10px]">
                  <article className="flex flex-col gap-[10px]">
                    {selectedSummary.status === "completed" && (
                      <MarkdownRenderer content={selectedSummary.text} />
                    )}
                    {selectedSummary.status === "in_progress" && (
                      <div className="flex flex-col items-center gap-[10px] py-[40px]">
                        <p className="font-['Montserrat'] text-[14px] font-medium text-[#FF9500]">
                          Саммаризация в процессе
                        </p>
                        <p className="font-['Montserrat'] text-[12px] text-[#94A3B8]">
                          Пожалуйста, подождите...
                        </p>
                      </div>
                    )}
                    {selectedSummary.status === "error" && (
                      <div className="flex flex-col items-center gap-[10px] py-[40px]">
                        <p className="font-['Montserrat'] text-[14px] font-medium text-[#FF3B30]">
                          Ошибка при создании саммаризации
                        </p>
                        {selectedSummary.error_message && (
                          <p className="font-['Montserrat'] text-[12px] text-[#94A3B8] text-center max-w-[500px]">
                            {selectedSummary.error_message}
                          </p>
                        )}
                      </div>
                    )}
                  </article>
                </div>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center">
                <p className="font-['Montserrat'] text-[14px] text-[#94A3B8]">
                  Выберите саммаризацию из списка справа
                </p>
              </div>
            )}
          </section>

          <section className="flex w-[400px] flex-col overflow-visible rounded-[12px] bg-white">
            <div className="flex-1 flex flex-col min-h-0">
              <div className="custom-scroll flex-1 overflow-y-auto bg-[#f9f9f9] pb-[10px]">
                {loading ? (
                  <div className="flex items-center justify-center py-[40px]">
                    <p className="font-['Montserrat'] text-[14px] text-[#94A3B8]">
                      Загрузка...
                    </p>
                  </div>
                ) : error ? (
                  <div className="flex items-center justify-center py-[40px]">
                    <p className="font-['Montserrat'] text-[12px] text-[#FF3B30]">
                      Ошибка загрузки
                    </p>
                  </div>
                ) : summarizations.length === 0 ? (
                  <div className="flex items-center justify-center py-[40px]">
                    <p className="font-['Montserrat'] text-[12px] text-[#94A3B8]">
                      Нет саммаризаций
                    </p>
                  </div>
                ) : (
                  <>
                    <ul className="flex flex-col gap-[8px] px-[10px]">
                      {summarizations.map((item) => {
                        const isActive = item.id === selectedId;
                          const periodData = formatPeriod(item.period_start, item.period_end);
                        return (
                          <li
                            key={item.id}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedId(item.id)}
                              className={`w-full text-left transition-colors bg-[white] rounded-[8px] shadow-sm ${
                                isActive
                                  ? "border border-[#0177FB]"
                                  : "border border-[transparent] hover:bg-[#F8FAFC]"
                              }`}
                            >
                              <div className="flex flex-col">
                                <div className="flex items-start justify-between px-[10px] py-[8px] border-b border-[#EFF6FF]">
                                  <span className="font-['Montserrat'] text-[14px] font-semibold text-[#415170] leading-[100%]">
                                    {item.name}
                                  </span>
                                  <span className="font-['Montserrat'] text-[14px] font-semibold text-[#67758F] leading-[100%]">
                                    {item.date}
                                  </span>
                                </div>
                                <div className="flex flex-wrap gap-[8px] mx-[10px] py-[8px] border-b border-[#EFF6FF]">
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
                                  {item.status === "completed" && (
                                  <div className="m-[10px]">
                                    <MarkdownPreview content={item.text} maxLines={5} />
                                  </div>
                                  )}
                                  {item.status === "in_progress" && (
                                    <p className="font-['Montserrat'] text-[12px] text-[#FF9500] m-[10px]">
                                      Обработка...
                                    </p>
                                  )}
                                  {item.status === "error" && (
                                    <p className="font-['Montserrat'] text-[12px] text-[#FF3B30] m-[10px]">
                                      Произошла ошибка
                                    </p>
                                  )}
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>

                    {/* Триггер для бесконечного скролла */}
                    {hasMore && (
                      <div ref={observerTarget} className="flex items-center justify-center py-[20px] px-[10px]">
                        {loadingMore && (
                          <div className="flex items-center gap-[8px]">
                            <div className="h-[20px] w-[20px] animate-spin rounded-full border-2 border-[#0177FB] border-t-transparent"></div>
                            <p className="font-['Montserrat'] text-[12px] text-[#94A3B8]">
                              Загрузка...
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>

    {/* Модальное окно создания саммаризации */}
    <CreateSummarizationModal
      isOpen={isCreateModalOpen}
      onClose={handleCloseCreateModal}
      onSuccess={handleCreateSuccess}
    />
    </>
  );
};

interface BadgesRowProps {
  count: number;
  periodStart: string;
  periodEnd: string;
  filters: SummarizationFilterItem[];
  status: SummarizationStatus;
}

const BadgesRow: React.FC<BadgesRowProps> = ({
  count,
  periodStart,
  periodEnd,
  filters,
  status,
}) => {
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
    start: string,
    end: string
  ): { label: string; value: string } => {
    try {
      const startDate = new Date(start);
      const endDate = new Date(end);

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

  const periodData = formatPeriod(periodStart, periodEnd);
  const [expanded, setExpanded] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [hiddenCount, setHiddenCount] = useState(0);
  const [firstRowFilterCount, setFirstRowFilterCount] = useState(filters.length);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const children = Array.from(container.children) as HTMLElement[];
    const baseBadges = 2;

    requestAnimationFrame(() => {
      if (!container.isConnected) return;

      if (filters.length === 0 || children.length <= baseBadges) {
        setFirstRowFilterCount(filters.length);
        setHiddenCount(0);
        setHasOverflow(false);
        return;
      }

      const firstFilterIndex = baseBadges;
      const firstFilterTop = children[firstFilterIndex]?.offsetTop ?? 0;
      let firstRowCount = 0;

      for (let i = firstFilterIndex; i < children.length; i++) {
        const child = children[i];
        if (Math.abs(child.offsetTop - firstFilterTop) < 2) {
          firstRowCount += 1;
        } else {
          break;
        }
      }

      const hidden = Math.max(filters.length - firstRowCount, 0);
      setFirstRowFilterCount(firstRowCount);
      setHiddenCount(hidden);
      setHasOverflow(hidden > 0);
    });
  }, [filters]);

  const collapsedFilters = filters.slice(0, firstRowFilterCount);
  const visibleFilters = expanded || !hasOverflow ? filters : collapsedFilters;

  // Функция для получения статус бейджа в шапке
  const getStatusBadge = () => {
    switch (status) {
      case "in_progress":
        return (
          <div className="flex items-center gap-[4px] rounded-[8px] bg-[#FFF4E5] px-[10px] py-[9px] h-[30px]">
            <span className="font-['Montserrat'] text-[12px] font-semibold text-[#FF9500] leading-[100%]">
              В процессе
            </span>
          </div>
        );
      case "error":
        return (
          <div className="flex items-center gap-[4px] rounded-[8px] bg-[#FFE5E5] px-[10px] py-[9px] h-[30px]">
            <span className="font-['Montserrat'] text-[12px] font-semibold text-[#FF3B30] leading-[100%]">
              Ошибка
            </span>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col gap-[6px]">
      <div
        ref={containerRef}
        className={`flex flex-wrap gap-[10px] ${
          expanded ? "" : "max-h-[38px] overflow-hidden"
        }`}
      >
        <div className="flex items-center gap-[4px] rounded-[8px] bg-[#F3F7FF] px-[10px] py-[9px]">
          <span className="font-['Montserrat'] text-[12px] text-[#67758F] leading-[100%] font-medium">
            Звонков:
          </span>
          <span className="font-['Montserrat'] text-[12px] font-medium text-[#415170] leading-[100%]">
            {count}
          </span>
        </div>
        <div className="flex items-center gap-[4px] rounded-[8px] bg-[#F3F7FF] px-[10px] py-[9px]">
          <span className="font-['Montserrat'] text-[12px] text-[#67758F] leading-[100%] font-medium">
            {periodData.label}
          </span>
          <span className="font-['Montserrat'] text-[12px] font-medium text-[#415170] leading-[100%]">
            {periodData.value}
          </span>
        </div>
        {getStatusBadge()}
        {visibleFilters.map((filter, index) => (
          <div
            key={`${filter.column}-${index}`}
            className="flex items-center gap-[4px] rounded-[8px] bg-[#F3F7FF] px-[10px] py-[9px] h-[30px]"
          >
            <span className="font-['Montserrat'] text-[12px] text-[#67758F] leading-[100%] font-medium">
              {filter.column}:
            </span>
            <span className="font-['Montserrat'] text-[12px] font-medium text-[#415170] leading-[100%]">
              {filter.value}
            </span>
          </div>
        ))}
        {hasOverflow && !expanded && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="h-[30px] flex items-center gap-[6px] rounded-[8px] bg-[#F6F6F6] px-[10px] py-[6px] font-['Montserrat'] text-[11px] font-semibold text-[#0177FB] transition-colors hover:bg-[#E2EDFF]"
          >
            Ещё {hiddenCount}
            <svg
              className="h-[12px] w-[12px] rotate-0 transition-transform"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M6 9L12 15L18 9"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </div>
      {hasOverflow && expanded && (
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="flex w-fit items-center gap-[6px] rounded-[8px] bg-[#EEF4FF] px-[10px] py-[6px] font-['Montserrat'] text-[11px] font-semibold text-[#2B5CE6] transition-colors hover:bg-[#E2EDFF]"
        >
          Свернуть
          <svg
            className="h-[12px] w-[12px] rotate-180 transition-transform"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M6 9L12 15L18 9"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}
    </div>
  );
};

export default SummarizationPage;

