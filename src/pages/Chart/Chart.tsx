import React, { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import ChartHeader from "../../components/chart/ChartHeader";
import DateTabSelector from "../../components/chart/DateTabSelector";
import StepModeSelector from "../../components/chart/StepModeSelector";
import ChartExample from "../../components/chart/ChartExample";
import { CreateChartModalNew } from "../../components/CreateChartModalNew";
import { CompanySection } from "../../components/company";
import { useAuth } from "../../utils/AuthContext";
// import ReportSelector from "../../components/ReportSelector"; // Больше не нужен
import { getFromApi } from "../../services/apiClient";
import Toast from "../../components/ui/Toast";
import { logger } from "../../utils/logger";

// Добавляем интерфейс для графика
interface ChartItem {
  id: number;
  created: string;
  name: string;
  report_id: number;
  report_name?: string;
  order: number;
}

// Интерфейс для отчета
interface ReportItem {
  id: number;
  name: string;
  description?: string;
  created?: string;
  type?: string;
  integration?: {
    id: number;
    service_name: "bitrix24" | "amocrm" | "beeline" | "sipuni" | "mango" | "zoom" | "onlinepbx" | "telegram" | "custom";
  };
}

// Интерфейс для вопросов
interface ModeQuestion {
  id: number;
  report_id: number;
  short_name: string;
  question_text: string;
  context: string;
  answer_format?:
    | "answer_variant"
    | "percentage"
    | "number"
    | "число"
    | "text"
    | "rating"
    | "numbered_list"
    | "unordered_list"
    | null
    | undefined;
  answer_options?: string | null;
  column_index: number;
  variant_colors?: string | null;
  is_active: boolean;
  created: string;
  updated_at: string;
  data?: string | null;
}



// Компонент кнопки пагинации
const PaginationButton = ({
  children,
  active = false,
  disabled = false,
  onClick,
}: {
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) => {
  const bgColor = active
    ? "bg-[#0177FB] text-white"
    : "bg-[#EFF6FF] text-[#415170]";
  const disabledClass = disabled
    ? "opacity-50 cursor-not-allowed"
    : "cursor-pointer";

  return (
    <button
      onClick={onClick}
      className={`h-[26px] min-w-[26px] flex items-center justify-center rounded-md mx-1 ${bgColor} ${disabledClass} font-medium text-[14px]`}
      disabled={disabled}
    >
      {children}
    </button>
  );
};

// Определяем встроенные стили для гарантии отображения
const styles = {
  container: {
    display: "flex",
    height: "100vh",
    width: "100%",
    overflow: "hidden",
    backgroundColor: "#f9f9f9",
  },
  content: {
    flex: 1,
    overflow: "auto",
    backgroundColor: "#f9f9f9",
    paddingLeft: "0",
  },
};


const Chart: React.FC = () => {
  // Получаем данные пользователя из контекста авторизации
  const { userData } = useAuth();
  
  const [selectedDateTab, setSelectedDateTab] = useState<string>("month");
  const [dateRange, setDateRange] = useState<{fromDate: string, toDate: string}>({
    fromDate: "",
    toDate: ""
  });
  const [stepMode, setStepMode] = useState<'days' | 'weeks' | 'months'>('days');
  const [activeMenu, setActiveMenu] = useState("chart");
  const [isCreateChartModalOpen, setIsCreateChartModalOpen] = useState(false);
  const [editingChartId, setEditingChartId] = useState<number | null>(null);
  const [charts, setCharts] = useState<ChartItem[]>([]);
  const [isLoadingCharts, setIsLoadingCharts] = useState(false);
  const [chartsError, setChartsError] = useState<string | null>(null);
  const [chartsData, setChartsData] = useState<{[chartId: number]: any}>({});
  const [isLoadingChartsData, setIsLoadingChartsData] = useState<{[chartId: number]: boolean}>({});
  const [chartsDataError, setChartsDataError] = useState<{[chartId: number]: string}>({});
  const [modeQuestions, setModeQuestions] = useState<ModeQuestion[]>([]);
  const [, setIsLoadingModeQuestions] = useState<boolean>(false);
  const [, setModeQuestionsError] = useState<string | null>(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(() => {
    // Инициализируем selectedCompanyId сразу из userData, если он доступен
    if (userData?.company_id) {
      return userData.company_id.toString();
    }
    return "";
  });
  // Состояние для хранения данных текущей компании (для отображения в дропдауне)
  const [currentCompanyData, setCurrentCompanyData] = useState<{
    id: number;
    name: string;
    seconds_balance: number;
  } | null>(null);
  // Состояния для пагинации графиков
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [limit] = useState(10);
  const [selectedReportIds, setSelectedReportIds] = useState<number[]>([]);
  // Убираем состояние isReportSelectorOpen - теперь управляется внутри ChartHeader
  const [selectedReportName, setSelectedReportName] = useState<string>("Выберите отчеты");
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [hasNoReports, setHasNoReports] = useState<boolean>(false);
  const [userReports, setUserReports] = useState<ReportItem[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState<boolean>(false);
  const [reportsLoaded, setReportsLoaded] = useState<boolean>(false);
  // Состояние для сохранения позиции скролла при удалении графика
  const [savedScrollPosition, setSavedScrollPosition] = useState<number | null>(null);
  const [shouldRestoreScroll, setShouldRestoreScroll] = useState<boolean>(false);
  // Состояния для Toast уведомлений
  const [toastMessage, setToastMessage] = useState<string>("");
  const [toastVisible, setToastVisible] = useState<boolean>(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Обновляем активное меню при изменении пути
  useEffect(() => {
    const path = location.pathname.split("/")[1];
    setActiveMenu(path || "chart");
  }, [location]);

  // Очищаем графики при смене компании
  useEffect(() => {
    if (!selectedCompanyId) {
      setCharts([]);
      setChartsError(null);
      setIsLoadingCharts(false);
    }
  }, [selectedCompanyId]);

  // Автоматическая выборка компании по company_id из userData
  useEffect(() => {
    // Автоматически выбираем компанию только если еще не выбрана
    if (userData && !selectedCompanyId && userData.company_id) {
      const companyId = userData.company_id.toString();
      setSelectedCompanyId(companyId);
    }
  }, [userData, selectedCompanyId]);

  // Сброс выбранных отчетов при смене компании
  useEffect(() => {
    if (selectedReportIds.length > 0) {
      setSelectedReportIds([]);
      setSelectedReportName("Выберите отчеты");
      // Очищаем графики при смене компании
      setCharts([]);
      setChartsError(null);
      setIsLoadingCharts(false);

      // Очищаем URL параметр report при смене компании
      const newSearchParams = new URLSearchParams(searchParams);
      newSearchParams.delete('report');
      navigate(`?${newSearchParams.toString()}`, { replace: true });
    }

    // Сбрасываем состояния ошибок и пустых результатов при смене компании
    setReportsError(null);
    setHasNoReports(false);
    setReportsLoaded(false);
  }, [selectedCompanyId]);



  const handleDateTabSelect = (tab: string) => {
    setSelectedDateTab(tab);
  };

  const handleDateRangeChange = useCallback((fromDate: string, toDate: string) => {
    setDateRange({ fromDate, toDate });

    // Сбрасываем stepMode на 'days' при изменении диапазона, если диапазон стал меньше месяца
    const daysDiff = calculateDaysDifference(fromDate, toDate);
    if (daysDiff < 30) {
      setStepMode('days');
    }
  }, []);

  // Функция для вычисления разницы в днях между двумя датами
  const calculateDaysDifference = useCallback((fromDate: string, toDate: string): number => {
    if (!fromDate || !toDate) return 0;
    const from = new Date(fromDate);
    const to = new Date(toDate);
    const diffTime = Math.abs(to.getTime() - from.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // +1 чтобы включить оба дня
  }, []);

  // Функция для определения доступных опций шага на основе диапазона
  const getAvailableStepOptions = useCallback((): Array<'days' | 'weeks' | 'months'> => {
    if (!dateRange.fromDate || !dateRange.toDate) return ['days'];
    
    const daysDiff = calculateDaysDifference(dateRange.fromDate, dateRange.toDate);
    
    if (daysDiff < 30) {
      // Меньше месяца - только дни
      return ['days'];
    } else if (daysDiff < 60) {
      // От 1 до 2 месяцев - дни и недели
      return ['days', 'weeks'];
    } else {
      // 2+ месяца - дни, недели и месяцы
      return ['days', 'weeks', 'months'];
    }
  }, [dateRange.fromDate, dateRange.toDate, calculateDaysDifference]);

  // Функция для определения, нужно ли показывать дропдаун шага
  const shouldShowStepDropdown = useCallback((): boolean => {
    if (!dateRange.fromDate || !dateRange.toDate) return false;
    
    const daysDiff = calculateDaysDifference(dateRange.fromDate, dateRange.toDate);
    // Показываем дропдаун только если диапазон >= 1 месяца
    return daysDiff >= 30;
  }, [dateRange.fromDate, dateRange.toDate, calculateDaysDifference]);

  const handleStepModeChange = useCallback((mode: 'days' | 'weeks' | 'months') => {
    setStepMode(mode);
  }, []);

  const handleAddChart = () => {
    setIsCreateChartModalOpen(true);
  };

  const handleCloseCreateChartModal = () => {
    setIsCreateChartModalOpen(false);
    setEditingChartId(null);
  };

  const handleEditChart = (chartId: number) => {
    setEditingChartId(chartId);
    setIsCreateChartModalOpen(true);
  };

  const handleChartCreated = (_chartId: number) => {
    // Показываем соответствующее сообщение
    setToastMessage(editingChartId ? "График обновлён" : "График создан");
    setToastVisible(true);

    // Перезагружаем графики
    if (selectedReportIds.length > 0) {
      fetchChartsForReports(selectedReportIds, 1);
    } else if (selectedCompanyId) {
      fetchAllChartsForCompany(selectedCompanyId, 1);
    }
  };

  const handleChartsReordered = useCallback((reorderedCharts: ChartItem[]) => {
    // Обновляем состояние графиков с новым порядком
    setCharts(reorderedCharts);
    // Устанавливаем флаг, что графики были переупорядочены
    setIsChartsReordered(true);
  }, []);


  // Функция для загрузки графиков выбранных отчетов
  const fetchChartsForReports = useCallback(async (reportIds: number[], page: number = 1) => {
    setIsLoadingCharts(true);
    setChartsError(null);

    try {
      const offset = (page - 1) * limit;
      const reportIdsParam = reportIds.join(',');
      const responseData = await getFromApi<{ items?: ChartItem[]; total_count?: number }>(
        `/charts?report_ids=${reportIdsParam}&limit=${limit}&offset=${offset}`
      );
      const chartsData: ChartItem[] = responseData.items || [];
      // Сортируем графики по порядку
      const sortedCharts = chartsData.sort((a, b) => (a.order || 0) - (b.order || 0));
      setCharts(sortedCharts);
      setTotalCount(responseData.total_count || 0);
      setCurrentPage(page);
      setChartsError(null);
    } catch (err) {
      logger.error("Ошибка при загрузке графиков:", err);

      let errorMessage = "Произошла ошибка при получении графиков";
      if (err instanceof Error) {
        if (err.message.includes("Ошибка авторизации")) {
          errorMessage = err.message;
        } else if (err.message.includes("ошибка на сервере")) {
          errorMessage = err.message;
        } else if (
          err.message.includes("Failed to fetch") ||
          err.message.includes("NetworkError")
        ) {
          errorMessage =
            "Ошибка соединения с сервером. Проверьте подключение к интернету";
        } else {
          errorMessage = err.message;
        }
      }

      setChartsError(errorMessage);
      setCharts([]);
      setTotalCount(0);
    } finally {
      setIsLoadingCharts(false);
    }
  }, [limit]);

  // Функция для загрузки всех графиков компании
  const fetchAllChartsForCompany = useCallback(async (companyId: string, page: number = 1) => {
    setIsLoadingCharts(true);
    setChartsError(null);

    try {
      const offset = (page - 1) * limit;
      const responseData = await getFromApi<{ items?: ChartItem[]; total_count?: number }>(
        `/charts?company_id=${companyId}&limit=${limit}&offset=${offset}`
      );
      const chartsData: ChartItem[] = responseData.items || [];
      // Сортируем графики по порядку
      const sortedCharts = chartsData.sort((a, b) => (a.order || 0) - (b.order || 0));
      setCharts(sortedCharts);
      setTotalCount(responseData.total_count || 0);
      setCurrentPage(page);
      setChartsError(null);
    } catch (err) {
      logger.error("Ошибка при загрузке всех графиков компании:", err);

      let errorMessage = "Произошла ошибка при получении графиков";
      if (err instanceof Error) {
        if (err.message.includes("Ошибка авторизации")) {
          errorMessage = err.message;
        } else if (err.message.includes("ошибка на сервере")) {
          errorMessage = err.message;
        } else if (
          err.message.includes("Failed to fetch") ||
          err.message.includes("NetworkError")
        ) {
          errorMessage =
            "Ошибка соединения с сервером. Проверьте подключение к интернету";
        } else {
          errorMessage = err.message;
        }
      }

      setChartsError(errorMessage);
      setCharts([]);
      setTotalCount(0);
    } finally {
      setIsLoadingCharts(false);
    }
  }, [limit]);

  // Обработчик удаления графика с сохранением позиции скролла
  const handleChartDeleted = useCallback(() => {
    // Сохраняем текущую позицию скролла в состоянии
    const scrollPosition = window.scrollY || document.documentElement.scrollTop;
    setSavedScrollPosition(scrollPosition);
    setShouldRestoreScroll(true);
    
    // Перезагружаем графики после успешного удаления
    if (selectedReportIds.length > 0) {
      fetchChartsForReports(selectedReportIds, currentPage);
    } else if (selectedCompanyId) {
      fetchAllChartsForCompany(selectedCompanyId, currentPage);
    }
  }, [selectedReportIds, selectedCompanyId, currentPage, fetchChartsForReports, fetchAllChartsForCompany]);

  // Автоматическая загрузка всех графиков компании при выборе компании (если не выбран конкретный отчет)
  useEffect(() => {
    if (selectedCompanyId && selectedReportIds.length === 0 && userReports.length > 0 && reportsLoaded && !reportsError && !hasNoReports) {
      setSelectedReportName("Все отчеты");
      fetchAllChartsForCompany(selectedCompanyId, 1);
    }
  }, [selectedCompanyId, selectedReportIds.length, userReports.length, reportsLoaded, reportsError, hasNoReports, fetchAllChartsForCompany]);

  const handleMenuChange = (menu: string) => {
    setActiveMenu(menu);
  };

  // Обработчик изменения компании
  const handleCompanyChange = useCallback((value: string, companyData?: any) => {
    setSelectedCompanyId(value);

    // Обновляем данные текущей компании при выборе из дропдауна
    if (companyData) {
      setCurrentCompanyData(companyData);
    } else {
      // Если компания выбрана из дропдауна, но данных нет, сбрасываем
      setCurrentCompanyData(null);
    }

    // TODO: Здесь можно добавить логику для перезагрузки графиков с учетом выбранной компании
  }, []);

  // Обработчики пагинации
  const handlePageChange = useCallback((page: number) => {
    if (selectedReportIds.length > 0) {
      // Загружаем графики для выбранных отчетов
      fetchChartsForReports(selectedReportIds, page);
    } else if (selectedCompanyId) {
      // Загружаем все графики компании
      fetchAllChartsForCompany(selectedCompanyId, page);
    }
  }, [selectedReportIds, selectedCompanyId, fetchChartsForReports, fetchAllChartsForCompany]);

  const handlePreviousPage = useCallback(() => {
    if (currentPage > 1) {
      handlePageChange(currentPage - 1);
    }
  }, [currentPage, handlePageChange]);

  const handleNextPage = useCallback(() => {
    const totalPages = Math.ceil(totalCount / limit);
    if (currentPage < totalPages) {
      handlePageChange(currentPage + 1);
    }
  }, [currentPage, totalCount, limit, handlePageChange]);

  // Обработчик выбора отчетов
  const handleReportSelect = useCallback((reportIds: number[]) => {
    setSelectedReportIds(reportIds);

    if (reportIds.length === 0) {
      // Не выбрано ни одного отчета
      setSelectedReportName("Выберите отчеты");

      // Удаляем параметр report из URL
      const newSearchParams = new URLSearchParams(searchParams);
      newSearchParams.delete('report');
      navigate(`?${newSearchParams.toString()}`, { replace: true });

      // Сбрасываем пагинацию
      setCurrentPage(1);

      // Загружаем все графики компании
      if (selectedCompanyId) {
        fetchAllChartsForCompany(selectedCompanyId, 1);
      }
    } else if (reportIds.length === userReports.length) {
      // Выбраны все отчеты
      setSelectedReportName(`Все отчеты (${reportIds.length})`);

      // Удаляем параметр report из URL
      const newSearchParams = new URLSearchParams(searchParams);
      newSearchParams.delete('report');
      navigate(`?${newSearchParams.toString()}`, { replace: true });

      // Сбрасываем пагинацию
      setCurrentPage(1);

      // Загружаем все графики компании
      if (selectedCompanyId) {
        fetchAllChartsForCompany(selectedCompanyId, 1);
      }
    } else {
      // Выбраны конкретные отчеты
      setSelectedReportName(`Выбрано отчетов: ${reportIds.length}`);

      // Обновляем URL с параметром report (берем первый отчет для совместимости)
      const newSearchParams = new URLSearchParams(searchParams);
      newSearchParams.set('report', reportIds[0].toString());
      navigate(`?${newSearchParams.toString()}`, { replace: true });

      // Сбрасываем пагинацию при выборе новых отчетов
      setCurrentPage(1);

      // Загружаем графики для выбранных отчетов
      fetchChartsForReports(reportIds, 1);
    }
  }, [fetchChartsForReports, fetchAllChartsForCompany, navigate, searchParams, selectedCompanyId, userReports]);

  // Обработчик выбора "Все отчеты" (company_id запрос)
  const handleSelectAllReports = useCallback(() => {
    // Снимаем все галочки с отчетов
    setSelectedReportIds([]);
    setSelectedReportName("Все отчеты");

    // Удаляем параметр report из URL
    const newSearchParams = new URLSearchParams(searchParams);
    newSearchParams.delete('report');
    navigate(`?${newSearchParams.toString()}`, { replace: true });

    // Сбрасываем пагинацию
    setCurrentPage(1);

    // Загружаем все графики компании с company_id
    if (selectedCompanyId) {
      fetchAllChartsForCompany(selectedCompanyId, 1);
    }
  }, [navigate, searchParams, selectedCompanyId, fetchAllChartsForCompany]);

  // Обработчики ошибок и пустых результатов теперь встроены в fetchUserReports

  // Функция для получения данных графика
  const fetchChartData = useCallback(async (chartId: number, fromDate: string, toDate: string) => {
    if (!fromDate || !toDate) {
      logger.warn("[Chart] Не указаны даты для загрузки данных графика:", chartId);
      return;
    }

    setIsLoadingChartsData(prev => ({ ...prev, [chartId]: true }));
    setChartsDataError(prev => ({ ...prev, [chartId]: "" }));

    try {
      const responseData = await getFromApi<any>(
        `/charts/${chartId}/data?from_date=${fromDate}&to_date=${toDate}`
      );
      const chartData = {
        ...responseData,
        parameters: responseData.parameters || []
      };

      setChartsData(prev => ({ ...prev, [chartId]: chartData }));
      setChartsDataError(prev => ({ ...prev, [chartId]: "" }));
    } catch (err) {
      logger.error("Ошибка при загрузке данных графика:", chartId, err);

      let errorMessage = "Произошла ошибка при получении данных графика";
      if (err instanceof Error) {
        if (err.message.includes("Ошибка авторизации")) {
          errorMessage = err.message;
        } else if (err.message.includes("ошибка на сервере")) {
          errorMessage = err.message;
        } else if (
          err.message.includes("Failed to fetch") ||
          err.message.includes("NetworkError")
        ) {
          errorMessage =
            "Ошибка соединения с сервером. Проверьте подключение к интернету";
        } else {
          errorMessage = err.message;
        }
      }

      setChartsDataError(prev => ({ ...prev, [chartId]: errorMessage }));
    } finally {
      setIsLoadingChartsData(prev => ({ ...prev, [chartId]: false }));
    }
  }, []);

  // Функция для загрузки mode_questions для отчетов (поддерживает массив ID)
  const fetchModeQuestions = useCallback(async (reportIds: number[]) => {
    if (reportIds.length === 0) {
      return;
    }

    setIsLoadingModeQuestions(true);
    setModeQuestionsError(null);

    try {
      const reportIdsParam = reportIds.join(',');
      const responseData = await getFromApi<{ items?: ModeQuestion[] }>(
        `/mode_questions?report_ids=${reportIdsParam}&answer_types=integer,percent,multiple_choice&limit=100&offset=0`
      );
      const questionsData: ModeQuestion[] = responseData.items || [];

      setModeQuestions(questionsData);
      setModeQuestionsError(null);
    } catch (err) {
      logger.error("Ошибка при загрузке mode_questions:", err);

      let errorMessage = "Произошла ошибка при получении mode_questions";
      if (err instanceof Error) {
        if (err.message.includes("Ошибка авторизации")) {
          errorMessage = err.message;
        } else if (err.message.includes("ошибка на сервере")) {
          errorMessage = err.message;
        } else if (
          err.message.includes("Failed to fetch") ||
          err.message.includes("NetworkError")
        ) {
          errorMessage =
            "Ошибка соединения с сервером. Проверьте подключение к интернету";
        } else {
          errorMessage = err.message;
        }
      }

      setModeQuestionsError(errorMessage);
      setModeQuestions([]);
    } finally {
      setIsLoadingModeQuestions(false);
    }
  }, []);

  // Функция для получения информации об отчете по ID
  const fetchReportInfo = useCallback(async (reportId: number) => {
    try {
      return await getFromApi<{ integration_id?: number }>(`/reports/${reportId}`);
    } catch (err) {
      logger.error("Ошибка при получении информации об отчете:", err);
      throw err;
    }
  }, []);

  // Функция для получения данных интеграции по ID
  const fetchIntegrationInfo = useCallback(async (integrationId: number) => {
    try {
      return await getFromApi<{ company_id?: number }>(`/integrations/${integrationId}`);
    } catch (err) {
      logger.error("Ошибка при получении информации об интеграции:", err);
      throw err;
    }
  }, []);

  // Функция для получения данных компании по ID
  const fetchCompanyInfo = useCallback(async (companyId: number) => {
    try {
      return await getFromApi<{ id: number; name?: string; seconds_balance?: number }>(`/companies/${companyId}`);
    } catch (err) {
      logger.error("Ошибка при получении информации о компании:", err);
      throw err;
    }
  }, []);

  // Функция для загрузки отчетов
  const fetchUserReports = useCallback(async (companyId: string) => {
    if (!userData || !companyId) {
      return;
    }

    setIsLoadingReports(true);
    setReportsError(null);
    setHasNoReports(false);
    setReportsLoaded(false);

    try {
      const data = await getFromApi<{ items?: ReportItem[]; reports?: ReportItem[] }>(
        `/reports?limit=100&offset=0&company_id=${companyId}`
      );

      // Проверяем новый формат (items) и старый формат (reports) для обратной совместимости
      const reportsList: ReportItem[] = data.items && Array.isArray(data.items)
        ? data.items
        : data.reports && Array.isArray(data.reports)
        ? data.reports
        : [];

      // Обрабатываем данные и определяем тип интеграции
      const processedReports = reportsList.map((report) => {
        let reportType:
          | "bitrix24"
          | "amocrm"
          | "beeline"
          | "sipuni"
          | "onlinepbx"
          | "telegram"
          | "mango"
          | "zoom"
          | "custom"
          | undefined;

        // Берем service_name из поля integration в ответе API
        if (report.integration && report.integration.service_name) {
          reportType = report.integration.service_name;
        }

        // Если тип не определен, используем custom как fallback
        if (!reportType) {
          reportType = "custom";
        }

        return {
          ...report,
          type: reportType,
        };
      });

      setUserReports(processedReports);
      setReportsError(null);
      
      // Проверяем, есть ли отчеты
      if (processedReports.length === 0) {
        setHasNoReports(true);
      }
      
      // Отмечаем, что загрузка завершена
      setReportsLoaded(true);
    } catch (err) {
      logger.error("Ошибка при загрузке отчетов:", err);

      let errorMessage = "Произошла ошибка при получении отчетов";
      if (err instanceof Error) {
        if (err.message.includes("Ошибка авторизации")) {
          errorMessage = err.message;
        } else if (err.message.includes("ошибка на сервере")) {
          errorMessage = err.message;
        } else if (
          err.message.includes("Failed to fetch") ||
          err.message.includes("NetworkError")
        ) {
          errorMessage =
            "Ошибка соединения с сервером. Проверьте подключение к интернету";
        } else {
          errorMessage = err.message;
        }
      }

      setReportsError(errorMessage);
      setUserReports([]);
      // Отмечаем, что загрузка завершена даже при ошибке
      setReportsLoaded(true);
    } finally {
      setIsLoadingReports(false);
    }
  }, [userData]);

  // Загружаем отчеты при выборе компании
  useEffect(() => {
    if (selectedCompanyId && userData) {
      fetchUserReports(selectedCompanyId);
    } else if (!selectedCompanyId) {
      // Если компания не выбрана, очищаем отчеты
      setUserReports([]);
      setReportsError(null);
      setHasNoReports(false);
      setReportsLoaded(false);
    }
  }, [selectedCompanyId, userData, fetchUserReports]);

  // Автоматический выбор отчета из URL параметров с новой логикой
  useEffect(() => {
    const reportIdFromUrl = searchParams.get('report');

    if (reportIdFromUrl && selectedReportIds.length === 0) {
      const reportId = parseInt(reportIdFromUrl, 10);

      // Новый алгоритм: получаем данные отчета -> интеграции -> компании
      fetchReportInfo(reportId)
        .then((reportData) => {
          if (reportData && reportData.integration_id) {
            // Получаем данные интеграции
            return fetchIntegrationInfo(reportData.integration_id);
          } else {
            throw new Error("Отчет не содержит integration_id");
          }
        })
        .then((integrationData) => {
          if (integrationData && integrationData.company_id) {
            // Получаем данные компании
            return fetchCompanyInfo(integrationData.company_id);
          } else {
            throw new Error("Интеграция не содержит company_id");
          }
        })
        .then((companyData) => {
          if (companyData && companyData.id) {
            const companyId = companyData.id.toString();

            // Сохраняем данные компании для отображения в дропдауне
            setCurrentCompanyData({
              id: companyData.id,
              name: companyData.name || `Компания #${companyData.id}`,
              seconds_balance: companyData.seconds_balance || 0
            });

            // Переключаемся на компанию отчета
            setSelectedCompanyId(companyId);

            // После переключения компании отчеты загрузятся автоматически,
            // и сработает следующий useEffect для выбора отчета
          }
        })
        .catch((error) => {
          logger.error("[Chart useEffect] Ошибка при обработке отчета из URL:", error);
          // Можно показать пользователю сообщение об ошибке
        });
    } else if (!reportIdFromUrl && selectedCompanyId && selectedReportIds.length === 0) {
      // Если нет параметра report в URL, но есть выбранная компания и не выбран отчет,
      // значит нужно показать все отчеты
      setSelectedReportName("Все отчеты");
    }
  }, [searchParams, selectedReportIds.length, selectedCompanyId, fetchReportInfo, fetchIntegrationInfo, fetchCompanyInfo]);

  // Автоматический выбор отчета после загрузки отчетов для выбранной компании
  useEffect(() => {
    const reportIdFromUrl = searchParams.get('report');

    if (reportIdFromUrl && selectedCompanyId && userReports.length > 0 && reportsLoaded && !reportsError && !hasNoReports) {
      const reportId = parseInt(reportIdFromUrl, 10);

      // Проверяем, что отчет существует в списке доступных отчетов
      const reportExists = userReports.some(report => report.id === reportId);

      if (reportExists && !selectedReportIds.includes(reportId)) {
        // Находим отчет и получаем его название
        const report = userReports.find(r => r.id === reportId);
        const reportName = report?.name || `Отчет #${reportId}`;

        setSelectedReportIds([reportId]);
        setSelectedReportName(reportName);
        setCurrentPage(1);

        // Загружаем графики для выбранного отчета
        fetchChartsForReports([reportId], 1);
      }
    }
  }, [userReports, reportsLoaded, reportsError, hasNoReports, searchParams, selectedReportIds, selectedCompanyId, fetchChartsForReports]);

  // Загружаем mode_questions при выборе отчетов или при сценарии "Все отчеты"
  useEffect(() => {
    if (selectedReportIds.length > 0) {
      // Выбраны конкретные отчеты - загружаем mode_questions для них
      fetchModeQuestions(selectedReportIds);
    } else if (userReports.length > 0 && reportsLoaded && !reportsError && !hasNoReports) {
      // Сценарий "Все отчеты" - загружаем mode_questions для всех отчетов компании
      const allReportIds = userReports.map(report => report.id);
      fetchModeQuestions(allReportIds);
    } else {
      // Очищаем mode_questions при отсутствии отчетов
      setModeQuestions([]);
      setModeQuestionsError(null);
      setIsLoadingModeQuestions(false);
    }
  }, [selectedReportIds, userReports, reportsLoaded, reportsError, hasNoReports, fetchModeQuestions]);

  // Состояние для отслеживания, когда графики были обновлены через drag-and-drop
  const [isChartsReordered, setIsChartsReordered] = useState<boolean>(false);

  // Восстанавливаем позицию скролла после обновления списка графиков
  useEffect(() => {
    if (shouldRestoreScroll && savedScrollPosition !== null && !isLoadingCharts) {
      // Используем несколько requestAnimationFrame для гарантии обновления DOM
      // и проверяем, что высота документа достаточна для восстановления скролла
      const restoreScroll = () => {
        const maxScroll = Math.max(
          document.documentElement.scrollHeight - window.innerHeight,
          0
        );
        const targetScroll = Math.min(savedScrollPosition, maxScroll);
        
        window.scrollTo({
          top: targetScroll,
          behavior: 'auto' // Используем 'auto' вместо 'smooth' для мгновенного восстановления
        });
        
        // Сбрасываем флаги после восстановления
        setShouldRestoreScroll(false);
        setSavedScrollPosition(null);
      };
      
      // Используем несколько кадров для гарантии обновления DOM
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            restoreScroll();
          });
        });
      });
    }
  }, [shouldRestoreScroll, savedScrollPosition, isLoadingCharts, charts.length]);

  // Загружаем данные графиков при изменении дат или списка графиков (но не при reorder)
  useEffect(() => {
    if (charts.length > 0 && dateRange.fromDate && dateRange.toDate && !isChartsReordered) {
      // Загружаем данные для каждого графика
      charts.forEach(chart => {
        fetchChartData(chart.id, dateRange.fromDate, dateRange.toDate);
      });
    }

    // Сбрасываем флаг после обработки
    if (isChartsReordered) {
      setIsChartsReordered(false);
    }
  }, [charts, dateRange.fromDate, dateRange.toDate, fetchChartData, isChartsReordered]);

  return (
    <div style={styles.container}>
      <Sidebar
        onMenuChange={handleMenuChange}
        activeMenu={activeMenu}
        selectedReportId={undefined}
      />
      <div style={styles.content}>
        <div className="px-[16px] pt-[10px] bg-[#F6F6F6] min-h-screen">
          <ChartHeader 
            reportName={
              isLoadingReports
                ? "Загрузка отчетов..."
                : reportsError 
                ? "Ошибка загрузки отчетов" 
                : hasNoReports 
                ? "Нет отчетов для компании" 
                : selectedReportName
            } 
            onAddChart={handleAddChart}
            showAddButton={!!selectedCompanyId && reportsLoaded && !reportsError && !hasNoReports}
            userReports={userReports}
            isLoadingReports={isLoadingReports}
            reportsError={reportsError}
            selectedReportIds={selectedReportIds}
            onReportSelect={selectedCompanyId && reportsLoaded && !reportsError && !hasNoReports ? handleReportSelect : undefined}
            onSelectAllReports={selectedCompanyId && reportsLoaded && !reportsError && !hasNoReports ? handleSelectAllReports : undefined}
            isAllReportsSelected={selectedReportIds.length === 0 && selectedReportName === "Все отчеты"}
          />

          {/* Контейнер для DateTabSelector, StepModeSelector и CompanySection */}
          <div className="flex items-start justify-between gap-4 mb-[20px]">
            <div className="flex items-center gap-3 bg-white rounded-[10px] px-[10px] py-[8px] shadow-sm">
              <DateTabSelector
                selectedTab={selectedDateTab}
                onTabSelect={handleDateTabSelect}
                onDateRangeChange={handleDateRangeChange}
              />
              <StepModeSelector
                stepMode={stepMode}
                onStepModeChange={handleStepModeChange}
                availableOptions={getAvailableStepOptions()}
                visible={shouldShowStepDropdown()}
              />
            </div>
            
            {/* Показываем дропдаун компаний только для админов или пользователей с is_admin = true */}
            {(userData?.is_admin === true) && (
              <CompanySection
                selectedCompanyId={selectedCompanyId}
                onCompanyChange={handleCompanyChange}
                showAdminPanel={true}
                showOnlyDropdown={true}
                error={null}
                currentCompanyData={currentCompanyData}
              />
            )}
          </div>

          {/* Показываем графики когда выбран отчет или все отчеты */}
          {(selectedReportIds.length > 0 || (selectedReportIds.length === 0 && selectedCompanyId)) && (
            <>
              <ChartExample
                charts={charts}
                isLoading={isLoadingCharts}
                error={chartsError}
                onChartsReordered={handleChartsReordered}
                onChartEdit={handleEditChart}
                onChartDeleted={handleChartDeleted}
                chartsData={chartsData}
                isLoadingChartsData={isLoadingChartsData}
                chartsDataError={chartsDataError}
                modeQuestions={modeQuestions}
                onRefreshChartData={fetchChartData}
                stepMode={stepMode}
                selectedDateTab={selectedDateTab}
              />
              
              {/* Пагинация */}
              {!isLoadingCharts && totalCount > 0 && (
                <div className="flex items-center justify-center my-[20px]">
                  <PaginationButton
                    disabled={currentPage <= 1}
                    onClick={handlePreviousPage}
                  >
                    &lt;
                  </PaginationButton>

                  {(() => {
                    const totalPages = Math.ceil(totalCount / limit);

                    const generatePageNumbers = () => {
                      if (totalPages <= 7) {
                        return Array.from(
                          { length: totalPages },
                          (_, i) => i + 1
                        );
                      }

                      const pages: (number | string)[] = [];

                      if (currentPage <= 4) {
                        pages.push(1, 2, 3, 4, 5, "...", totalPages);
                      } else if (currentPage >= totalPages - 3) {
                        pages.push(
                          1,
                          "...",
                          totalPages - 4,
                          totalPages - 3,
                          totalPages - 2,
                          totalPages - 1,
                          totalPages
                        );
                      } else {
                        pages.push(
                          1,
                          "...",
                          currentPage - 1,
                          currentPage,
                          currentPage + 1,
                          "...",
                          totalPages
                        );
                      }

                      return pages;
                    };

                    return generatePageNumbers().map((page, index) => (
                      <PaginationButton
                        key={index}
                        active={page === currentPage}
                        disabled={page === "..."}
                        onClick={() =>
                          typeof page === "number" && handlePageChange(page)
                        }
                      >
                        {page}
                      </PaginationButton>
                    ));
                  })()}

                  <PaginationButton
                    disabled={currentPage >= Math.ceil(totalCount / limit)}
                    onClick={handleNextPage}
                  >
                    &gt;
                  </PaginationButton>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Модальное окно создания/редактирования графика */}
      <CreateChartModalNew
        isOpen={isCreateChartModalOpen}
        onClose={handleCloseCreateChartModal}
        onSuccess={handleChartCreated}
        initialReportId={selectedReportIds.length > 0 ? selectedReportIds[0] : null}
        editingChartId={editingChartId}
      />

      {/* Toast уведомления */}
      <Toast
        message={toastMessage}
        visible={toastVisible}
        onClose={() => setToastVisible(false)}
      />
    </div>
  );
};

export default Chart;