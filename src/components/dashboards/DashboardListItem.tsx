import React, { useState, useRef, useEffect } from 'react';
import { DashboardApi } from '../../types/dashboard';

interface DashboardListItemProps {
  dashboard: DashboardApi;
  index: number;
  onEdit: (id: number, name: string) => void;
  onDelete: (id: number) => void;
  onOpen: (id: number) => void;
}

export const DashboardListItem: React.FC<DashboardListItemProps> = ({
  dashboard,
  index,
  onEdit,
  onDelete,
  onOpen,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const formattedDate = new Date(dashboard.created).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div
      className="flex items-center justify-between px-[10px] h-[50px] bg-white border-b border-[#EBF2FF] hover:shadow-[0px_0px_4px_0px_#0177FB33] hover:relative hover:z-10 cursor-pointer"
      onClick={() => onOpen(dashboard.id)}
    >
      <div className="flex items-center gap-[10px] flex-grow">
        <div className="text-[#7685A1] w-[30px] h-[20px] text-center text-[14px]">
          {index + 1}
        </div>
        <div className="w-[1px] h-[22px] bg-[#EBF2FF]" />
        <div className="flex items-center gap-[12px]">
          <div className="font-medium text-[14px] text-[#464646]">
            {dashboard.name}
          </div>
          <div className="text-[12px] text-[#BCBCBC]">
            {formattedDate}
          </div>
        </div>
      </div>

      <div className="relative" ref={menuRef}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setIsMenuOpen(!isMenuOpen);
          }}
          className="w-[32px] h-[32px] flex items-center justify-center hover:bg-[#F6F6F6] rounded-[6px] transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="3" r="1.5" fill="#415170" />
            <circle cx="8" cy="8" r="1.5" fill="#415170" />
            <circle cx="8" cy="13" r="1.5" fill="#415170" />
          </svg>
        </button>

        {isMenuOpen && (
          <div className="absolute right-0 top-[36px] bg-white rounded-[8px] shadow-lg border border-[#EBF2FF] py-[4px] min-w-[160px] z-50">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit(dashboard.id, dashboard.name);
                setIsMenuOpen(false);
              }}
              className="w-full flex items-center gap-[8px] px-[12px] py-[8px] text-[14px] text-[#415170] hover:bg-[#F6F6F6] transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path
                  d="M11 4H4C3.46957 4 2.96086 4.21071 2.58579 4.58579C2.21071 4.96086 2 5.46957 2 6V20C2 20.5304 2.21071 21.0391 2.58579 21.4142C2.96086 21.7893 3.46957 22 4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M18.5 2.50001C18.8978 2.10219 19.4374 1.87869 20 1.87869C20.5626 1.87869 21.1022 2.10219 21.5 2.50001C21.8978 2.89784 22.1213 3.4374 22.1213 4.00001C22.1213 4.56262 21.8978 5.10219 21.5 5.50001L12 15L8 16L9 12L18.5 2.50001Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Переименовать
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(dashboard.id);
                setIsMenuOpen(false);
              }}
              className="w-full flex items-center gap-[8px] px-[12px] py-[8px] text-[14px] text-[#FF4B55] hover:bg-[#FFF0F0] transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path
                  d="M3 6H5H21"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6H19Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Удалить
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
