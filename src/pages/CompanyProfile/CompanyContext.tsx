import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
} from "react";
import { useSearchParams } from "react-router-dom";
import { fetchCompanyById } from "../../services/demo/userService";
import type { UserCompany } from "../../services/userService";
import { useAuth } from "../../utils/AuthContext";
import { useAdminCompany } from "../../utils/AdminCompanyContext";
import { logger } from "../../utils/logger";

interface CompanyContextType {
  company: UserCompany | null;
  isLoading: boolean;
  error: string | null;
  refetchCompany: () => Promise<void>;
}

const CompanyContext = createContext<CompanyContextType | undefined>(undefined);

interface CompanyProviderProps {
  children: ReactNode;
}

export const CompanyProvider: React.FC<CompanyProviderProps> = ({
  children,
}) => {
  const [company, setCompany] = useState<UserCompany | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const { userData } = useAuth();
  const { selectedCompanyId: adminCompanyId, isAdminMode } = useAdminCompany();

  // Получаем company_id: для суперадминов из контекста, иначе из URL или userData
  const getCompanyId = useCallback((): number | null => {
    // Для суперадминов используем компанию из AdminCompanyContext
    if (isAdminMode && adminCompanyId) {
      return parseInt(adminCompanyId, 10);
    }

    // Сначала проверяем URL параметр
    const companyIdFromUrl = searchParams.get("company_id");
    if (companyIdFromUrl) {
      const parsedId = parseInt(companyIdFromUrl, 10);
      if (!isNaN(parsedId)) {
        return parsedId;
      }
    }

    // Если в URL нет, берем из userData
    if (userData?.company_id) {
      return userData.company_id;
    }

    return null;
  }, [searchParams, userData, adminCompanyId, isAdminMode]);

  // Функция для загрузки данных компании
  const loadCompany = useCallback(async () => {
    const companyId = getCompanyId();

    if (!companyId) {
      setError("ID компании не найден");
      setIsLoading(false);
      return;
    }

    // Проверяем, не загружена ли уже эта компания
    if (company && company.id === companyId) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const companyData = await fetchCompanyById(companyId);

      setCompany(companyData);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Ошибка при загрузке компании";
      logger.error("[CompanyContext] Ошибка загрузки компании:", err);
      setError(errorMessage);
      setCompany(null);
    } finally {
      setIsLoading(false);
    }
  }, [getCompanyId, company]);

  // Функция для принудительного обновления данных компании
  const refetchCompany = useCallback(async () => {
    const companyId = getCompanyId();

    if (!companyId) {
      return;
    }

    try {
      const companyData = await fetchCompanyById(companyId);
      setCompany(companyData);
    } catch (err) {
      logger.error("[CompanyContext refetch] Ошибка обновления компании:", err);
      // Не сбрасываем компанию при ошибке, оставляем старые данные
    }
  }, [getCompanyId]);

  // Загружаем компанию при монтировании или изменении company_id
  useEffect(() => {
    const companyId = getCompanyId();
    
    // Если company_id изменился, загружаем новые данные
    if (companyId && (!company || company.id !== companyId)) {
      loadCompany();
    }
  }, [getCompanyId, loadCompany, company]);

  return (
    <CompanyContext.Provider
      value={{
        company,
        isLoading,
        error,
        refetchCompany,
      }}
    >
      {children}
    </CompanyContext.Provider>
  );
};

export const useCompany = (): CompanyContextType => {
  const context = useContext(CompanyContext);
  if (context === undefined) {
    throw new Error("useCompany must be used within a CompanyProvider");
  }
  return context;
};

