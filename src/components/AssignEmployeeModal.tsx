import React, { useState, useEffect, useRef } from "react";
import { getFromApi, patchToApi } from "../services/apiClient";
import { logger } from "../utils/logger";

interface AssignEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  company: Record<string, any> | null;
  onEmployeeAssigned: () => void;
}

// Тип пользователя согласно API
interface User {
  id: number;
  created: string;
  tg_id: number;
  tg_username: string | null;
  full_name: string;
  email: string;
  company_id: number;
  company_role: string;
  is_admin: boolean;
}

const AssignEmployeeModal: React.FC<AssignEmployeeModalProps> = ({
  isOpen,
  onClose,
  company,
  onEmployeeAssigned,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const searchTimeoutRef = useRef<number | null>(null);

  // Сброс состояния при открытии модального окна
  useEffect(() => {
    if (isOpen) {
      setSearchQuery("");
      setSearchResults([]);
      setSelectedUser(null);
      setError(null);
    }
  }, [isOpen]);

  // Функция поиска пользователей через API
  const performSearch = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    setError(null);
    
    try {
      // Делаем GET запрос к API с параметром user_id
      const results = await getFromApi<User[]>(`/users/?user_or_tg_id=${encodeURIComponent(query.trim())}`);
      
      setSearchResults(results || []);
    } catch (err) {
      logger.error("Ошибка поиска пользователей:", err);
      setError("Ошибка при поиске пользователей. Попробуйте снова.");
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Debounce для поиска
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (searchQuery.trim()) {
      searchTimeoutRef.current = window.setTimeout(() => {
        performSearch(searchQuery);
      }, 500);
    } else {
      setSearchResults([]);
      setIsSearching(false);
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery]);

  // Обработчик изменения поискового запроса
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setSelectedUser(null);
  };

  // Обработчик выбора пользователя
  const handleUserSelect = (user: User) => {
    setSelectedUser(user);
  };

  // Обработчик подтверждения назначения
  const handleConfirm = async () => {
    if (!selectedUser || !company?.id) {
      setError("Не выбран пользователь или компания");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Делаем PATCH запрос для назначения сотрудника к компании
      await patchToApi(`/users/${selectedUser.id}/company`, {
        company_id: company.id,
      });


      // Уведомляем родительский компонент об успешном назначении
      onEmployeeAssigned();
      onClose();
    } catch (err) {
      logger.error("Ошибка назначения сотрудника:", err);
      setError("Ошибка назначения сотрудника. Попробуйте снова.");
    } finally {
      setIsLoading(false);
    }
  };

  // Обработчик закрытия модального окна
  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-[16px] w-[500px] shadow-lg max-h-[90vh] overflow-y-auto">
        {/* Заголовок */}
        <div className="flex items-center justify-between px-[10px] py-[10px] bg-[#F3F7FF] sticky top-0">
          <p className="font-['Montserrat'] font-semibold text-[14px] leading-[100%] text-[#415170]">
            Назначить сотрудника
          </p>
          <button
            onClick={handleClose}
            className="w-[20px] h-[20px] flex items-center justify-center hover:opacity-70 transition-opacity"
            disabled={isLoading}
          >
            <svg
              className="w-[20px] h-[20px]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              style={{
                filter:
                  "invert(49%) sepia(10%) saturate(1011%) hue-rotate(178deg) brightness(96%) contrast(90%)",
              }}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Содержимое */}
        <div className="px-[10px] mt-[20px] pb-[20px]">
          {/* Информация о компании */}
          {company && (
            <div className="mb-[20px] p-[12px] bg-[#F6F6F6] rounded-[8px]">
              <p className="font-['Montserrat'] text-[12px] text-[#415170] mb-[4px]">
                <span className="font-medium">Компания:</span> {company.name || "Без названия"}
              </p>
              {company.id && (
                <p className="font-['Montserrat'] text-[12px] text-[#415170]">
                  <span className="font-medium">ID:</span> {company.id}
                </p>
              )}
            </div>
          )}

          {/* Поле поиска */}
          <div className="mb-[20px]">
            <label className="block font-['Montserrat'] font-medium text-[14px] leading-[120%] text-[#415170] ml-[6px] mb-[4px] font-light">
              Поиск сотрудника
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder="Введите ID сотрудника"
                className="w-full px-[10px] py-[15px] rounded-[8px] bg-[#F6F6F6] text-[#415170] placeholder-[#C3C3C3] font-['Montserrat'] text-[12px] leading-[100%] focus:border-[#0177FB] focus:outline-none transition-colors"
                disabled={isLoading}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
              />
              {isSearching && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <svg
                    className="animate-spin h-4 w-4 text-[#0177FB]"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                </div>
              )}
            </div>
          </div>

          {/* Результаты поиска */}
          {searchQuery.trim() && searchResults.length > 0 && (
            <div className="mb-[20px]">
              <p className="font-['Montserrat'] font-medium text-[12px] text-[#415170] ml-[6px] mb-[8px]">
                Найдено пользователей: {searchResults.length}
              </p>
              <div className="max-h-[300px] overflow-y-auto border border-[#E5E5E5] rounded-[8px]">
                {searchResults.map((user) => (
                  <div
                    key={user.id}
                    onClick={() => handleUserSelect(user)}
                    className={`p-[12px] cursor-pointer transition-colors border-b border-[#E5E5E5] last:border-b-0 ${
                      selectedUser?.id === user.id
                        ? "bg-[#EFF7FF] border-l-4 border-l-[#0177FB]"
                        : "hover:bg-[#F6F6F6]"
                    }`}
                  >
                    <p className="font-['Montserrat'] font-medium text-[14px] text-[#415170] mb-[4px]">
                      {user.full_name}
                    </p>
                    <p className="font-['Montserrat'] text-[12px] text-[#67758F] mb-[2px]">
                      ID: {user.id}
                    </p>
                    <p className="font-['Montserrat'] text-[12px] text-[#67758F] mb-[2px]">
                      Telegram ID: {user.tg_id}
                    </p>
                    <p className="font-['Montserrat'] text-[12px] text-[#67758F] mb-[2px]">
                      Email: {user.email}
                    </p>
                    <p className="font-['Montserrat'] text-[12px] text-[#67758F]">
                      Роль: {user.company_role}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Сообщение если ничего не найдено */}
          {searchQuery.trim() && !isSearching && searchResults.length === 0 && (
            <div className="mb-[20px] p-[12px] bg-[#F6F6F6] rounded-[8px] text-center">
              <p className="font-['Montserrat'] text-[12px] text-[#67758F]">
                Пользователи не найдены по запросу "{searchQuery}"
              </p>
            </div>
          )}

          {/* Выбранный пользователь */}
          {selectedUser && (
            <div className="mb-[20px] p-[12px] bg-[#E8F5E9] border border-[#4CAF50] rounded-[8px]">
              <p className="font-['Montserrat'] font-medium text-[12px] text-[#415170] mb-[4px]">
                Выбран пользователь:
              </p>
              <p className="font-['Montserrat'] font-medium text-[14px] text-[#415170] mb-[4px]">
                {selectedUser.full_name}
              </p>
              <p className="font-['Montserrat'] text-[12px] text-[#67758F]">
                ID: {selectedUser.id} | Telegram ID: {selectedUser.tg_id}
              </p>
            </div>
          )}

          {/* Отображение ошибки */}
          {error && (
            <div className="mb-[20px] p-[10px] bg-[#FFF0F0] border border-[#FF4B55] rounded-[6px]">
              <p className="text-[12px] text-[#FF4B55] font-['Montserrat']">{error}</p>
            </div>
          )}

          {/* Кнопки */}
          <div className="flex gap-[12px]">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-[24px] py-[12px] rounded-[8px] font-['Montserrat'] font-medium text-[14px] leading-[120%] text-[#67758F] hover:bg-[#F6F6F6] transition-colors"
              disabled={isLoading}
            >
              Отмена
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className={`flex-1 px-[24px] py-[12px] rounded-[8px] font-['Montserrat'] font-medium text-[14px] leading-[120%] transition-colors flex items-center justify-center ${
                isLoading || !selectedUser
                  ? "bg-[#EBEDF1] text-[#BCBCBC] cursor-not-allowed"
                  : "bg-[#0177FB] text-white hover:bg-[#0159C7]"
              }`}
              disabled={isLoading || !selectedUser}
            >
              {isLoading && (
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
              )}
              {isLoading ? "Назначение..." : "Назначить"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssignEmployeeModal;

