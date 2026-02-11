import React, { useState, useRef, useEffect } from "react";
import closeIcon from "../../assets/icons/close.svg";
import checkIcon from "../../assets/icons/check.svg";
import closeRed from "../../assets/icons/close_red.svg";
import arrowIcon from "../../assets/icons/arrow.svg";

interface ResponsibleUser {
  id: number;
  name: string;
  checked: boolean;
  filterMode?: "include" | "exclude";
}

interface ResponsibleUsersSectionProps {
  responsibleUsers: ResponsibleUser[] | undefined;
  responsibleFilterMode: "include" | "exclude";
  handleResponsibleItemChange: (id: number) => void;
  handleResponsibleFilterModeChange: (mode: "include" | "exclude") => void;
  fetchResponsibleUsers: () => void;
  isFetchingResponsibleUsers: boolean;
  responsibleUsersError: string | null;
}

const ResponsibleUsersSection: React.FC<ResponsibleUsersSectionProps> = ({
  responsibleUsers,
  responsibleFilterMode,
  handleResponsibleItemChange,
  handleResponsibleFilterModeChange,
  fetchResponsibleUsers,
  isFetchingResponsibleUsers,
  responsibleUsersError,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const hasLoadedRef = useRef(false);
  const initialLoadAttemptedRef = useRef(false);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Эффект для начальной загрузки данных
  useEffect(() => {
    if (!initialLoadAttemptedRef.current && !isFetchingResponsibleUsers) {
      initialLoadAttemptedRef.current = true;
      hasLoadedRef.current = true;
      fetchResponsibleUsers();
    }
  }, [fetchResponsibleUsers, isFetchingResponsibleUsers]);

  // Эффект для дополнительной загрузки при открытии дропдауна (если данные не загружены)
  useEffect(() => {
    if (
      isDropdownOpen &&
      !hasLoadedRef.current &&
      !isFetchingResponsibleUsers
    ) {
      hasLoadedRef.current = true;
      fetchResponsibleUsers();
    }
  }, [isDropdownOpen, fetchResponsibleUsers, isFetchingResponsibleUsers]);

  const filteredUsers = (responsibleUsers || []).filter(
    (user) =>
      user &&
      user.name &&
      user.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Фильтрация включенных пользователей
  const includedUsers = (responsibleUsers || []).filter(
    (user) => user && user.id && user.name && user.checked && user.filterMode === "include"
  );

  // Функция для отображения списка выбранных пользователей
  const renderSelectedUsers = () => {
    // Показываем только включенных пользователей (filterMode === "include")
    const selectedUsers = includedUsers;

    if (selectedUsers.length === 0) {
      return (
        <span className="font-['Montserrat'] text-[12px] text-[#415170] leading-[100%] h-[28px] flex items-center ml-[6px]">
          Выбрано (0)
        </span>
      );
    }

    return (
      <div className="flex flex-wrap items-center gap-[6px]">
        {selectedUsers.map((user) => {
          return (
            <div
              key={`selected-${user.id}`}
              className="px-[8px] h-[28px] bg-[#EFF6FF] rounded-[6px] flex items-center gap-[6px]"
            >
              <span className="font-['Montserrat'] text-[12px] font-medium text-[#0177FB] leading-[100%]">
                {user.name}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleResponsibleItemChange(user.id);
                }}
                className="flex items-center justify-center w-[16px] h-[16px] hover:bg-[#E0E0E0] rounded-[4px] transition-colors cursor-pointer"
                title="Удалить пользователя"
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
          По ответственным
        </h3>
      </div>

      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>

      <div>
        <div className="relative w-full" ref={dropdownRef}>
          <div
            className={`w-full min-h-[38px] rounded-[8px] px-[4px] py-[4px] flex items-center justify-between cursor-pointer ${
              isDropdownOpen
                ? "bg-[#ffffff] border border-[#0177FB] rounded-t-[8px] rounded-b-[0px]"
                : "bg-[transparent] border border-[#EFF6FF]"
            }`}
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          >
            {renderSelectedUsers()}
            <img
              src={arrowIcon}
              alt="Развернуть"
              className={`w-[22px] h-[22px] transform ${
                isDropdownOpen ? "rotate-90" : "-rotate-90"
              }`}
              style={{
                filter:
                  "invert(29%) sepia(91%) saturate(1954%) hue-rotate(202deg) brightness(95%) contrast(98%)",
              }}
            />
          </div>

          {isDropdownOpen && (
            <div
              className="absolute left-0 w-full bg-white rounded-b-[8px] z-10 max-h-[300px] overflow-y-auto border-l border-r border-b border-[#EFF6FF] pt-[10px] custom-scrollbar"
              style={{
                scrollbarWidth: "thin",
                scrollbarColor: "#0177FB #EFF6FF",
              }}
            >
              <div className="flex items-center gap-[5px] pr-[12px] pl-[12px]">
                <button
                  className={`px-[10px] h-[24px] rounded-[8px] text-[12px] font-semibold w-full h-[28px] line-height-[100%] ${
                    responsibleFilterMode === "include"
                      ? "bg-[#EFF6FF] text-[#0177FB]"
                      : "text-[#464646]"
                  }`}
                  onClick={() => handleResponsibleFilterModeChange("include")}
                >
                  Включает
                </button>
                <button
                  className={`px-[10px] h-[24px] rounded-[8px] text-[12px] font-semibold w-full h-[28px] line-height-[100%] ${
                    responsibleFilterMode === "exclude"
                      ? "bg-[#fef2f2] text-[#FF4C00]"
                      : "text-[#464646]"
                  }`}
                  onClick={() => handleResponsibleFilterModeChange("exclude")}
                >
                  Исключает
                </button>
              </div>
              {/* Поле поиска */}
              <div className="p-[10px]">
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
              </div>

              {/* Разделитель */}
              <div className="h-[1px] bg-[#EBEDF1] w-full my-[5px] mx-[12px]"></div>

              <div className="p-[10px]">
                {isFetchingResponsibleUsers ? (
                  <div className="py-[10px] text-center text-[14px] text-[#78909C]">
                    Загрузка...
                  </div>
                ) : responsibleUsersError ? (
                  <div className="py-[10px] text-center text-[14px] text-[#FF4C00]">
                    {responsibleUsersError}
                    <button
                      className="ml-[10px] text-[#0177FB]"
                      onClick={fetchResponsibleUsers}
                    >
                      Повторить
                    </button>
                  </div>
                ) : filteredUsers.length === 0 ? (
                  <div className="py-[10px] text-center text-[14px] text-[#78909C]">
                    Нет результатов
                  </div>
                ) : (
                  filteredUsers
                    .filter((user) => user)
                    .map((user) => (
                      <div
                        key={user.id}
                        className="flex items-center hover:bg-[#EFF6FF] cursor-pointer rounded-[4px] mb-[6px]"
                        onClick={() => handleResponsibleItemChange(user.id)}
                      >
                        <div className="w-[24px] h-[24px] mr-[2px] flex items-center justify-center">
                          <div
                            className={`w-[14px] h-[14px] border rounded-[4px] flex items-center justify-center ${
                              user.checked
                                ? user.filterMode === "exclude"
                                  ? "border-[#FF4C00]"
                                  : "border-[#0177FB]"
                                : "border-[#CACACA]"
                            }`}
                          >
                            {user.checked &&
                              (user.filterMode === "exclude" ? (
                                <img
                                  src={closeRed}
                                  alt="Исключено"
                                  className="w-[8px] h-[8px]"
                                />
                              ) : (
                                <svg
                                  width="8"
                                  height="6"
                                  viewBox="0 0 10 8"
                                  fill="none"
                                  xmlns="http://www.w3.org/2000/svg"
                                >
                                  <path
                                    d="M1 4L3.5 6.5L9 1"
                                    stroke="#0177FB"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              ))}
                          </div>
                        </div>
                        <div
                          className={`w-full px-[6px] rounded-[8px] flex justify-between items-center ${
                            user.checked
                              ? user.filterMode === "exclude"
                                ? "bg-[#FF4C00] text-[#ffffff] font-semibold"
                                : "bg-[#0177FB] text-[#ffffff] font-semibold"
                              : "text-[#464646] font-medium"
                          }`}
                        >
                          <span className="text-[14px] line-height-[100%]">
                            {user.name}
                          </span>
                          {user.checked && user.filterMode === "include" && (
                            <img
                              src={checkIcon}
                              alt="Выбрано"
                              className="w-[10px] h-[7px]"
                              style={{ filter: "brightness(0) invert(1)" }}
                            />
                          )}
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResponsibleUsersSection;
