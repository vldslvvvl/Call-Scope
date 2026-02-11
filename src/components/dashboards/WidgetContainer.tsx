import React, { useState, useRef, useEffect } from 'react';
import { DashboardWidgetApi } from '../../types/dashboard';

interface WidgetContainerProps {
  widget: DashboardWidgetApi;
  isEditing: boolean;
  onDelete: () => void;
  onEdit?: () => void;
  children: React.ReactNode;
}

export const WidgetContainer: React.FC<WidgetContainerProps> = ({
  widget,
  isEditing,
  onDelete,
  onEdit,
  children,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Закрываем меню при сбросе режима редактирования
  useEffect(() => {
    if (!isEditing) {
      setIsMenuOpen(false);
    }
  }, [isEditing]);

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
      className={`h-full bg-white rounded-[8px] shadow-sm overflow-hidden relative ${
        isEditing ? 'widget-editing' : ''
      }`}
      data-widget-id={widget.id}
    >
      <div className="flex flex-col h-full pt-[20px] pb-[20px] pl-[20px] pr-[20px]">
        {/* Content */}
        <div className="flex-1 min-h-0 overflow-hidden">
          {children}
        </div>
      </div>

      {/* Drag-handle и меню - абсолютно позиционированы поверх контента */}
      {isEditing && (
        <>
          {/* Drag handle - слева от заголовка */}
          <div className="absolute top-[20px] left-[20px] widget-drag-handle p-[4px] hover:bg-[#F6F6F6] rounded-[4px] transition-colors cursor-grab bg-white">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <circle cx="3" cy="3" r="1" fill="#BCBCBC" />
              <circle cx="9" cy="3" r="1" fill="#BCBCBC" />
              <circle cx="3" cy="6" r="1" fill="#BCBCBC" />
              <circle cx="9" cy="6" r="1" fill="#BCBCBC" />
              <circle cx="3" cy="9" r="1" fill="#BCBCBC" />
              <circle cx="9" cy="9" r="1" fill="#BCBCBC" />
            </svg>
          </div>

          {/* Menu - справа от заголовка */}
          <div className="absolute top-[20px] right-[20px]" ref={menuRef}>
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="w-[20px] h-[20px] flex items-center justify-center hover:bg-[#F6F6F6] rounded-[4px] transition-colors bg-white"
            >
              <svg width="12" height="3" viewBox="0 0 12 3" fill="none">
                <circle cx="1.5" cy="1.5" r="1.25" fill="#67758F" />
                <circle cx="6" cy="1.5" r="1.25" fill="#67758F" />
                <circle cx="10.5" cy="1.5" r="1.25" fill="#67758F" />
              </svg>
            </button>

            {isMenuOpen && (
              <div className="absolute right-0 top-[28px] bg-white rounded-[8px] shadow-lg border border-[#EBF2FF] py-[4px] min-w-[120px] z-50">
                {onEdit && (
                  <button
                    onClick={() => {
                      onEdit();
                      setIsMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-[8px] px-[12px] py-[8px] text-[14px] text-[#415170] hover:bg-[#F6F6F6] transition-colors"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M11 4H4C3.46957 4 2.96086 4.21071 2.58579 4.58579C2.21071 4.96086 2 5.46957 2 6V20C2 20.5304 2.21071 21.0391 2.58579 21.4142C2.96086 21.7893 3.46957 22 4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M18.5 2.50001C18.8978 2.10219 19.4374 1.87869 20 1.87869C20.5626 1.87869 21.1022 2.10219 21.5 2.50001C21.8978 2.89784 22.1213 3.43739 22.1213 4.00001C22.1213 4.56262 21.8978 5.10219 21.5 5.50001L12 15L8 16L9 12L18.5 2.50001Z"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    Редактировать
                  </button>
                )}
                <button
                  onClick={() => {
                    onDelete();
                    setIsMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-[8px] px-[12px] py-[8px] text-[14px] text-[#FF4B55] hover:bg-[#FFF0F0] transition-colors"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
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
        </>
      )}
    </div>
  );
};
