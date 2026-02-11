import React from "react";
import { useNavigate } from "react-router-dom";

export const EmptyReportsState: React.FC = () => {
  const navigate = useNavigate();

  const handleCreateReport = () => {
    navigate("/reports");
  };

  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[400px] bg-white">
      <div className="text-center">
        <div className="mb-6">
          <svg
            width="80"
            height="80"
            viewBox="0 0 80 80"
            fill="none"
            className="mx-auto mb-4"
          >
            <rect width="80" height="80" rx="40" fill="#F6F6F6" />
            <path
              d="M25 35H55V45H25V35ZM25 50H55V60H25V50ZM30 20H50V30H30V20Z"
              fill="#BCBCBC"
            />
          </svg>
        </div>
        <h3 className="font-['Montserrat'] font-semibold text-[18px] text-[#415170] mb-2">
          У Вас пока нет отчетов
        </h3>
        <p className="font-['Montserrat'] text-[14px] text-[#67758F] mb-6 max-w-[300px]">
          Создайте свой первый отчет для анализа звонков и управления данными
        </p>
        <button
          onClick={handleCreateReport}
          className="bg-[#0177FB] hover:bg-[#0159C7] text-white font-['Montserrat'] font-medium text-[14px] px-6 py-3 rounded-[8px] transition-colors"
        >
          Создать отчет
        </button>
      </div>
    </div>
  );
};
