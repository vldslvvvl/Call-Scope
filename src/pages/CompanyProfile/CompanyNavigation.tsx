import React from "react";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { sectionsConfig, getSectionIcon } from "./sectionsConfig";

/**
 * Компонент навигации для профиля компании
 * Отображается справа от основного контента
 */
const CompanyNavigation: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const handleNavigate = (path: string) => {
    // Сохраняем company_id из URL при навигации
    const companyId = searchParams.get("company_id");
    if (companyId) {
      navigate(`${path}?company_id=${companyId}`);
    } else {
      navigate(path);
    }
  };

  // Функция для получения иконки по пути
  const getIcon = (path: string, isActive: boolean) => {
    const color = isActive ? "#FFFFFF" : "#67758F";
    return getSectionIcon(path, color, 18);
  };

  // Группировка пунктов меню по категориям
  const menuCategories = [
    {
      title: "Кабинет компании",
      items: sectionsConfig.filter(section =>
        ["/company/overview", "/company/integrations"].includes(section.path)
      ),
    },
    {
      title: "Партнерская программа",
      items: sectionsConfig.filter(section => section.path === "/company/partner"),
    },
    {
      title: "Профиль",
      items: sectionsConfig.filter(section => section.path === "/company/profile"),
    },
  ];

  return (
    <nav
      className="bg-[#FAFAFA] p-[10px] min-w-[220px] h-full"
      style={{
        boxShadow: "0px 0px 4px 0px rgba(1, 119, 251, 0.2)", borderRadius: "0 10px 10px 0",
      }}
    >
      {menuCategories.map((category, categoryIndex) => (
        <div key={categoryIndex} className={`${categoryIndex > 0 ? "mt-6" : ""} border-b border-[#EBEDF1]`}>
          <h3 className="font-['Montserrat'] font-medium text-[12px] leading-[100%] tracking-[0.4px] text-[#415170] mt-[10px] ml-[7px] mb-[10px]">
            {category.title}
          </h3>
          <ul className="space-y-1">
            {category.items.map((item) => {
              // Проверяем активность без учета query параметров
              const isActive = location.pathname === item.path;
              return (
                <li key={item.path}>
                  <button
                    onClick={() => handleNavigate(item.path)}
                    className={`
                      w-full text-left p-[6px] rounded-lg transition-colors
                      font-['Montserrat'] font-medium text-[14px]
                      flex items-center gap-[8px]
                      ${
                        isActive
                          ? "bg-[#0177FB] text-white"
                          : "text-[#67758F] hover:bg-[#F3F7FF]"
                      }
                    `}
                  >
                    {getIcon(item.path, isActive)}
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
};

export default CompanyNavigation;