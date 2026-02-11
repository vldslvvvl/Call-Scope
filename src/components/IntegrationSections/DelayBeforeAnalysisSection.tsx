import React from 'react';
import TimeInput from '../ui/TimeInput';

interface DelayBeforeAnalysisSectionProps {
  delayValue: number | null;
  setDelayValue: (value: number | null) => void;
}

const DelayBeforeAnalysisSection: React.FC<DelayBeforeAnalysisSectionProps> = ({
  delayValue,
  setDelayValue
}) => {
  return (
    <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
      <div className="flex justify-between items-center">
        <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
          Задержка перед анализом (сек)
        </h3>
      </div>
      
      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>
      
      <div className="flex items-center">
        <span className="font-['Montserrat'] font-medium text-[14px] text-[#464646] leading-[100%] mr-[10px]">
          Задержка
        </span>
        <div className="w-[150px]">
          <TimeInput 
            value={delayValue}
            onChange={setDelayValue}
            isInfinityAllowed={false}
          />
        </div>
      </div>
    </div>
  );
};

export default DelayBeforeAnalysisSection;
