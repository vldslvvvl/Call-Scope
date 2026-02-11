import React from "react";

// Иконки для секций
export const HomeIcon: React.FC<{ color: string; size?: number }> = ({ color, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M3 9.12235C3 7.74929 3 7.06277 3.31152 6.49365C3.62304 5.92452 4.19217 5.57131 5.33042 4.86488L6.53042 4.12012C7.73363 3.37337 8.33524 3 9 3C9.66476 3 10.2664 3.37337 11.4696 4.12012L12.6696 4.86488C13.8078 5.57131 14.377 5.92452 14.6885 6.49365C15 7.06277 15 7.74929 15 9.12235V10.035C15 12.3755 15 13.5458 14.2971 14.2729C13.5941 15 12.4627 15 10.2 15H7.8C5.53726 15 4.40589 15 3.70294 14.2729C3 13.5458 3 12.3755 3 10.035V9.12235Z" stroke={color} />
    <path d="M10.8 12.6H7.19995" stroke={color} strokeLinecap="round" />
  </svg>
);

export const IntegrationsIcon: React.FC<{ color: string; size?: number }> = ({ color, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M13 8.39998C14.1308 8.23276 15 7.22742 15 6.01219C15 4.67996 13.9553 3.59998 12.6667 3.59998H5.33333C4.04467 3.59998 3 4.67996 3 6.01219C3 7.22742 3.86924 8.23277 5 8.39998" stroke={color} />
    <path d="M9.00005 5.40002V9.60002M9.00005 9.60002L10.2 8.20002M9.00005 9.60002L7.80005 8.20002" stroke={color} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4.80005 7.80002C4.80005 6.66865 4.80005 6.10297 5.15152 5.7515C5.50299 5.40002 6.06868 5.40002 7.20005 5.40002H10.8C11.9314 5.40002 12.4971 5.40002 12.8486 5.7515C13.2 6.10297 13.2 6.66865 13.2 7.80002V11.4C13.2 12.5314 13.2 13.0971 12.8486 13.4486C12.4971 13.8 11.9314 13.8 10.8 13.8H7.20005C6.06868 13.8 5.50299 13.8 5.15152 13.4486C4.80005 13.0971 4.80005 12.5314 4.80005 11.4V7.80002Z" stroke={color} />
    <path d="M4.80005 12H13.2" stroke={color} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const BalanceIcon: React.FC<{ color: string; size?: number }> = ({ color, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 15C12.3137 15 15 12.3137 15 9C15 5.68629 12.3137 3 9 3C5.68629 3 3 5.68629 3 9C3 9.95981 3.22537 10.867 3.62608 11.6715C3.73256 11.8853 3.76801 12.1296 3.70627 12.3604L3.34891 13.696C3.19377 14.2758 3.72421 14.8062 4.30401 14.6511L5.63963 14.2937C5.87036 14.232 6.11472 14.2674 6.32852 14.3739C7.13302 14.7746 8.04019 15 9 15Z" stroke={color} />
    <path d="M9.00005 11C9.66279 11 10.2 10.5523 10.2 9.99998C10.2 9.44769 9.66279 8.99998 9.00005 8.99998C8.33731 8.99998 7.80005 8.55226 7.80005 7.99998C7.80005 7.44769 8.33731 6.99998 9.00005 6.99998M9.00005 11C8.33731 11 7.80005 10.5523 7.80005 9.99998M9.00005 11V11.4M9.00005 6.59998V6.99998M9.00005 6.99998C9.66279 6.99998 10.2 7.44769 10.2 7.99998" stroke={color} strokeLinecap="round" />
  </svg>
);

export const PersonalIcon: React.FC<{ color: string; size?: number }> = ({ color, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="7.2" cy="7.2" r="1.2" stroke={color} />
    <path d="M9.60005 10.8C9.60005 11.4627 9.60005 12 7.20005 12C4.80005 12 4.80005 11.4627 4.80005 10.8C4.80005 10.1372 5.87457 9.59998 7.20005 9.59998C8.52553 9.59998 9.60005 10.1372 9.60005 10.8Z" stroke={color} />
    <path d="M3 8.99995C3 6.73721 3 5.60584 3.70294 4.90289C4.40589 4.19995 5.53726 4.19995 7.8 4.19995H10.2C12.4627 4.19995 13.5941 4.19995 14.2971 4.90289C15 5.60584 15 6.73721 15 8.99995C15 11.2627 15 12.3941 14.2971 13.097C13.5941 13.8 12.4627 13.8 10.2 13.8H7.8C5.53726 13.8 4.40589 13.8 3.70294 13.097C3 12.3941 3 11.2627 3 8.99995Z" stroke={color} />
    <path d="M13.2 9H10.8" stroke={color} strokeLinecap="round" />
    <path d="M13.2 7.19995H10.2" stroke={color} strokeLinecap="round" />
    <path d="M13.2 10.8H11.4" stroke={color} strokeLinecap="round" />
  </svg>
);

// Интерфейс для секции
export interface SectionConfig {
  path: string;
  label: string;
  icon: React.ComponentType<{ color: string; size?: number }>;
}

// Конфигурация всех секций
export const sectionsConfig: SectionConfig[] = [
  { path: "/company/overview", label: "Моя компания", icon: HomeIcon },
  { path: "/company/integrations", label: "Интеграции", icon: IntegrationsIcon },
  { path: "/company/partner", label: "Партнерская программа", icon: BalanceIcon },
  { path: "/company/profile", label: "Личные данные", icon: PersonalIcon },
];

// Функция для получения конфигурации секции по пути
export const getSectionConfig = (pathname: string): SectionConfig | null => {
  return sectionsConfig.find(section => section.path === pathname) || null;
};

// Функция для получения иконки секции
export const getSectionIcon = (pathname: string, color: string, size?: number): React.ReactNode => {
  const config = getSectionConfig(pathname);
  if (!config) return null;
  
  const IconComponent = config.icon;
  return <IconComponent color={color} size={size} />;
};

// Функция для получения названия секции
export const getSectionLabel = (pathname: string): string => {
  const config = getSectionConfig(pathname);
  return config?.label || "Компания";
};
