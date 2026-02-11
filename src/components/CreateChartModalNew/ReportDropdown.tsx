import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { getFromApi } from '../../services/apiClient';
import { logger } from '../../utils/logger';
import { useAuth } from '../../utils/AuthContext';
import { useAdminCompany } from '../../utils/AdminCompanyContext';
import { useSmartDropdownPosition } from '../../hooks/useSmartDropdownPosition';

interface Report {
  id: number;
  name: string;
}

interface ReportsApiResponse {
  items?: Report[];
  reports?: Report[];
}

interface ReportDropdownProps {
  value: number | null;
  onChange: (reportId: number) => void;
  placeholder?: string;
  disabled?: boolean;
  hasError?: boolean;
  /** Fallback report name for display when the report is not found in the loaded list (e.g. in edit mode) */
  reportName?: string;
}

/**
 * Dropdown с поиском для выбора отчёта
 * Загружает список отчётов из API
 * Использует Portal для рендера выпадающего списка
 */
const ReportDropdown: React.FC<ReportDropdownProps> = ({
  value,
  onChange,
  placeholder = 'Выберите отчёт',
  disabled = false,
  hasError = false,
  reportName,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const triggerRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Умное позиционирование dropdown
  const dropdownPosition = useSmartDropdownPosition({
    triggerRef,
    dropdownRef: portalRef,
    isOpen,
    dimensions: { height: 250, matchTriggerWidth: true, offset: 4 },
  });

  const { userData } = useAuth();
  const { selectedCompanyId: adminCompanyId, isAdminMode } = useAdminCompany();

  // Для суперадминов используем выбранную компанию из глобального селектора
  const companyId = isAdminMode && adminCompanyId
    ? parseInt(adminCompanyId, 10)
    : userData?.company_id;

  // Загрузка отчётов при монтировании или изменении компании
  useEffect(() => {
    if (!companyId) {
      setReports([]);
      return;
    }

    const loadReports = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const data = await getFromApi<ReportsApiResponse>(
          `/reports?company_id=${companyId}&limit=100&offset=0`
        );
        // Поддержка обоих форматов API
        const reportsList = data.items ?? data.reports ?? [];
        setReports(reportsList);
      } catch (err) {
        logger.error('Ошибка загрузки отчётов:', err);
        setError('Не удалось загрузить отчёты');
      } finally {
        setIsLoading(false);
      }
    };

    loadReports();
  }, [companyId]);

  const selectedReport = reports.find(r => r.id === value);

  // Фильтрация по поиску
  const filteredReports = reports.filter(r =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Закрытие при клике вне
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const isClickInsideTrigger = triggerRef.current?.contains(target);
      const isClickInsidePortal = portalRef.current?.contains(target);

      if (!isClickInsideTrigger && !isClickInsidePortal) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Фокус на поле поиска при открытии
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  const handleSelect = (reportId: number) => {
    onChange(reportId);
    setIsOpen(false);
    setSearchQuery('');
  };

  const handleToggle = () => {
    if (disabled) return;
    setIsOpen(!isOpen);
    if (!isOpen) {
      setSearchQuery('');
    }
  };

  return (
    <div ref={triggerRef} className="relative">
      {/* Триггер */}
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        className={`w-full h-[36px] px-[12px] pr-[28px] bg-white border font-['Montserrat'] rounded-[4px] text-[12px] focus:outline-none appearance-none flex items-center transition-colors ${
          hasError
            ? 'border-[#FF4B55] focus:ring-1 focus:ring-[#FF4B55]'
            : 'border-[#EDEDED] focus:ring-1 focus:ring-[#0177FB]'
        } ${
          disabled
            ? 'bg-[#F9FAFB] cursor-not-allowed opacity-60'
            : 'cursor-pointer hover:bg-[#F9FAFB] hover:border-[#0177FB]/30'
        }`}
      >
        <span className={`truncate text-left flex-1 ${(selectedReport || reportName) ? 'text-[#415170]' : 'text-[#BCBCBC]'}`}>
          {isLoading ? 'Загрузка...' : (selectedReport?.name || reportName || placeholder)}
        </span>
        <svg
          width="10"
          height="6"
          viewBox="0 0 10 6"
          fill="none"
          className={`absolute right-[10px] top-1/2 -translate-y-1/2 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        >
          <path d="M1 1L5 5L9 1" stroke="#7F8899" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Выпадающий список через портал */}
      {isOpen && dropdownPosition && createPortal(
        <div
          ref={portalRef}
          className={`fixed z-[9999] bg-white rounded-[6px] shadow-[0px_4px_12px_rgba(0,0,0,0.1)] border border-[#EDEDED] overflow-hidden ${
            dropdownPosition.placement === 'up' ? 'origin-bottom' : 'origin-top'
          }`}
          style={{
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
            width: dropdownPosition.width === 'auto'
              ? 'auto'
              : `${dropdownPosition.width}px`,
          }}
        >
          {/* Поле поиска */}
          <div className="p-[8px] border-b border-[#EDEDED]">
            <div className="relative">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                className="absolute left-[8px] top-1/2 -translate-y-1/2 text-[#7F8899]"
              >
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                <path d="M20 20L16 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск отчёта..."
                className="w-full h-[36px] pl-[28px] pr-[8px] bg-[#F9FAFB] border-0 font-['Montserrat'] rounded-[4px] text-[12px] text-[#415170] placeholder:text-[#BCBCBC] focus:outline-none focus:ring-1 focus:ring-[#0177FB]"
              />
            </div>
          </div>

          {/* Список отчётов */}
          <div className="max-h-[200px] overflow-y-auto">
            {error ? (
              <div className="px-[12px] py-[16px] text-center font-['Montserrat'] text-[12px] text-[#FF4B55]">
                {error}
              </div>
            ) : isLoading ? (
              <div className="px-[12px] py-[16px] text-center font-['Montserrat'] text-[12px] text-[#BCBCBC]">
                Загрузка...
              </div>
            ) : filteredReports.length > 0 ? (
              filteredReports.map((report) => {
                const isSelected = report.id === value;
                return (
                  <button
                    key={report.id}
                    type="button"
                    onClick={() => handleSelect(report.id)}
                    className={`w-full flex items-center gap-[8px] px-[12px] py-[10px] font-['Montserrat'] text-[12px] text-left transition-colors ${
                      isSelected
                        ? 'bg-[#0177FB] text-white'
                        : 'text-[#415170] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    {/* Иконка отчёта */}
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      className={isSelected ? 'text-white' : 'text-[#7F8899]'}
                    >
                      <path
                        d="M9 12H15M9 16H15M17 21H7C5.89543 21 5 20.1046 5 19V5C5 3.89543 5.89543 3 7 3H12.5858C12.851 3 13.1054 3.10536 13.2929 3.29289L18.7071 8.70711C18.8946 8.89464 19 9.149 19 9.41421V19C19 20.1046 18.1046 21 17 21Z"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M13 3V8C13 8.55228 13.4477 9 14 9H19"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>

                    {/* Название */}
                    <span className="flex-1 truncate">{report.name}</span>

                    {/* Галочка для выбранного */}
                    {isSelected && (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path
                          d="M2 7L5.5 10.5L12 4"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-[12px] py-[16px] text-center font-['Montserrat'] text-[12px] text-[#BCBCBC]">
                {reports.length === 0 ? 'Нет доступных отчётов' : 'Ничего не найдено'}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default ReportDropdown;
