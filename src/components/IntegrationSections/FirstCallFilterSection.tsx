import React, { useState } from "react";
import infoIcon from "../../assets/icons/info.svg";
import Switch from "../ui/Switch";
import InfoModal from "../InfoModal";

interface FirstCallFilterSectionProps {
  isFirstCallOnly: boolean;
  setIsFirstCallOnly: (value: boolean) => void;
}

const FirstCallFilterSection: React.FC<FirstCallFilterSectionProps> = ({
  isFirstCallOnly,
  setIsFirstCallOnly,
}) => {
  const [showInfoModal, setShowInfoModal] = useState(false);

  return (
    <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
      <div className="flex justify-between items-center">
        <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
          Фильтр первого звонка
        </h3>
      </div>

      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>

      <div className="flex items-center gap-[10px]">
        <span className="font-['Montserrat'] font-medium text-[14px] text-[#415170] leading-[100%]">
          Анализировать только первый звонок
        </span>
        <div
          className="relative" // Контейнер для иконки и окна
          onMouseEnter={() => setShowInfoModal(true)}
          onMouseLeave={() => setShowInfoModal(false)}
        >
          <img
            src={infoIcon}
            alt="Информация"
            className="w-[14px] h-[14px] ml-[5px] cursor-pointer"
          />
          <InfoModal
            text="Если вы хотите анализировать только первый звонок, то включите этот фильтр. Если вы хотите анализировать все звонки, то выключите этот фильтр."
            isVisible={showInfoModal}
          />
        </div>
        <Switch
          isOn={isFirstCallOnly}
          onToggle={() => setIsFirstCallOnly(!isFirstCallOnly)}
          showBorders={false}
        />
      </div>
    </div>
  );
};

export default FirstCallFilterSection;
