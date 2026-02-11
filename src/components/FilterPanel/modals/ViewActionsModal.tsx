import React, { useEffect } from "react";
import editIcon from "../../../assets/icons/edit.svg";
import deleteIcon from "../../../assets/icons/delete.svg";
import downloadIcon from "../../../assets/icons/profile/download.svg";

interface ViewActionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  position: { x: number; y: number } | null;
  onRename: () => void;
  onExport: () => void;
  onDelete: () => void;
}

export const ViewActionsModal: React.FC<ViewActionsModalProps> = ({
  isOpen,
  onClose,
  position,
  onRename,
  onExport,
  onDelete,
}) => {
  useEffect(() => {
    if (isOpen) {
      const handleClickOutside = (event: MouseEvent) => {
        const target = event.target as HTMLElement;
        if (!target.closest(".view-actions-modal")) {
          onClose();
        }
      };

      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen, onClose]);

  if (!isOpen || !position) {
    return null;
  }

  return (
    <div
      className="view-actions-modal fixed bg-white border border-[#EFF6FF] rounded-[8px] overflow-hidden shadow-[0px_0px_4px_0px_#41517033];
"
      style={{
        left: position.x,
        top: position.y,
        width: "180px",
        zIndex: 60, // Должен быть выше, чем z-index FilterPanel (99999)
      }}
    >
      <button
        onClick={onRename}
        className="w-full h-[36px] px-[10px] flex items-center gap-[8px] hover:bg-[#F8F9FA] transition-colors"
      >
        <img
          src={editIcon}
          alt="Изменить"
          className="w-[16px] h-[16px] flex-shrink-0"
        />
        <span className="font-['Montserrat'] font-medium text-[12px] text-[#415170]">
          Изменить название
        </span>
      </button>
      <div className="w-full h-[1px] bg-[#EBF2FF]"></div>

      <button
        onClick={onExport}
        className="w-full h-[36px] px-[10px] flex items-center gap-[8px] hover:bg-[#F8F9FA] transition-colors"
      >
        <img
          src={downloadIcon}
          alt="Экспорт в CSV"
          className="w-[16px] h-[16px] flex-shrink-0"
        />
        <span className="font-['Montserrat'] font-medium text-[12px] text-[#415170]">
          Экспорт в CSV
        </span>
      </button>
      <div className="w-full h-[1px] bg-[#EBF2FF]"></div>

      <button
        onClick={onDelete}
        className="w-full h-[36px] px-[10px] flex items-center gap-[8px] hover:bg-[#FEF2F2] transition-colors"
      >
        <img
          src={deleteIcon}
          alt="Удалить"
          className="w-[16px] h-[16px] flex-shrink-0"
        />
        <span className="font-['Montserrat'] font-medium text-[12px] text-[#415170]">
          Удалить
        </span>
      </button>
    </div>
  );
};
