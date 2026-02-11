import React, { useState, useRef, useEffect, useCallback } from "react";
import { getFromApi } from "../../services/apiClient";
import { useAdminCompany, AdminCompany } from "../../utils/AdminCompanyContext";
import { logger } from "../../utils/logger";

// Интерфейс для ответа API со списком компаний
interface CompaniesApiResponse {
  total_count: number;
  count: number;
  items?: AdminCompany[];
  companies?: AdminCompany[];
}

interface AdminCompanySelectorProps {
  className?: string;
}

const AdminCompanySelector: React.FC<AdminCompanySelectorProps> = ({
  className = "",
}) => {
  const { selectedCompanyId, selectedCompanyData, setSelectedCompany, isAdminMode } =
    useAdminCompany();

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [liveSearchResults, setLiveSearchResults] = useState<AdminCompany[]>([]);
  const [isLiveSearching, setIsLiveSearching] = useState(false);
  const [isLiveSearchMode, setIsLiveSearchMode] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchTimeoutRef = useRef<number | null>(null);
  const hasLoadedRef = useRef(false);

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
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Фокусируемся на поле поиска при открытии дропдауна
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  // Загружаем компании при первом открытии
  const loadCompanies = useCallback(async () => {
    if (hasLoadedRef.current || !isAdminMode) return;

    try {
      setIsLoading(true);
      const response = await getFromApi<CompaniesApiResponse>(
        "/companies/?limit=500&offset=0"
      );

      const companiesList =
        response.items ?? response.companies ?? [];
      setCompanies(companiesList);
      setTotalCount(response.total_count || companiesList.length);
      hasLoadedRef.current = true;
    } catch (error) {
      logger.error("[AdminCompanySelector] Ошибка загрузки компаний:", error);
    } finally {
      setIsLoading(false);
    }
  }, [isAdminMode]);

  // Загружаем ещё компании
  const loadMoreCompanies = useCallback(async () => {
    if (isLoadingMore || companies.length >= totalCount) return;

    try {
      setIsLoadingMore(true);
      const response = await getFromApi<CompaniesApiResponse>(
        `/companies/?limit=500&offset=${companies.length}`
      );

      const newCompanies = response.items ?? response.companies ?? [];
      setCompanies((prev) => [...prev, ...newCompanies]);
    } catch (error) {
      logger.error("[AdminCompanySelector] Ошибка загрузки компаний:", error);
    } finally {
      setIsLoadingMore(false);
    }
  }, [companies.length, totalCount, isLoadingMore]);

  // Живой поиск компаний
  const performLiveSearch = useCallback(async (query: string) => {
    if (!query.trim()) {
      setLiveSearchResults([]);
      setIsLiveSearchMode(false);
      return;
    }

    try {
      setIsLiveSearching(true);
      const isNumericSearch = /^\d+$/.test(query.trim());
      let companiesList: AdminCompany[] = [];

      if (isNumericSearch) {
        const response = await getFromApi<AdminCompany>(
          `/companies/${query.trim()}`
        );
        if (response && typeof response === "object") {
          companiesList = [response];
        }
      } else {
        const response = await getFromApi<CompaniesApiResponse>(
          `/companies/?search_query=${encodeURIComponent(query.trim())}&limit=500`
        );
        companiesList = response.items ?? response.companies ?? [];
      }

      setLiveSearchResults(companiesList);
      setIsLiveSearchMode(true);
    } catch (error) {
      // При 404 показываем пустой результат
      setLiveSearchResults([]);
      setIsLiveSearchMode(true);
    } finally {
      setIsLiveSearching(false);
    }
  }, []);

  // Debounce для живого поиска (800ms)
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (searchQuery.trim()) {
      searchTimeoutRef.current = window.setTimeout(() => {
        performLiveSearch(searchQuery);
      }, 800);
    } else {
      setLiveSearchResults([]);
      setIsLiveSearchMode(false);
      setIsLiveSearching(false);
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery, performLiveSearch]);

  // Определяем какие компании показывать
  const companiesToShow = isLiveSearchMode ? liveSearchResults : companies;
  const filteredCompanies = isLiveSearchMode
    ? liveSearchResults
    : companies.filter((company) =>
        company.name.toLowerCase().includes(searchQuery.toLowerCase())
      );

  const handleSelect = (companyId: string, companyData?: AdminCompany) => {
    setSelectedCompany(companyId, companyData);
    setIsOpen(false);
    setSearchQuery("");
    setLiveSearchResults([]);
    setIsLiveSearchMode(false);
    setIsLiveSearching(false);
  };

  const handleDropdownToggle = () => {
    const newIsOpen = !isOpen;
    setIsOpen(newIsOpen);
    if (newIsOpen) {
      loadCompanies();
      setSearchQuery("");
      setLiveSearchResults([]);
      setIsLiveSearchMode(false);
      setIsLiveSearching(false);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    if (!e.target.value.trim()) {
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
    } else if (e.key === "Enter" && filteredCompanies.length === 1) {
      handleSelect(
        filteredCompanies[0].id.toString(),
        filteredCompanies[0]
      );
    }
  };

  // Не рендерим если не админ
  if (!isAdminMode) return null;

  // Находим текущую выбранную компанию
  const selectedCompany =
    selectedCompanyData ||
    companiesToShow.find((c) => c.id.toString() === selectedCompanyId);

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Кнопка-триггер */}
      <button
        type="button"
        onClick={handleDropdownToggle}
        className="w-full h-[38px] px-[12px] bg-[#F6F6F6] rounded-[10px] text-[12px] text-left flex items-center justify-between cursor-pointer hover:bg-[#EBEDF1] transition-colors"
      >
        <div className="flex items-center min-w-0 flex-1 gap-2">
          {/* Иконка компании */}
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="flex-shrink-0"
          >
            <path
              d="M3 21H21M4 21V10L12 3L20 10V21M9 21V15H15V21"
              stroke="#415170"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-[#464646] truncate">
            {isLoading
              ? "Загрузка..."
              : selectedCompany?.name || "Выберите компанию"}
          </span>
        </div>
        {/* Стрелка */}
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`flex-shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
        >
          <path
            d="M6 9L12 15L18 9"
            stroke="#415170"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {/* Выпадающий список */}
      {isOpen && (
        <div className="absolute bottom-full left-0 right-0 bg-white border border-[#E5E5E5] rounded-[10px] shadow-lg z-[9999] mb-[4px]">
          {/* Поле поиска */}
          <div className="p-[8px] border-b border-[#E5E5E5]">
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              onKeyDown={handleSearchKeyDown}
              placeholder="Поиск компании..."
              className="w-full h-[32px] px-[10px] bg-[#F6F6F6] border-none rounded-[6px] text-[12px] text-[#464646] placeholder-[#C3C3C3] outline-none focus:bg-[#EFF7FF] focus:ring-1 focus:ring-[#0177FB]"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
            />
          </div>

          {/* Список компаний */}
          <div className="max-h-[200px] overflow-y-auto">
            {/* Индикатор загрузки */}
            {(isLoading || isLiveSearching) && (
              <div className="px-[12px] py-[8px] text-[12px] text-[#C3C3C3] text-center">
                {isLiveSearching ? "Поиск компаний..." : "Загрузка..."}
              </div>
            )}

            {/* Список компаний */}
            {!isLoading && !isLiveSearching && filteredCompanies.length > 0 ? (
              filteredCompanies.map((company) => (
                <button
                  key={company.id}
                  type="button"
                  onClick={() => handleSelect(company.id.toString(), company)}
                  className={`w-full px-[12px] py-[8px] text-left text-[12px] hover:bg-[#EFF7FF] transition-colors ${
                    company.id.toString() === selectedCompanyId
                      ? "bg-[#EFF7FF] text-[#0177FB]"
                      : "text-[#464646]"
                  }`}
                >
                  {company.name}
                </button>
              ))
            ) : !isLoading && !isLiveSearching ? (
              <div className="px-[12px] py-[8px] text-[12px] text-[#C3C3C3] text-center">
                Компании не найдены
              </div>
            ) : null}

            {/* Кнопка "Показать ещё" */}
            {!isLiveSearchMode &&
              !isLoading &&
              !isLiveSearching &&
              companies.length < totalCount && (
                <div className="border-t border-[#E5E5E5] p-[8px]">
                  <button
                    type="button"
                    onClick={loadMoreCompanies}
                    disabled={isLoadingMore}
                    className={`w-full px-[12px] py-[6px] text-[12px] text-center rounded-[4px] transition-colors ${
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
  );
};

export default AdminCompanySelector;
