import React from 'react';
import { DashboardApi } from '../../types/dashboard';
import { DashboardListItem } from './DashboardListItem';

interface DashboardsListProps {
  dashboards: DashboardApi[];
  isLoading: boolean;
  onEdit: (id: number, name: string) => void;
  onDelete: (id: number) => void;
  onOpen: (id: number) => void;
}

export const DashboardsList: React.FC<DashboardsListProps> = ({
  dashboards,
  isLoading,
  onEdit,
  onDelete,
  onOpen,
}) => {
  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-[40px]">
        <svg
          className="animate-spin h-8 w-8 text-[#0177FB]"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      </div>
    );
  }

  if (dashboards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-[60px] bg-white rounded-[8px]">
        <svg
          width="64"
          height="64"
          viewBox="0 0 24 24"
          fill="none"
          className="mb-[16px] text-[#BCBCBC]"
        >
          <rect
            x="3"
            y="3"
            width="7"
            height="7"
            rx="1"
            stroke="currentColor"
            strokeWidth="2"
          />
          <rect
            x="14"
            y="3"
            width="7"
            height="7"
            rx="1"
            stroke="currentColor"
            strokeWidth="2"
          />
          <rect
            x="3"
            y="14"
            width="7"
            height="7"
            rx="1"
            stroke="currentColor"
            strokeWidth="2"
          />
          <rect
            x="14"
            y="14"
            width="7"
            height="7"
            rx="1"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
        <p className="text-[#7F8899] text-[14px] mb-[4px]">
          У вас пока нет дашбордов
        </p>
        <p className="text-[#BCBCBC] text-[12px]">
          Создайте первый дашборд, чтобы начать работу
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col rounded-[8px] overflow-hidden">
      <div className="flex-1 overflow-y-auto rounded-[8px]">
        {dashboards.map((dashboard, index) => (
          <DashboardListItem
            key={dashboard.id}
            dashboard={dashboard}
            index={index}
            onEdit={onEdit}
            onDelete={onDelete}
            onOpen={onOpen}
          />
        ))}
      </div>
    </div>
  );
};
