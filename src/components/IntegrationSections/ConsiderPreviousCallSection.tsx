import React, { useState, useEffect } from "react";
import infoIcon from "../../assets/icons/info.svg";
import InfoModal from "../InfoModal";
import Switch from "../ui/Switch";

interface ConsiderPreviousCallSectionProps {
  considerPreviousCall?: boolean;
  setConsiderPreviousCall?: (value: boolean) => void;
}

const ConsiderPreviousCallSection: React.FC<ConsiderPreviousCallSectionProps> = ({
  considerPreviousCall = false,
  setConsiderPreviousCall,
}) => {
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [isConsiderPreviousCallEnabled, setIsConsiderPreviousCallEnabled] = useState(considerPreviousCall);

  useEffect(() => {
    setIsConsiderPreviousCallEnabled(considerPreviousCall);
  }, [considerPreviousCall]);

  const handleConsiderPreviousCallToggle = () => {
    const newValue = !isConsiderPreviousCallEnabled;
    setIsConsiderPreviousCallEnabled(newValue);
    if (setConsiderPreviousCall && typeof setConsiderPreviousCall === "function") {
      setConsiderPreviousCall(newValue);
    }
  };

  return (
    <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
      <div className="flex justify-between items-center">
        <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
          Анализировать звонок на основе предыдущего
        </h3>
      </div>

      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>

      {/* Секция для consider_previous_call */}
      <div className="flex items-center gap-[10px]">
        <span className="font-['Montserrat'] font-medium text-[14px] text-[#415170] leading-[100%]">
          Учитывать предыдущий звонок при анализе
        </span>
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
            text="При включении этой опции анализ звонка будет учитывать контекст предыдущего звонка с тем же контактом, что позволяет получить более точные и контекстуальные результаты анализа."
            isVisible={showInfoModal}
          />
        </div>
        <Switch
          isOn={isConsiderPreviousCallEnabled}
          onToggle={handleConsiderPreviousCallToggle}
          showBorders={false}
        />
      </div>
    </div>
  );
};

export default ConsiderPreviousCallSection;

