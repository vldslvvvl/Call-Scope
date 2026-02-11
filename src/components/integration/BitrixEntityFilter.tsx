import React, { useState } from "react";
import arrowIcon from "../../assets/icons/arrow.svg";
import checkIcon from "../../assets/icons/check.svg";
import closeIcon from "../../assets/icons/close.svg";

interface BitrixEntityProps {
  entities: Array<{ id: number; name: string; checked: boolean }>;
  onEntityChange: (id: number) => void;
}

const BitrixEntityFilter: React.FC<BitrixEntityProps> = ({
  entities,
  onEntityChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  // const [searchQuery, setSearchQuery] = useState("");

  // Получаем выбранные сущности
  const selectedEntities = entities.filter((entity) => entity.checked);

  // Фильтрация сущностей по поисковому запросу
  // const filteredEntities = entities.filter((entity) =>
  //   entity.name.toLowerCase().includes(searchQuery.toLowerCase())
  // );

  // Функция для отображения списка выбранных сущностей
  const renderSelectedEntities = () => {
    if (selectedEntities.length === 0) {
      return (
        <span className="font-['Montserrat'] text-[12px] text-[#415170] leading-[100%] h-[28px] flex items-center ml-[6px]">
          Выбрано (0)
        </span>
      );
    }

    return (
      <div className="flex flex-wrap items-center gap-[6px]">
        {selectedEntities.map((entity) => {
          return (
            <div
              key={`selected-${entity.id}`}
              className="px-[8px] h-[28px] bg-[#EFF6FF] rounded-[6px] flex items-center gap-[6px]"
            >
              <span className="font-['Montserrat'] text-[12px] font-medium text-[#0177FB] leading-[100%]">
                {entity.name}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEntityChange(entity.id);
                }}
                className="flex items-center justify-center w-[16px] h-[16px] hover:bg-[#E0E0E0] rounded-[4px] transition-colors cursor-pointer"
                title="Удалить сущность"
              >
                <img
                  src={closeIcon}
                  alt="Удалить"
                  className="w-[12px] h-[12px] opacity-50 hover:opacity-80 transition-opacity"
                  style={{
                    filter: "invert(0.3)",
                  }}
                />
              </button>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
      <div className="flex justify-between items-center">
        <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
          Фильтр по сущности Битрикс
        </h3>
      </div>

      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>

      {/* Дропдаун */}
      <div className="border border-[#EFF6FF] rounded-[8px]">
        {/* Заголовок дропдауна */}
        <div
          className="w-full bg-[transparent] rounded-t-[8px] px-[4px] py-[4px] min-h-[38px] flex justify-between items-center cursor-pointer"
          onClick={() => setIsOpen(!isOpen)}
        >
          {renderSelectedEntities()}
          <img
            src={arrowIcon}
            alt="Развернуть"
            className={`w-[22px] h-[22px] transform ${
              isOpen ? "rotate-90" : "-rotate-90"
            }`}
            style={{
              filter:
                "invert(29%) sepia(91%) saturate(1954%) hue-rotate(202deg) brightness(95%) contrast(98%)",
            }}
          />
        </div>

        {/* Раскрытый контент дропдауна */}
        {isOpen && (
          <div className="bg-white relative z-10">
            {/* Поиск */}
            {/* <div className="p-[10px]">
              <div className="relative w-full">
                <div className="absolute left-[10px] top-[30%] transform -translate-y-1/2] z-10">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M7 13C10.3137 13 13 10.3137 13 7C13 3.68629 10.3137 1 7 1C3.68629 1 1 3.68629 1 7C1 10.3137 3.68629 13 7 13Z"
                      stroke="#8F8F8F"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M15 15L11 11"
                      stroke="#8F8F8F"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <input
                  type="text"
                  className="w-full h-[38px] bg-[#F6F6F6] rounded-[8px] pl-[35px] pr-[10px] outline-none text-[14px]"
                  placeholder="Поиск"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div> */}

            {/* Разделитель */}
            <div className="h-[1px] bg-[#EFF6FF] mx-0 my-[10px]"></div>

            {/* Скроллируемый список чекбоксов */}
            <div
              className="max-h-[300px] overflow-y-auto pr-[4px] pb-[10px] custom-scrollbar"
              style={{
                scrollbarWidth: "thin",
                scrollbarColor: "#0177FB #EFF6FF",
              }}
            >
              <style>
                {`
                .custom-scrollbar::-webkit-scrollbar {
                  width: 4px;
                  border-radius: 9999px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                  background: #EFF6FF;
                  border-radius: 9999px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                  background-color: #0177FB;
                  border-radius: 9999px;
                }
                `}
              </style>
              {entities.map((entity) => (
                <div
                  key={entity.id}
                  className="flex items-center py-[2px] cursor-pointer"
                  onClick={() => onEntityChange(entity.id)}
                >
                  <div className="w-[24px] h-[24px] flex items-center justify-center ml-[10px]">
                    <div className="w-[14px] h-[14px] border border-[#0177FB] rounded-[4px] flex items-center justify-center">
                      {entity.checked && (
                        <img
                          src={checkIcon}
                          alt="Выбрано"
                          className="w-[6px] h-[5px]"
                        />
                      )}
                    </div>
                  </div>
                  <div className="flex items-center ml-[2px] px-[6px] h-[24px] hover:bg-[#EFF6FF] hover:rounded-[8px]">
                    <span
                      className={`text-[12px] leading-[100%] ${
                        entity.checked
                          ? "font-bold text-[#0177FB]"
                          : "font-semibold text-[#415170]"
                      }`}
                    >
                      {entity.name}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BitrixEntityFilter;
