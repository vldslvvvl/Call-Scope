import React, { useEffect } from "react";
import colSettingsIcon from "../../../assets/icons/reports/col_settings.svg";
import addLeftIcon from "../../../assets/icons/reports/add_left.svg";
import addRightIcon from "../../../assets/icons/reports/add_right.svg";
import summarizationIcon from "../../../assets/icons/summarization.svg";

interface ColumnContextMenuProps {
  isOpen: boolean;
  position: { x: number; y: number } | null;
  onClose: () => void;
  onSettings: () => void;
  onCreateLeft: () => void;
  onCreateRight: () => void;
  onDelete: () => void;
  isSystemColumn?: boolean;
  onSummarization?: () => void;
  isSummarizationAvailable?: boolean;
  isQuestionsLimitExceeded?: boolean;
  isAdmin?: boolean;
}

export const ColumnContextMenu: React.FC<ColumnContextMenuProps> = ({
  isOpen,
  position,
  onClose,
  onSettings,
  onCreateLeft,
  onCreateRight,
  onDelete,
  isSystemColumn = false,
  onSummarization,
  isSummarizationAvailable = false,
  isQuestionsLimitExceeded = false,
  isAdmin = false,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".column-context-menu")) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [isOpen, onClose]);

  if (!isOpen || !position) return null;
  return (
    <div
      className="column-context-menu fixed z-[10001] bg-white border border-[#EBEDF1] rounded-[8px] shadow-lg min-w-[205px]"
      style={{ left: position.x, top: position.y }}
    >
      <button
        onClick={onSettings}
        className="w-full px-[12px] py-[8px] text-left text-[12px] font-['Montserrat'] text-[#415170] hover:bg-[#F6F6F6] transition-colors flex items-center gap-[8px]"
      >
        <img
          src={colSettingsIcon}
          alt="Настройки"
          className="w-[16px] h-[16px]"
        />
        Настройки
      </button>
      {isAdmin && (
        <>
          <div className="border-t border-[#EBEDF1]"></div>
          <button
            onClick={isQuestionsLimitExceeded ? undefined : onCreateRight}
            disabled={isQuestionsLimitExceeded}
            className={`w-full px-[12px] py-[8px] text-left text-[12px] font-['Montserrat'] transition-colors flex items-center gap-[8px] ${
              isQuestionsLimitExceeded
                ? "text-[#7685A1] cursor-not-allowed opacity-60"
                : "text-[#415170] hover:bg-[#F6F6F6] cursor-pointer"
            }`}
          >
            <img
              src={addRightIcon}
              alt="Создать справа"
              className={`w-[16px] h-[16px] ${isQuestionsLimitExceeded ? "opacity-60" : ""}`}
            />
            Создать справа
          </button>
          <button
            onClick={isQuestionsLimitExceeded ? undefined : onCreateLeft}
            disabled={isQuestionsLimitExceeded}
            className={`w-full px-[12px] py-[8px] text-left text-[12px] font-['Montserrat'] transition-colors flex items-center gap-[8px] ${
              isQuestionsLimitExceeded
                ? "text-[#7685A1] cursor-not-allowed opacity-60"
                : "text-[#415170] hover:bg-[#F6F6F6] cursor-pointer"
            }`}
          >
            <img
              src={addLeftIcon}
              alt="Создать слева"
              className={`w-[16px] h-[16px] ${isQuestionsLimitExceeded ? "opacity-60" : ""}`}
            />
            Создать слева
          </button>
        </>
      )}
      {onSummarization && isSummarizationAvailable && (
        <>
          <div className="border-t border-[#EBEDF1]"></div>
          <button
            onClick={onSummarization}
            className="w-full px-[12px] py-[8px] text-left text-[12px] font-['Montserrat'] text-[#415170] hover:bg-[#F6F6F6] transition-colors flex items-center gap-[8px]"
          >
            <img
              src={summarizationIcon}
              alt="Саммаризация"
              className="w-[16px] h-[16px]"
            />
            Саммаризация
          </button>
        </>
      )}
      {!isSystemColumn && (
        <>
          <div className="border-t border-[#EBEDF1]"></div>
          <button
            onClick={onDelete}
            className="w-full px-[12px] py-[8px] text-left text-[12px] font-['Montserrat'] text-[#FF4B55] hover:bg-[#FFF0F0] transition-colors"
          >
            Удалить
          </button>
        </>
      )}
    </div>
  );
};
