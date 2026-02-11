import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
} from "react";

interface CompanyHeaderContextType {
  headerButtons: React.ReactNode | null;
  setHeaderButtons: (buttons: React.ReactNode | null) => void;
}

const CompanyHeaderContext = createContext<CompanyHeaderContextType | undefined>(undefined);

interface CompanyHeaderProviderProps {
  children: ReactNode;
}

export const CompanyHeaderProvider: React.FC<CompanyHeaderProviderProps> = ({
  children,
}) => {
  const [headerButtons, setHeaderButtons] = useState<React.ReactNode | null>(null);

  return (
    <CompanyHeaderContext.Provider
      value={{
        headerButtons,
        setHeaderButtons,
      }}
    >
      {children}
    </CompanyHeaderContext.Provider>
  );
};

export const useCompanyHeader = (): CompanyHeaderContextType => {
  const context = useContext(CompanyHeaderContext);
  if (context === undefined) {
    throw new Error("useCompanyHeader must be used within a CompanyHeaderProvider");
  }
  return context;
};

