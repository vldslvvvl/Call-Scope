import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../components/Sidebar";

// Интерфейс для записи истории баланса
interface BalanceHistoryItem {
  id: number;
  date: string;
  amount: number;
}

const PartnerProfile: React.FC = () => {
  const navigate = useNavigate();
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  // Моковые данные истории баланса
  const balanceHistory: BalanceHistoryItem[] = [
    { id: 1, date: "13.06.2025", amount: 14409 },
    { id: 2, date: "13.06.2025", amount: 14409 },
    { id: 3, date: "13.06.2025", amount: 14409 },
    { id: 4, date: "13.06.2025", amount: 14409 },
    { id: 5, date: "13.06.2025", amount: 14409 },
    { id: 6, date: "13.06.2025", amount: 14409 },
    { id: 7, date: "13.06.2025", amount: 14409 },
    { id: 8, date: "12.06.2025", amount: 15200 },
    { id: 9, date: "11.06.2025", amount: 13850 },
    { id: 10, date: "10.06.2025", amount: 16300 },
  ];

  const currentBalance = 14768.34;

  // Форматирование суммы с рублями
  const formatAmount = (amount: number): string => {
    return `${amount.toLocaleString("ru-RU")}₽`;
  };

  // Обработчик клика по истории
  const toggleHistory = () => {
    setIsHistoryOpen(!isHistoryOpen);
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#f9f9f9]">
      <Sidebar
        onMenuChange={(menu) => navigate(`/${menu}`)}
        activeMenu="partner-profile"
        selectedReportId={undefined}
      />

      <div className="flex-1 overflow-auto bg-[#f9f9f9] pl-0">
        <div className="h-full flex flex-col pt-[10px] px-[10px] overflow-auto">
          {/* Хедер */}
          <div className="bg-white rounded-[10px] px-[10px] flex items-center mb-[10px] h-[44px]">
            <div className="flex items-center gap-[12px]">
              {/* Заголовок */}
              <span className="font-['Montserrat'] font-semibold text-[16px] leading-[100%] text-[#415170]">
                Кабинет партнера
              </span>
            </div>
          </div>

          {/* Секция Баланс */}
          <div className="bg-white rounded-[10px] p-[10px] mb-[10px]">
            <h2 className="font-['Montserrat'] font-semibold text-[14px] leading-[100%] text-[#415170] mb-[10px]">
              Баланс
            </h2>
            <div className="w-full h-[1px] bg-[#EBEDF1] mb-[16px]"></div>
            {/* Основная информация о балансе */}
            <div className="flex items-center gap-[16px] mb-[16px]">
              <div className="text-[#0177FB] font-bold text-[18px] leading-[100%]">
                {formatAmount(currentBalance)}
              </div>
              <button className="bg-[#0177FB] text-white p-[10px] rounded-[8px] font-medium text-[12px] leading-[100%] hover:bg-[#0159C7] transition-colors">
                Вывести
              </button>
            </div>

            {/* История вывода */}
            <div className="border-t border-[#EBEDF1] pt-[16px]">
              {!isHistoryOpen ? (
                // Синяя кнопка "История" когда список закрыт
                <div
                  className="flex items-center justify-center cursor-pointer gap-[4px]"
                  onClick={toggleHistory}
                >
                  <span className="font-medium text-[14px] text-[#0177FB]">
                    История
                  </span>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="transform transition-transform"
                  >
                    <path
                      d="M6 9L12 15L18 9"
                      stroke="#0177FB"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              ) : (
                // Заголовок "История вывода" со стрелкой когда список открыт
                <div
                  className="flex items-center justify-between cursor-pointer"
                  onClick={toggleHistory}
                >
                  <span className="font-medium text-[14px] text-[#464646]">
                    История вывода:
                  </span>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="transform transition-transform rotate-180 bg-[#D9E7FF] rounded-[4px]"
                  >
                    <path
                      d="M6 9L12 15L18 9"
                      stroke="#0177FB"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              )}

              {/* Список истории */}
              {isHistoryOpen && (
                <div className="mt-[16px] rounded-[8px] overflow-hidden">
                  <div className="h-[1px] bg-[#EBEDF1] w-full"></div>
                  {balanceHistory.map((item, index) => (
                    <div
                      key={item.id}
                      className={`px-[10px] py-[14px] flex items-center justify-between ${
                        index !== balanceHistory.length - 1
                          ? "border-b border-[#EBEDF1]"
                          : ""
                      }`}
                    >
                      <div className="flex items-center gap-[10px]">
                        <div className="text-[#7685A1] w-[20px] h-[20px] text-center text-[14px]">
                          {item.id}
                        </div>
                        <div className="w-[1px] h-[22px] bg-[#EBEDF1]"></div>
                        <div className="font-medium text-[14px] text-[#464646]">
                          <span className="font-regular text-[14px] text-[#7685A1] mr-[4px]">
                            Дата:
                          </span>
                          {item.date}
                        </div>
                      </div>
                      <div className="font-medium text-[14px] text-[#0177FB]">
                        Сумма: {formatAmount(item.amount)}
                      </div>
                    </div>
                  ))}

                  {/* Синяя кнопка "История" в конце списка */}
                  <div className="border-t border-[#EBEDF1] pt-[16px] pb-[4px]">
                    <div
                      className="flex items-center justify-center cursor-pointer gap-[4px]"
                      onClick={toggleHistory}
                    >
                      <span className="font-medium text-[14px] text-[#0177FB]">
                        История
                      </span>
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="transform transition-transform rotate-180"
                      >
                        <path
                          d="M6 9L12 15L18 9"
                          stroke="#0177FB"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PartnerProfile;
