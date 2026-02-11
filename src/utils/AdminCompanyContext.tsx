import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
} from "react";
import { useAuth } from "./AuthContext";

// Интерфейс для компании (дублируем чтобы избежать циклических зависимостей)
export interface AdminCompany {
  id: number;
  name: string;
  seconds_balance?: number;
}

interface AdminCompanyContextType {
  // ID выбранной компании (string для совместимости с API)
  selectedCompanyId: string | null;
  // Данные выбранной компании
  selectedCompanyData: AdminCompany | null;
  // Устанавливает выбранную компанию
  setSelectedCompany: (companyId: string, companyData?: AdminCompany) => void;
  // Сбрасывает к компании по умолчанию (из профиля)
  resetToDefault: () => void;
  // true если пользователь суперадмин (is_admin === true)
  isAdminMode: boolean;
}

const AdminCompanyContext = createContext<AdminCompanyContextType | undefined>(
  undefined
);

interface AdminCompanyProviderProps {
  children: ReactNode;
}

export const AdminCompanyProvider: React.FC<AdminCompanyProviderProps> = ({
  children,
}) => {
  const { userData } = useAuth();
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [selectedCompanyData, setSelectedCompanyData] = useState<AdminCompany | null>(null);

  // Проверяем, является ли пользователь суперадмином
  const isAdminMode = userData?.is_admin === true;

  // Инициализируем компанию по умолчанию при загрузке userData
  useEffect(() => {
    if (isAdminMode && userData?.company_id && !selectedCompanyId) {
      setSelectedCompanyId(userData.company_id.toString());
      // Устанавливаем базовые данные компании из профиля
      if (userData.company_name) {
        setSelectedCompanyData({
          id: userData.company_id,
          name: userData.company_name,
        });
      }
    }
  }, [isAdminMode, userData?.company_id, userData?.company_name, selectedCompanyId]);

  // Сбрасываем выбор при выходе из режима админа
  useEffect(() => {
    if (!isAdminMode) {
      setSelectedCompanyId(null);
      setSelectedCompanyData(null);
    }
  }, [isAdminMode]);

  const setSelectedCompany = useCallback(
    (companyId: string, companyData?: AdminCompany) => {
      if (!isAdminMode) return;

      setSelectedCompanyId(companyId);
      if (companyData) {
        setSelectedCompanyData(companyData);
      }
    },
    [isAdminMode]
  );

  const resetToDefault = useCallback(() => {
    if (!isAdminMode || !userData?.company_id) return;

    setSelectedCompanyId(userData.company_id.toString());
    if (userData.company_name) {
      setSelectedCompanyData({
        id: userData.company_id,
        name: userData.company_name,
      });
    } else {
      setSelectedCompanyData(null);
    }
  }, [isAdminMode, userData?.company_id, userData?.company_name]);

  const value: AdminCompanyContextType = {
    selectedCompanyId,
    selectedCompanyData,
    setSelectedCompany,
    resetToDefault,
    isAdminMode,
  };

  return (
    <AdminCompanyContext.Provider value={value}>
      {children}
    </AdminCompanyContext.Provider>
  );
};

// Хук для использования контекста
export const useAdminCompany = (): AdminCompanyContextType => {
  const context = useContext(AdminCompanyContext);
  if (context === undefined) {
    throw new Error(
      "useAdminCompany must be used within an AdminCompanyProvider"
    );
  }
  return context;
};

export default AdminCompanyContext;
