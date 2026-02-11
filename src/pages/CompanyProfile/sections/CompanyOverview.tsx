import React from "react";
import CompanyDataWidget from "../widgets/CompanyDataWidget";
import BalanceWidget from "../widgets/BalanceWidget";
import UsersTableWidget from "../widgets/UsersTableWidget";

/**
 * Страница обзора компании "Моя компания"
 * Объединяет три виджета: Данные компании, Баланс и Пользователи
 */
const CompanyOverview: React.FC = () => {
  return (
    <div className="space-y-[10px]">
      {/* Первая строка: Данные компании + Баланс */}
      <div className="flex gap-[10px]">
        <div className="flex-1 min-w-0">
          <CompanyDataWidget />
        </div>
        <div className="flex-shrink-0 min-w-[300px]">
          <BalanceWidget />
        </div>
      </div>

      {/* Вторая строка: Таблица пользователей */}
      <UsersTableWidget />
    </div>
  );
};

export default CompanyOverview;
