import React, { useState, useRef, useEffect, useCallback } from "react";
import arrowIcon from "../../assets/icons/arrow.svg";
import { getFromApi } from "../../services/apiClient";
import { useAuth } from "../../utils/AuthContext";
import { logger } from "../../utils/logger";

// Интерфейс для компании
interface Company {
  id: number;
  name: string;
  seconds_balance: number;
}

// Интерфейс для ответа API со списком компаний
interface CompaniesApiResponse {
  total_count: number;
  count: number;
  items?: Company[]; // Новый формат API
  companies: Company[]; // Старый формат API (для обратной совместимости)
}

// Ключ для локального хранилища
const COMPANIES_STORAGE_KEY = "user_companies";

// Функции для работы с локальным хранилищем
const getCachedCompanies = (): Company[] => {
  try {
    const cached = localStorage.getItem(COMPANIES_STORAGE_KEY);
    return cached ? JSON.parse(cached) : [];
  } catch (error) {
    logger.error("Ошибка при чтении компаний из кэша:", error);
    return [];
  }
};

const setCachedCompanies = (companies: Company[]): void => {
  try {
    localStorage.setItem(COMPANIES_STORAGE_KEY, JSON.stringify(companies));
  } catch (error) {
    logger.error("Ошибка при сохранении компаний в кэш:", error);
  }
};

const clearCachedCompanies = (): void => {
  try {
    localStorage.removeItem(COMPANIES_STORAGE_KEY);
  } catch (error) {
    logger.error("Ошибка при очистке кэша компаний:", error);
  }
};

// Экспортируем функцию очистки для использования в других компонентах
export { clearCachedCompanies };

// Интерфейс для дропдауна компаний
interface CompanyDropdownProps {
  label: string;
  name: string;
  value: string;
  onChange: (value: string, companyData?: Company) => void;
  className?: string;
  required?: boolean;
  isValid?: boolean;
  errorText?: string;
  companies: Company[];
  isLoading?: boolean;
  isReadOnly?: boolean;
  totalCount?: number;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
  currentCompanyData?: Company | null; // Данные текущей компании для отображения в дропдауне
}

// Интерфейс для основного компонента CompanySection
interface CompanySectionProps {
  selectedCompanyId: string;
  onCompanyChange: (value: string, companyData?: Company) => void;
  showAdminPanel?: boolean;
  showOnlyDropdown?: boolean;
  error?: string | null;
  className?: string;
  currentCompanyData?: Company | null; // Данные текущей компании для отображения в дропдауне
}

// Компонент CompanyDropdown - дропдаун для выбора компании
const CompanyDropdown: React.FC<CompanyDropdownProps> = ({
  label,
  name: _name,
  value,
  onChange,
  className = "",
  required: _required = false,
  isValid = true,
  errorText = "Поле обязательно для заполнения",
  companies,
  isLoading = false,
  isReadOnly = false,
  totalCount = 0,
  isLoadingMore = false,
  onLoadMore,
  currentCompanyData,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [liveSearchResults, setLiveSearchResults] = useState<Company[]>([]);
  const [isLiveSearching, setIsLiveSearching] = useState(false);
  const [isLiveSearchMode, setIsLiveSearchMode] = useState(false);
  const [, setSelectedCompanyData] = useState<Company | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchTimeoutRef = useRef<number | null>(null);

  // Закрываем дропдаун при клике вне его
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setSearchQuery("");
        setLiveSearchResults([]);
        setIsLiveSearchMode(false);
        setIsLiveSearching(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Фокусируемся на поле поиска при открытии дропдауна
  useEffect(() => {
    if (isOpen && searchInputRef.current && !isReadOnly) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
  }, [isOpen, isReadOnly]);

  // Управляем selectedCompanyData на основе value и companies
  useEffect(() => {
    if (value && value.trim()) {
      // Проверяем, есть ли компания в основном списке
      const companyInList = companies.find(c => c.id.toString() === value);

      if (companyInList) {
        // Компания есть в списке - используем функциональное обновление
        setSelectedCompanyData(() => {
          return null;
        });
      } else {
        // Компании нет в списке - пытаемся восстановить из localStorage (только один раз)
        setSelectedCompanyData(prev => {
          // Если уже есть данные - не трогаем
          if (prev && prev.id.toString() === value) {
            return prev;
          }
          
          // Пытаемся загрузить из localStorage
          const savedCompanyData = localStorage.getItem("selectedCompanyData");
          if (savedCompanyData) {
            try {
              const companyData = JSON.parse(savedCompanyData);
              if (companyData.id === value) {
                return companyData;
              }
            } catch (error) {
              logger.error("[CompanyDropdown] Ошибка парсинга сохраненных данных компании:", error);
            }
          }
          
          return prev;
        });
      }
    } else if (value === "") {
      // Выбор сброшен - очищаем selectedCompanyData
      setSelectedCompanyData(prev => prev ? null : prev);
    }
  }, [value, companies]); // Убрали selectedCompanyData из зависимостей!

  // Функция для живого поиска компаний
  const performLiveSearch = useCallback(async (query: string) => {
    if (!query.trim()) {
      setLiveSearchResults([]);
      setIsLiveSearchMode(false);
      return;
    }

    try {
      setIsLiveSearching(true);

      // Определяем тип поиска: если строка содержит только цифры - поиск по ID, иначе по названию
      const isNumericSearch = /^\d+$/.test(query.trim());

      let companiesList: Company[] = [];
      
      if (isNumericSearch) {
        // Поиск по ID - используем прямой путь /companies/{id}
        // Этот эндпоинт возвращает один объект компании
        const response = await getFromApi<Company>(
          `/companies/${query.trim()}`
        );
        
        // Ответ - это один объект компании, оборачиваем его в массив
        if (response && typeof response === 'object') {
          companiesList = [response];
        }
      } else {
        // Поиск по названию - используем query параметр
        const response = await getFromApi<CompaniesApiResponse>(
          `/companies/?search_query=${encodeURIComponent(query.trim())}&limit=500`
        );

        // Проверяем новый формат (items) и старый формат (companies) для обратной совместимости
        companiesList = (response as any).items && Array.isArray((response as any).items)
          ? (response as any).items
          : response.companies && Array.isArray(response.companies)
          ? response.companies
          : [];
      }

      setLiveSearchResults(companiesList);
      setIsLiveSearchMode(true);
    } catch (error) {
      logger.error("[CompanyDropdown] Ошибка живого поиска:", error);
      
      // Проверяем, является ли ошибка 404 (компания не найдена)
      const is404Error = error instanceof Error && (
        error.message.includes('404') || 
        error.message.includes('Not Found') ||
        error.message.includes('не найдена')
      );
      
      if (is404Error) {
        // При 404 оставляем режим поиска активным, но показываем пустой результат
        setLiveSearchResults([]);
        setIsLiveSearchMode(true); // Оставляем режим поиска активным
      } else {
        // При других ошибках сбрасываем режим поиска
        setLiveSearchResults([]);
        setIsLiveSearchMode(false);
      }
    } finally {
      setIsLiveSearching(false);
    }
  }, []);

  // Debounce для живого поиска
  useEffect(() => {
    // Очищаем предыдущий таймер
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (searchQuery.trim()) {
      // Устанавливаем новый таймер на 800ms
      searchTimeoutRef.current = window.setTimeout(() => {
        performLiveSearch(searchQuery);
      }, 800);
    } else {
      // Если поле поиска пустое, возвращаемся к обычному режиму
      setLiveSearchResults([]);
      setIsLiveSearchMode(false);
      setIsLiveSearching(false);
    }

    // Очистка таймера при размонтировании
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery, performLiveSearch]);

  // Определяем какие компании показывать - из живого поиска или из кэша
  const companiesToShow = isLiveSearchMode ? liveSearchResults : companies;

  // Фильтруем компании по поисковому запросу (только для кэшированных компаний)
  const filteredCompanies = isLiveSearchMode
    ? liveSearchResults
    : companies.filter((company) =>
        company.name.toLowerCase().includes(searchQuery.toLowerCase())
      );

  // Ищем выбранную компанию: сначала в currentCompanyData, потом в текущих списках
  const selectedCompany = currentCompanyData && currentCompanyData.id.toString() === value
    ? currentCompanyData
    : companiesToShow.find((company) => company.id.toString() === value);

  const handleSelect = (companyId: string) => {
    let companyData: Company | undefined = undefined;
    
    if (companyId === "") {
      // Очищаем выбранную компанию
      setSelectedCompanyData(null);
    } else {
      // Ищем данные компании в текущих списках
      companyData = companiesToShow.find(
        (company) => company.id.toString() === companyId
      );
      
      // Сохраняем данные компании для отображения
      if (companyData) {
        setSelectedCompanyData(companyData);
      }
    }
    
    onChange(companyId, companyData);
    setIsOpen(false);
    setSearchQuery("");
    setLiveSearchResults([]);
    setIsLiveSearchMode(false);
    setIsLiveSearching(false);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setSearchQuery(newValue);

    // Если поле поиска очищено, сбрасываем режим живого поиска
    if (!newValue.trim()) {
      setLiveSearchResults([]);
      setIsLiveSearchMode(false);
      setIsLiveSearching(false);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setIsOpen(false);
      setSearchQuery("");
      setLiveSearchResults([]);
      setIsLiveSearchMode(false);
      setIsLiveSearching(false);
    } else if (e.key === "Enter" && filteredCompanies.length === 1) {
      // Если в результате поиска осталась только одна компания, выбираем её
      handleSelect(filteredCompanies[0].id.toString());
    }
  };

  const handleDropdownToggle = () => {
    if (!isReadOnly) {
      setIsOpen(!isOpen);
      if (!isOpen) {
        setSearchQuery("");
        setLiveSearchResults([]);
        setIsLiveSearchMode(false);
        setIsLiveSearching(false);
      }
    }
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <label className="block text-[#415170] text-[14px] font-normal mb-[6px] ml-[6px]">
        {label}
      </label>
      <div className="relative">
        <button
          type="button"
          onClick={handleDropdownToggle}
          disabled={isLoading || isReadOnly}
          className={`w-full h-[38px] px-[12px] bg-[#F6F6F6] border-none rounded-[6px] text-[12px] text-left outline-none flex items-center justify-between ${
            !isValid ? "border-[1px] border-[#FF4C00] bg-[#FFF0ED]" : ""
          } ${
            isLoading || isReadOnly
              ? "opacity-50 cursor-not-allowed"
              : "cursor-pointer hover:bg-[#EFF7FF]"
          }`}
        >
          <span
            className={
              selectedCompany || value === ""
                ? "text-[#464646]"
                : "text-[#C3C3C3]"
            }
          >
            {isLoading
              ? "Загрузка..."
              : selectedCompany
              ? selectedCompany.name
              : value === ""
              ? "Все компании"
              : "Выберите компанию"}
          </span>
          {!isReadOnly && (
            <img
              src={arrowIcon}
              alt="Открыть"
              className={`w-[20px] h-[20px] transition-transform ${
                isOpen ? "rotate-90" : "-rotate-90"
              }`}
              style={{
                filter:
                  "invert(29%) sepia(15%) saturate(780%) hue-rotate(179deg) brightness(91%) contrast(88%)",
              }}
            />
          )}
        </button>

        {isOpen &&
          !isLoading &&
          !isReadOnly &&
          (companies.length > 0 || isLiveSearchMode) && (
            <div className="absolute top-full left-0 right-0 bg-white border border-[#E5E5E5] rounded-[6px] shadow-lg z-20 mt-[2px]">
              {/* Поле поиска */}
              <div className="p-[8px] border-b border-[#E5E5E5]">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={handleSearchChange}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Поиск компании..."
                  className="w-full h-[32px] px-[10px] bg-[#F6F6F6] border-none rounded-[4px] text-[12px] text-[#464646] placeholder-[#C3C3C3] outline-none focus:bg-[#EFF7FF] focus:ring-1 focus:ring-[#0177FB]"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck="false"
                />
              </div>
              {/* Список компаний */}
              <div className="max-h-[200px] overflow-y-auto">
                {/* Опция "Очистить" - показываем только если не в режиме живого поиска */}
                {!isLiveSearchMode && (
                  <button
                    type="button"
                    onClick={() => handleSelect("")}
                    className={`w-full px-[12px] py-[8px] text-left text-[12px] hover:bg-[#EFF7FF] transition-colors ${
                      value === ""
                        ? "bg-[#EFF7FF] text-[#0177FB]"
                        : "text-[#464646]"
                    }`}
                  >
                    Все компании
                  </button>
                )}

                {/* Индикатор загрузки живого поиска */}
                {isLiveSearching && (
                  <div className="px-[12px] py-[8px] text-[12px] text-[#C3C3C3] text-center">
                    Поиск компаний...
                  </div>
                )}

                {/* Список компаний */}
                {!isLiveSearching && filteredCompanies.length > 0 ? (
                  filteredCompanies.map((company) => (
                    <button
                      key={company.id}
                      type="button"
                      onClick={() => handleSelect(company.id.toString())}
                      className={`w-full px-[12px] py-[8px] text-left text-[12px] hover:bg-[#EFF7FF] transition-colors ${
                        company.id.toString() === value
                          ? "bg-[#EFF7FF] text-[#0177FB]"
                          : "text-[#464646]"
                      }`}
                    >
                      {company.name}
                    </button>
                  ))
                ) : !isLiveSearching ? (
                  <div className="px-[12px] py-[8px] text-[12px] text-[#C3C3C3] text-center">
                    {isLiveSearchMode
                      ? "Компании не найдены"
                      : "Компании не найдены"}
                  </div>
                ) : null}

                {/* Кнопка "Показать ещё" - показываем только если не в режиме живого поиска и есть ещё компании */}
                {!isLiveSearchMode && 
                 !isLiveSearching && 
                 companies.length < totalCount && 
                 onLoadMore && (
                  <div className="border-t border-[#E5E5E5] p-[8px]">
                    <button
                      type="button"
                      onClick={onLoadMore}
                      disabled={isLoadingMore}
                      className={`w-full px-[12px] py-[8px] text-[12px] text-center rounded-[4px] transition-colors ${
                        isLoadingMore
                          ? "bg-[#F6F6F6] text-[#C3C3C3] cursor-not-allowed"
                          : "bg-[#EFF7FF] text-[#0177FB] hover:bg-[#D6E8FF] cursor-pointer"
                      }`}
                    >
                      {isLoadingMore ? "Загрузка..." : "Показать ещё"}
                    </button>
                  </div>
                )}

              </div>
            </div>
          )}
      </div>
      {!isValid && value === "" && (
        <p className="text-[#FF4C00] text-[10px] mt-[4px] ml-[6px]">
          {errorText}
        </p>
      )}
    </div>
  );
};

// Основной компонент CompanySection
const CompanySection: React.FC<CompanySectionProps> = ({
  selectedCompanyId,
  onCompanyChange,
  showAdminPanel = true,
  showOnlyDropdown = false,
  error,
  className = "",
  currentCompanyData,
}) => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companiesLoading, setCompaniesLoading] = useState<boolean>(false);
  const [companiesError, setCompaniesError] = useState<string | null>(null);
  const [totalCompaniesCount, setTotalCompaniesCount] = useState<number>(0);
  const [currentOffset, setCurrentOffset] = useState<number>(0);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const hasLoadedRef = useRef(false);
  const { userData } = useAuth();
  const currentUserIdRef = useRef<string | null>(null);

  // Функция для загрузки компаний с сервера
  const loadCompanies = useCallback(async (showLoader = true) => {
    if (hasLoadedRef.current && showLoader) {
      return;
    }

    try {
      if (showLoader) {
        setCompaniesLoading(true);
      }
      setCompaniesError(null);
      if (showLoader) {
        hasLoadedRef.current = true;
      }

      const response = await getFromApi<CompaniesApiResponse>(
        `/companies/?limit=500&offset=0`
      );

      // Проверяем новый формат (items) и старый формат (companies) для обратной совместимости
      const companiesList = (response as any).items && Array.isArray((response as any).items)
        ? (response as any).items
        : response.companies && Array.isArray(response.companies)
        ? response.companies
        : [];

      // Устанавливаем начальные значения
      if (showLoader) {
        setCompanies(companiesList);
        setCurrentOffset(500); // Следующий offset будет 500
        // Кэшируем только первую порцию
        setCachedCompanies(companiesList);
      }
      // Всегда обновляем totalCount
      setTotalCompaniesCount(response.total_count);
    } catch (err) {
      logger.error("[CompanySection] Ошибка загрузки компаний:", err);
      setCompaniesError(
        err instanceof Error ? err.message : "Ошибка загрузки компаний"
      );
      setCompanies([]);
    } finally {
      setCompaniesLoading(false);
    }
  }, []);

  // Функция для загрузки дополнительных компаний
  const loadMoreCompanies = useCallback(async () => {
    if (isLoadingMore || companies.length >= totalCompaniesCount) {
      return;
    }

    try {
      setIsLoadingMore(true);

      const response = await getFromApi<CompaniesApiResponse>(
        `/companies/?limit=500&offset=${currentOffset}`
      );

      // Проверяем новый формат (items) и старый формат (companies) для обратной совместимости
      const companiesList = (response as any).items && Array.isArray((response as any).items)
        ? (response as any).items
        : response.companies && Array.isArray(response.companies)
        ? response.companies
        : [];

      // Добавляем новые компании к существующим
      setCompanies(prevCompanies => [...prevCompanies, ...companiesList]);
      
      // Обновляем offset для следующего запроса
      setCurrentOffset(prevOffset => prevOffset + 500);

      // Обновляем кэш с новыми компаниями
      const currentCachedCompanies = getCachedCompanies();
      setCachedCompanies([...currentCachedCompanies, ...companiesList]);
    } catch (err) {
      logger.error("[CompanySection] Ошибка загрузки дополнительных компаний:", err);
      setCompaniesError(
        err instanceof Error ? err.message : "Ошибка загрузки дополнительных компаний"
      );
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore, companies.length, totalCompaniesCount, currentOffset]);

  // Отслеживаем смену пользователя
  useEffect(() => {
    if (userData && userData.id !== currentUserIdRef.current) {
      // Очищаем кэш компаний при смене пользователя
      clearCachedCompanies();

      // Сбрасываем состояние
      setCompanies([]);
      setCompaniesError(null);
      setTotalCompaniesCount(0);
      setCurrentOffset(0);
      setIsLoadingMore(false);
      hasLoadedRef.current = false;

      // Обновляем текущий ID пользователя
      currentUserIdRef.current = userData.id.toString();
    }
  }, [userData]);

  // Загружаем компании при монтировании компонента
  useEffect(() => {
    // Проверяем, нужно ли загружать компании
    // Загружаем компании только для админов или пользователей с is_admin = true
    if (userData && userData.company_role !== "admin" && userData.is_admin !== true) {
      hasLoadedRef.current = true; // Помечаем как "загружено", чтобы не делать запросы
      return;
    }

    // Сначала пытаемся загрузить из кэша
    const cachedCompanies = getCachedCompanies();
    if (cachedCompanies.length > 0) {
      setCompanies(cachedCompanies);
      // Устанавливаем offset на основе количества кэшированных компаний
      setCurrentOffset(cachedCompanies.length);
      hasLoadedRef.current = true;
      
      // Все равно делаем запрос для получения актуального totalCount
      // но не показываем лоадер, так как данные уже есть
      loadCompanies(false);
    } else {
      // Если кэш пуст, загружаем с сервера
      loadCompanies();
    }
  }, [loadCompanies, userData]);

  // Если не нужно показывать админ панель, не рендерим ничего
  if (!showAdminPanel) {
    return null;
  }

  // Если нужно показать только дропдаун, возвращаем только его
  if (showOnlyDropdown) {
    return (
      <div className={`w-[215px] ${className}`}>
        <CompanyDropdown
          label=""
          name="companyId"
          value={selectedCompanyId}
          onChange={onCompanyChange}
          companies={companies}
          isLoading={companiesLoading}
          isValid={!companiesError}
          totalCount={totalCompaniesCount}
          isLoadingMore={isLoadingMore}
          onLoadMore={loadMoreCompanies}
          currentCompanyData={currentCompanyData}
        />
        {(error || companiesError) && (
          <div className="text-[#FF4B55] text-[14px] mt-[10px] p-[10px] bg-[#FFF0F0] rounded-[6px]">
            {error || companiesError}
          </div>
        )}
      </div>
    );
  }

  // Полная админ панель (по умолчанию)
  return (
    <div className={`bg-white rounded-[10px] p-[16px] mb-[10px] ${className}`}>
      <h2 className="font-['Montserrat'] font-semibold text-[14px] leading-[100%] text-[#415170] mb-[10px]">
        Админ панель
      </h2>
      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>

      <div className="mt-[10px]">
        <h3 className="font-['Montserrat'] font-medium text-[14px] leading-[100%] text-[#464646] mb-[6px]">
          Фильтр по компании
        </h3>
        <div className="flex items-center gap-[12px] bg-[#ffffff]">
          <div className="w-[215px]">
            <CompanyDropdown
              label=""
              name="companyId"
              value={selectedCompanyId}
              onChange={onCompanyChange}
              companies={companies}
              isLoading={companiesLoading}
              isValid={!companiesError}
              totalCount={totalCompaniesCount}
              isLoadingMore={isLoadingMore}
              onLoadMore={loadMoreCompanies}
              currentCompanyData={currentCompanyData}
            />
          </div>
        </div>

        {(error || companiesError) && (
          <div className="text-[#FF4B55] text-[14px] mt-[10px] p-[10px] bg-[#FFF0F0] rounded-[6px]">
            {error || companiesError}
          </div>
        )}
      </div>
    </div>
  );
};

export default CompanySection;
export type { Company, CompanySectionProps };
