import React from 'react';
import TimeInput from '../ui/TimeInput';

interface CallDurationSectionProps {
  minDuration: number | null;
  setMinDuration: (value: number | null) => void;
  maxDuration: number | null;
  setMaxDuration: (value: number | null) => void;
}

const CallDurationSection: React.FC<CallDurationSectionProps> = ({
  minDuration,
  setMinDuration,
  maxDuration,
  setMaxDuration
}) => {
  return (
    <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
      <div className="flex justify-between items-center">
        <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
          По длительности звонка (сек)
        </h3>
      </div>
      
      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>
      
      <div className="flex items-center gap-[20px]">
        <div className="flex items-center">
          <span className="font-['Montserrat'] font-medium text-[14px] text-[#464646] leading-[100%] mr-[10px]">
            Минимальная
          </span>
          <div className="w-[150px]">
            <TimeInput 
              value={minDuration}
              onChange={setMinDuration}
            />
          </div>
        </div>
        
        <div className="flex items-center">
          <span className="font-['Montserrat'] font-medium text-[14px] text-[#464646] leading-[100%] mr-[10px]">
            Максимальная
          </span>
          <div className="w-[150px]">
            <TimeInput 
              value={maxDuration}
              onChange={setMaxDuration}
              isInfinityAllowed={true}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default CallDurationSection; 