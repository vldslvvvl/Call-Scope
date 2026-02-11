import React from 'react';

export interface TabItem {
  id: string;
  label: string;
}

interface TabSelectorProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
}

const TabSelector: React.FC<TabSelectorProps> = ({ tabs, activeTab, onChange }) => {
  return (
    <div className="flex bg-[#EFF6FF] rounded-[8px] p-[4px] gap-[10px]">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`pb-[2px] px-[6px] rounded-[8px] transition-colors ${
            activeTab === tab.id
              ? 'bg-[#0177FB] text-[#FFFFFF] font-semibold'
              : 'bg-transparent text-[#415170] font-medium'
          }`}
        >
          <span className="text-[12px] leading-[100%]">{tab.label}</span>
        </button>
      ))}
    </div>
  );
};

export default TabSelector; 