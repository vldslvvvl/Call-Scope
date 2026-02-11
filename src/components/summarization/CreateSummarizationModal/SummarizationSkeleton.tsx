import React from "react";

const SummarizationSkeleton: React.FC = () => {
  return (
    <div className="rounded-[8px] border border-[#E0E0E0] animate-pulse">
      <div className="flex flex-col">
        {/* Шапка */}
        <div className="flex items-start justify-between px-[10px] py-[8px] border-b border-[#EFF6FF]">
          <div className="h-[14px] w-[120px] bg-[#F3F7FF] rounded" />
          <div className="h-[14px] w-[60px] bg-[#F3F7FF] rounded" />
        </div>

        {/* Бейджи */}
        <div className="flex flex-wrap gap-[8px] mx-[10px] py-[8px] border-b border-[#EFF6FF]">
          <div className="h-[23px] w-[80px] bg-[#F3F7FF] rounded-[8px]" />
          <div className="h-[23px] w-[100px] bg-[#F3F7FF] rounded-[8px]" />
        </div>

        {/* Превью текста */}
        <div className="m-[10px] space-y-[6px]">
          <div className="h-[12px] w-full bg-[#F3F7FF] rounded" />
          <div className="h-[12px] w-[90%] bg-[#F3F7FF] rounded" />
          <div className="h-[12px] w-[80%] bg-[#F3F7FF] rounded" />
        </div>
      </div>
    </div>
  );
};

export default SummarizationSkeleton;
