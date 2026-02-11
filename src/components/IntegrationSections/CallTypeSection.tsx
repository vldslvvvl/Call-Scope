import React from 'react';
import TabSelector, { TabItem } from '../ui/TabSelector';

interface CallTypeSectionProps {
  callTypeTabs: TabItem[];
  activeCallTypeTab: string;
  setActiveCallTypeTab: (tab: string) => void;
}

const CallTypeSection: React.FC<CallTypeSectionProps> = ({
  callTypeTabs,
  activeCallTypeTab,
  setActiveCallTypeTab
}) => {
  return (
    <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
      <div className="flex justify-between items-center">
        <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
          По типу звонка
        </h3>
      </div>
      
      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>
      
      <div className="flex items-center">
        {/* Табы для выбора типа звонка */}
        <TabSelector 
          tabs={callTypeTabs}
          activeTab={activeCallTypeTab}
          onChange={setActiveCallTypeTab}
        />
      </div>
    </div>
  );
};

export default CallTypeSection; 