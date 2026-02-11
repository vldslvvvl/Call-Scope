import React, { useState, useEffect } from "react";
import { TabItem } from "../ui/TabSelector";
import TabSelector from "../ui/TabSelector";
import NumberDropdown from "../NumberDropdown";
import infoIcon from "../../assets/icons/info.svg";
import InfoModal from "../InfoModal";
import ToggleSwitch from "../ui/ToggleSwitch";

interface DealConfigSectionProps {
  dealTabs: TabItem[];
  activeDealTab: string;
  setActiveDealTab: (tab: string) => void;
  selectedNumber: number;
  setSelectedNumber: (num: number) => void;
  writeNote?: boolean;
  setWriteNote?: (value: boolean) => void;
}

const DealConfigSection: React.FC<DealConfigSectionProps> = ({
  dealTabs,
  activeDealTab,
  setActiveDealTab,
  selectedNumber,
  setSelectedNumber,
  writeNote = false,
  setWriteNote,
}) => {
  const [showInfoModal, setShowInfoModal] = useState(false);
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
          Настройки интеграций
        </h3>
      </div>

      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>

      <div className="flex items-center mb-[15px]">
        <div className="font-['Montserrat'] font-semibold text-[12px] text-[#415170] ml-[6px] leading-[100%]">
          Настройка определения сделки
        </div>
        <div
          className="relative"
          onMouseEnter={() => setShowInfoModal(true)}
          onMouseLeave={() => setShowInfoModal(false)}
        >
          <img
            src={infoIcon}
            alt="Информация"
            className="w-[14px] h-[14px] ml-[5px] cursor-pointer"
          />
          <InfoModal
            text="Звонки в AmoCRM чаще всего привязаны к сущности контакт (или компания). Система определяет сделку автоматически по следующей логике: <br><br><b>Первая</b> — первая созданная у контакта сделка. <br><b>Последняя</b> — последняя созданная у контакта сделка.<br><b>Конкретный номер</b> — возможность выбрать сделку по её номеру."
            isVisible={showInfoModal}
          />
        </div>
      </div>

      <div className="flex items-center gap-[20px] mb-[20px]">
        {/* Табы */}
        <TabSelector
          tabs={dealTabs}
          activeTab={activeDealTab}
          onChange={setActiveDealTab}
        />

        {/* Дропдаун с числами, который отображается, только если выбран таб "Конкретный номер" */}
        {activeDealTab === "specific" && (
          <div className="w-[80px]">
            <NumberDropdown
              value={selectedNumber}
              onChange={setSelectedNumber}
            />
          </div>
        )}
      </div>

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

export default DealConfigSection;
