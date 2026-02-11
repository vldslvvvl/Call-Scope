import React, { useEffect } from "react";
import communicationIcon from "../../../assets/icons/modals/Communication.svg";
import archiveIcon from "../../../assets/icons/modals/archive.svg";

interface TaskActionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  position: { x: number; y: number } | null;
  onDelete: () => void;
  onTranscribe: () => void;
  onArchive: () => void;
  onHistory: () => void;
  isArchived?: boolean;
}

export const TaskActionsModal: React.FC<TaskActionsModalProps> = ({
  isOpen,
  onClose,
  position,
  //onDelete,
  onTranscribe,
  onArchive,
  //onHistory,
  isArchived = false,
}) => {
  useEffect(() => {
    if (isOpen) {
      const handleClickOutside = (event: MouseEvent) => {
        const target = event.target as HTMLElement;
        if (!target.closest(".task-actions-modal")) {
          onClose();
        }
      };

      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen, onClose]);

  if (!isOpen || !position) return null;

  return (
    <div
      className="task-actions-modal fixed bg-white border border-[#EFF6FF] rounded-[8px] z-50 overflow-hidden"
      style={{
        left: position.x,
        top: position.y - 30,
        width: "205px",
      }}
    >
      <button
        onClick={onTranscribe}
        className="w-full h-[36px] px-[10px] flex items-center gap-[6px] hover:bg-[#F8F9FA] transition-colors"
      >
        <img
          src={communicationIcon}
          alt="Транскрибация"
          className="w-[16px] h-[16px]"
        />
        <span className="font-['Montserrat'] font-medium text-[12px] text-[#415170]">
          Транскрибация звонка
        </span>
      </button>
      <div className="w-full h-[1px] bg-[#EBF2FF] ml-[32px] mr-[10px]"></div>

      <button
        onClick={onArchive}
        className="w-full h-[36px] px-[10px] flex items-center gap-[6px] hover:bg-[#F8F9FA] transition-colors"
      >
        <img
          src={archiveIcon}
          alt={isArchived ? "Разархивировать" : "Архивировать"}
          className="w-[16px] h-[16px]"
          style={{
            filter: isArchived
              ? "invert(45%) sepia(84%) saturate(7343%) hue-rotate(200deg) brightness(98%) contrast(101%)"
              : undefined,
          }}
        />
        <span className="font-['Montserrat'] font-medium text-[12px] text-[#415170]">
          {isArchived ? "Разархивировать звонок" : "Архивировать звонок"}
        </span>
      </button>
    </div>
  );
};
