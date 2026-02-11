import React, { useState, useRef, useEffect } from "react";
import { useAuth } from "../utils/AuthContext";
import { getFromApi } from "../services/apiClient";
import { logger } from "../utils/logger";

// Интерфейс для компании
interface Company {
  id: number;
  name: string;
  seconds_balance: number;
}

interface CompanyFilterProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  required?: boolean;
  isValid?: boolean;
  errorText?: string;
  isReadOnly?: boolean;
  onCompaniesLoaded?: (companies: Company[]) => void;
}

const CompanyFilter: React.FC<CompanyFilterProps> = ({
  label = "Фильтр по компании",
  value,
  onChange,
  className = "",
  required = false,
  isValid = true,
  errorText = "Поле обязательно для заполнения",
  isReadOnly = false,
  onCompaniesLoaded,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { userData } = useAuth();

  // Загрузка списка компаний
  const loadCompanies = async () => {
    try {
      setIsLoading(true);
      const data = await getFromApi<{ items?: Company[]; companies?: Company[] }>(
        '/companies/?limit=500&offset=0'
      );
      const companiesList = data.items && Array.isArray(data.items)
        ? data.items
        : data.companies && Array.isArray(data.companies)
        ? data.companies
        : [];
      setCompanies(companiesList);

      // Вызываем колбэк, если он передан
      if (onCompaniesLoaded) {
        onCompaniesLoaded(companiesList);
      }

      return companiesList;
    } catch (err) {
      logger.error("Ошибка при загрузке компаний:", err);
      setCompanies([]);
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  // Автоматический выбор компании
  const autoSelectCompany = (companiesList: Company[]) => {
    if (companiesList.length === 0) return;

    // Если у пользователя только 1 компания, автоматически выбираем её
    if (companiesList.length === 1) {
      const singleCompany = companiesList[0];
      onChange(singleCompany.id.toString());
      return;
    }

    // Если компаний несколько и есть company_id в данных пользователя
    if (userData?.company_id && companiesList.length > 1) {
      const defaultCompany = companiesList.find(
        (company) => company.id === userData.company_id
      );

      if (defaultCompany) {
        onChange(defaultCompany.id.toString());
        return;
      }
    }

    // Если значение не установлено, ставим пустую строку (все компании)
    if (!value) {
      onChange("");
    }
  };

  // Загружаем компании при монтировании
  useEffect(() => {
    const initializeCompanies = async () => {
      const companiesList = await loadCompanies();

      // Автоматически выбираем компанию только при первой загрузке
      if (!isInitialized) {
        autoSelectCompany(companiesList);
        setIsInitialized(true);
      }
    };

    if (userData) {
      initializeCompanies();
    }
  }, [userData]);

  // Закрываем дропдаун при клике вне его
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setSearchQuery("");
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

  // Если загружаются данные, показываем индикатор
  if (isLoading) {
    return (
      <div className={`relative ${className}`}>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
        </label>
        <div className="w-full h-[38px] bg-gray-100 rounded-[6px] flex items-center justify-center">
          <span className="text-gray-500">Загрузка...</span>
        </div>
      </div>
    );
  }

  // Если у пользователя только 1 компания, скрываем дропдаун
  if (companies.length === 1) {
    return null;
  }

  // Фильтруем компании по поисковому запросу
  const filteredCompanies = companies.filter((company) =>
    company.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedCompany = companies.find(
    (company) => company.id.toString() === value
  );

  const handleSelect = (companyId: string) => {
    onChange(companyId);
    setIsOpen(false);
    setSearchQuery("");
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && filteredCompanies.length > 0) {
      handleSelect(filteredCompanies[0].id.toString());
    }
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <button
        type="button"
        onClick={() => !isReadOnly && setIsOpen(!isOpen)}
        disabled={isReadOnly}
        className={`
          w-full h-[38px] px-[12px] py-[8px] 
          border rounded-[6px] 
          flex items-center justify-between
          text-left text-sm
          transition-colors duration-200
          ${
            isReadOnly
              ? "bg-gray-100 cursor-not-allowed"
              : "bg-white hover:border-gray-400 cursor-pointer"
          }
          ${
            !isValid
              ? "border-red-500 focus:border-red-500"
              : "border-[#E5E5E5] focus:border-blue-500"
          }
        `}
      >
        <span className="text-[#333333] truncate">
          {selectedCompany ? selectedCompany.name : "Все компании"}
        </span>

        {!isReadOnly && (
          <svg
            className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        )}
      </button>

      {isOpen && !isLoading && !isReadOnly && companies.length > 0 && (
        <div className="absolute top-full left-0 right-0 bg-white border border-[#E5E5E5] rounded-[6px] shadow-lg z-20 mt-[2px]">
          {/* Поле поиска */}
          <div className="p-[8px] border-b border-[#E5E5E5]">
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Поиск компании..."
              value={searchQuery}
              onChange={handleSearchChange}
              onKeyDown={handleSearchKeyDown}
              className="w-full px-[8px] py-[6px] text-sm border border-[#E5E5E5] rounded-[4px] focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Опция "Все компании" */}
          <button
            type="button"
            onClick={() => handleSelect("")}
            className="w-full px-[12px] py-[8px] text-left text-sm hover:bg-[#F5F5F5] transition-colors duration-150"
          >
            Все компании
          </button>

          {/* Список компаний */}
          <div className="max-h-[200px] overflow-y-auto">
            {filteredCompanies.length > 0 ? (
              filteredCompanies.map((company) => (
                <button
                  key={company.id}
                  type="button"
                  onClick={() => handleSelect(company.id.toString())}
                  className={`
                    w-full px-[12px] py-[8px] text-left text-sm 
                    transition-colors duration-150
                    ${
                      company.id.toString() === value
                        ? "bg-blue-50 text-blue-600"
                        : "hover:bg-[#F5F5F5]"
                    }
                  `}
                >
                  {company.name}
                </button>
              ))
            ) : (
              <div className="px-[12px] py-[8px] text-sm text-gray-500">
                Компании не найдены
              </div>
            )}
          </div>
        </div>
      )}

      {/* Сообщение об ошибке */}
      {!isValid && <p className="text-red-500 text-xs mt-1">{errorText}</p>}
    </div>
  );
};

export default CompanyFilter;
