import React, { useState, useEffect } from "react";
import infoIcon from "../../assets/icons/info.svg";
import InfoModal from "../InfoModal";
import ToggleSwitch from "../ui/ToggleSwitch";

interface AnalysisExportSectionProps {
  writeNote?: boolean;
  setWriteNote?: (value: boolean) => void;
}

const AnalysisExportSection: React.FC<AnalysisExportSectionProps> = ({
  writeNote = false,
  setWriteNote,
}) => {
  const [showNoteInfoModal, setShowNoteInfoModal] = useState(false);
  const [isWriteNoteEnabled, setIsWriteNoteEnabled] = useState(writeNote);

  useEffect(() => {
    setIsWriteNoteEnabled(writeNote);
  }, [writeNote]);

  const handleWriteNoteToggle = () => {
    const newValue = !isWriteNoteEnabled;
    setIsWriteNoteEnabled(newValue);
    if (setWriteNote && typeof setWriteNote === "function") {
      setWriteNote(newValue);
    }
  };

  return (
    <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
      <div className="flex justify-between items-center">
        <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
          Выгрузка анализа
        </h3>
      </div>

      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>

      {/* Секция для write_note */}
      <div className="flex items-center gap-[10px]">
        <span className="font-['Montserrat'] font-medium text-[14px] text-[#415170] leading-[100%]">
          Выгружать анализ примечанием в CRM
        </span>
        <div
          className="relative"
          onMouseEnter={() => setShowNoteInfoModal(true)}
          onMouseLeave={() => setShowNoteInfoModal(false)}
        >
          <img
            src={infoIcon}
            alt="Информация"
            className="w-[14px] h-[14px] ml-[5px] cursor-pointer"
          />
          <InfoModal
            text="При включении этой опции результаты анализа звонка будут автоматически добавляться в CRM в виде примечания к соответствующей сущности."
            isVisible={showNoteInfoModal}
          />
        </div>
        <ToggleSwitch
          isOn={isWriteNoteEnabled}
          onToggle={handleWriteNoteToggle}
        />
      </div>
    </div>
  );
};

export default AnalysisExportSection;
