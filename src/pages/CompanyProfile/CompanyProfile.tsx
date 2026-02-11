import React, { useState } from "react";
import { Routes, Route, Navigate, useSearchParams } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import CompanyNavigation from "./CompanyNavigation";
import CompanyHeader from "./CompanyHeader";
import { CompanyProvider } from "./CompanyContext";
import { CompanyHeaderProvider } from "./CompanyHeaderContext";
import {
  CompanyPartner,
  CompanyIntegrations,
  CompanyProfileData,
  CompanyOverview,
} from "./sections";

/**
 * Компонент Navigate с сохранением search параметров
 */
const NavigatePreservingSearch: React.FC<{ to: string; replace?: boolean }> = ({ to, replace }) => {
  const [searchParams] = useSearchParams();
  const search = searchParams.toString();
  const toWithSearch = search ? `${to}?${search}` : to;
  return <Navigate to={toWithSearch} replace={replace} />;
};

/**
 * Главный компонент профиля компании
 * Содержит вложенный роутинг для всех секций профиля
 */
const CompanyProfile: React.FC = () => {
  const [activeMenu, setActiveMenu] = useState("settings");

  return (
    <CompanyProvider>
      <CompanyHeaderProvider>
      <div className="flex h-screen bg-[#f9f9f9]">
        {/* Левый сайдбар */}
        <Sidebar onMenuChange={setActiveMenu} activeMenu={activeMenu} />
        <div className="h-full mt-[10px]">
            <CompanyNavigation />
          </div>
        {/* Основной контент */}
        <div className="flex-1 flex overflow-hidden">
          {/* Контент страницы */}
          <div className="flex-1 overflow-y-auto pt-[10px] px-[10px]">
            {/* Шапка с названием компании */}
            <CompanyHeader />

            <Routes>
              {/* Перенаправление на обзор по умолчанию */}
              <Route index element={<NavigatePreservingSearch to="overview" replace />} />

              {/* Страница обзора "Моя компания" */}
              <Route path="overview" element={<CompanyOverview />} />

              {/* Секция Партнерская программа */}
              <Route path="partner" element={<CompanyPartner />} />

              {/* Секция Интеграции */}
              <Route path="integrations" element={<CompanyIntegrations />} />

              {/* Секция Личные данные */}
              <Route path="profile" element={<CompanyProfileData />} />

              {/* Перенаправление на обзор, если маршрут не найден */}
              <Route path="*" element={<NavigatePreservingSearch to="overview" replace />} />
            </Routes>
          </div>
        </div>
      </div>
      </CompanyHeaderProvider>
    </CompanyProvider>
  );
};

export default CompanyProfile;

