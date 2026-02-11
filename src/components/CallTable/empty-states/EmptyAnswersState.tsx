import React from "react";

interface EmptyAnswersStateProps {
  reportName: string;
}

export const EmptyAnswersState: React.FC<EmptyAnswersStateProps> = ({
  reportName,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-[40px]">
      <div className="text-center">
        <p className="font-['Montserrat'] font-semibold text-[16px] text-[#415170] mb-2">
          Для отчета "{reportName}" пока нет проанализированных звонков
        </p>
        <p className="font-['Montserrat'] text-[14px] text-[#67758F]">
          Звонки будут отображаться здесь после их анализа системой
        </p>
      </div>
    </div>
  );
};
