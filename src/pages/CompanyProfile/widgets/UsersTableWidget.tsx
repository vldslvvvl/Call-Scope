import React, { useState, useEffect } from "react";
import { useCompany } from "../CompanyContext";
import type { CompanyUser } from "../../../services/userService";
import {
  fetchCompanyUsers,
  updateUserRole,
  createUser,
  updateUser,
} from "../../../services/demo/userService";
import { useAuth } from "../../../utils/AuthContext";
import plusIcon from "../../../assets/icons/plus-prime.svg";
import deleteIcon from "../../../assets/icons/delete.svg";
import UserModal, { UserFormData } from "../../../components/company/UserModal";
import { logger } from "../../../utils/logger";

// SVG иконка настроек
const SettingsIcon: React.FC = () => (
<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
<ellipse cx="6.83351" cy="7.64144" rx="1.83351" ry="1.85702" stroke="#67758F" strokeWidth="0.955957"/>
<ellipse cx="1.83351" cy="1.85702" rx="1.83351" ry="1.85702" transform="matrix(1 0 0 -1 12.333 13.2113)" stroke="#67758F" strokeWidth="0.955957"/>
<path d="M6.83191 11.3561V15.9986" stroke="#67758F" strokeWidth="0.955957" strokeLinecap="round"/>
<path d="M14.1676 7.64258V3.00003" stroke="#67758F" strokeWidth="0.955957" strokeLinecap="round"/>
<path d="M6.83191 3.00146V3.92998" stroke="#67758F" strokeWidth="0.955957" strokeLinecap="round"/>
<path d="M14.1676 16V15.0715" stroke="#67758F" strokeWidth="0.955957" strokeLinecap="round"/>
</svg>

);

/**
 * Виджет таблицы пользователей
 * Полная копия CompanyUsers для использования в CompanyOverview
 */
const UsersTableWidget: React.FC = () => {
  const { company, isLoading: isCompanyLoading } = useCompany();
  const { userData } = useAuth();
  const [users, setUsers] = useState<CompanyUser[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<number | undefined>();
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isRolePopoverOpen, setIsRolePopoverOpen] = useState(false);
  const [selectedUserForRole, setSelectedUserForRole] = useState<CompanyUser | null>(null);
  const [popoverPosition, setPopoverPosition] = useState({ top: 0, left: 0 });

  // Загрузка пользователей при монтировании компонента
  useEffect(() => {
    const loadUsers = async () => {
      if (!company) return;

      try {
        setIsLoadingUsers(true);
        setError(null);
        const response = await fetchCompanyUsers(company.id, 100, 0);
        setUsers(response.users || []);
      } catch (err) {
        logger.error("Ошибка при загрузке пользователей:", err);
        setError("Не удалось загрузить список пользователей");
        setUsers([]);
      } finally {
        setIsLoadingUsers(false);
      }
    };

    loadUsers();
  }, [company]);

  // Проверка, является ли пользователь текущим
  const isCurrentUser = (user: CompanyUser): boolean => {
    // Сравниваем ID пользователя
    if (userData?.user_id && user.id === Number(userData.user_id)) {
      return true;
    }
    // Сравниваем tg_id
    if (userData?.tg_id && user.tg_id === userData.tg_id) {
      return true;
    }
    return false;
  };

  // Проверка, может ли текущий пользователь менять роли
  const canChangeRole = (targetUser: CompanyUser): boolean => {
    // Если это текущий пользователь - не можем менять
    if (isCurrentUser(targetUser)) {
      return false;
    }

    // Если текущий пользователь - суперадмин (is_admin=true), может всё
    if (userData?.is_admin === true) {
      return true;
    }

    // Если текущий пользователь - обычный админ компании, может менять только users
    if (userData?.company_role === "admin") {
      return targetUser.company_role === "user";
    }

    return false;
  };

  // Обработчик изменения роли
  const handleRoleChange = async (userId: number, newRole: "admin" | "user") => {
    try {
      await updateUserRole(userId, newRole);

      // Обновляем роль в локальном состоянии
      setUsers((prevUsers) =>
        prevUsers.map((user) =>
          user.id === userId ? { ...user, company_role: newRole } : user
        )
      );

      showToast("Роль пользователя успешно изменена");
      setIsRolePopoverOpen(false);
      setSelectedUserForRole(null);
    } catch (err) {
      logger.error("Ошибка при изменении роли пользователя:", err);
      setError("Не удалось изменить роль пользователя");
    }
  };

  // Обработчик клика на секцию роли для изменения роли
  const handleRoleChangeClick = (user: CompanyUser, event: React.MouseEvent) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setPopoverPosition({
      top: rect.bottom + 4,
      left: rect.left
    });
    setSelectedUserForRole(user);
    setIsRolePopoverOpen(true);
  };

  // Обработчик создания/редактирования пользователя
  const handleSaveUser = async (formData: UserFormData) => {
    if (editingUserId) {
      // Редактирование
      await updateUser(editingUserId, {
        full_name: formData.full_name,
        email: formData.email,
        company_role: formData.company_role,
      });

      // Обновляем в локальном состоянии
      setUsers((prevUsers) =>
        prevUsers.map((user) =>
          user.id === editingUserId
            ? {
                ...user,
                full_name: formData.full_name,
                email: formData.email,
                company_role: formData.company_role,
              }
            : user
        )
      );

      showToast("Пользователь успешно обновлен");
    } else {
      // Создание - пароль обязателен при создании
      if (!formData.password) {
        setError("Пароль обязателен при создании пользователя");
        return;
      }

      const newUser = await createUser({
        company_id: formData.company_id,
        company_role: formData.company_role,
        full_name: formData.full_name,
        email: formData.email,
        password: formData.password,
      });
      setUsers((prevUsers) => [...prevUsers, newUser]);
      showToast("Пользователь успешно создан");
    }
  };

  // Обработчик открытия модалки редактирования
  const handleEditUser = (user: CompanyUser) => {
    setEditingUserId(user.id);
    setIsModalOpen(true);
  };

  // Обработчик открытия модалки создания
  const handleAddUser = () => {
    setEditingUserId(undefined);
    setIsModalOpen(true);
  };

  // Закрытие модалки
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingUserId(undefined);
  };

  // Показ toast уведомления
  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Функция для получения инициалов
  const getInitials = (fullName: string | null): string => {
    if (!fullName) return "?";
    const words = fullName.trim().split(" ");
    if (words.length >= 2) {
      return words[0][0] + words[1][0];
    }
    return fullName[0] || "?";
  };

  if (isCompanyLoading) {
    return (
      <div className="bg-white rounded-[10px] p-[10px]">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3"></div>
          <div className="h-16 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="bg-white rounded-[10px] p-[10px]">
        <p className="text-[#7685A1] text-[14px]">
          Информация о пользователях недоступна
        </p>
      </div>
    );
  }

  const editingUser = editingUserId
    ? users.find((u) => u.id === editingUserId)
    : undefined;

  return (
    <>
      <div className="bg-white rounded-[10px] p-[10px] mb-[10px]">
        <div className="flex items-center justify-between mb-[10px]">
          <button
            onClick={handleAddUser}
            className="flex items-center gap-[8px] px-[12px] py-[8px] hover:bg-[#EBEDF1] text-[#0177FB] rounded-[8px] font-['Montserrat'] font-medium text-[12px] transition-colors"
          >
            <img src={plusIcon} alt="Добавить" className="w-[16px] h-[16px]" />
            Добавить пользователя
          </button>
        </div>

        {error && (
          <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-[8px] p-[12px] mb-[16px]">
            <p className="text-[#DC2626] text-[14px]">{error}</p>
          </div>
        )}

        {isLoadingUsers ? (
          <div className="flex items-center justify-center py-[40px]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#0177FB]"></div>
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-[40px]">
            <p className="text-[#7685A1] text-[14px]">
              Пользователи не найдены
            </p>
          </div>
        ) : (
          <div className="space-y-[8px]">
            {/* Заголовки столбцов */}
            <div
              className="grid gap-[16px] items-center pb-[8px]"
              style={{ gridTemplateColumns: '40px 2fr 1fr 100px auto' }}
            >
              <div className="text-left">
                <span className="font-['Montserrat'] font-semibold text-[12px] text-[#415170]">ID</span>
              </div>
              <div className="text-left">
                <span className="font-['Montserrat'] font-semibold text-[12px] text-[#415170]">Имя</span>
              </div>
              <div className="text-left">
                <span className="font-['Montserrat'] font-semibold text-[12px] text-[#415170]">Почта</span>
              </div>
              <div className="text-left">
                <span className="font-['Montserrat'] font-semibold text-[12px] text-[#415170]">Права</span>
              </div>
              <div></div>
            </div>

            {users.map((user) => {
              const isCurrent = isCurrentUser(user);
              const canEdit = !isCurrent;

              return (
                <div
                  key={user.id}
                  className="grid gap-[16px] items-start py-[10px] border-t border-[#EBF2FF]"
                  style={{ gridTemplateColumns: '40px 2fr 1fr 100px auto' }}
                >
                  {/* ID */}
                  <div className="text-left">
                    <span className="font-['Montserrat'] text-[12px] text-[#7685A1]">
                      {user.id}
                    </span>
                  </div>

                  {/* Аватар и имя */}
                  <div className="flex items-center gap-[12px] text-left">
                    <div
                      className="w-[30px] h-[30px] rounded-full flex items-center justify-center font-['Montserrat'] font-semibold text-[14px] text-[#FFFFFF]"
                      style={{ backgroundColor: "#B3C4E4" }}
                    >
                      {getInitials(user.full_name)}
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-[8px]">
                        <span className="font-['Montserrat'] font-medium text-[14px] text-[#415170]">
                          {user.full_name || "Без имени"}
                        </span>
                        {isCurrent && (
                          <span className="px-[8px] py-[2px] bg-[#EBF2FF] text-[#0177FB] rounded-[4px] font-['Montserrat'] text-[10px] font-medium">
                            Ваш профиль
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Почта */}
                  <div className="text-left">
                    <span className="font-['Montserrat'] text-[12px] text-[#7685A1]">
                      {user.email || "-"}
                    </span>
                  </div>

                  {/* Роль */}
                  <div className="text-left">
                    {canChangeRole(user) ? (
                      <button
                        onClick={(e) => handleRoleChangeClick(user, e)}
                        className="flex items-center gap-[8px] hover:bg-[#EBF2FF] rounded-[4px] p-[4px] transition-colors"
                      >
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M3 4.5L6 7.5L9 4.5" stroke="#67758F" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        <span className="font-['Montserrat'] font-medium text-[12px] text-[#415170]">
                          {user.company_role === "admin" ? "Admin" : "User"}
                        </span>
                      </button>
                    ) : (
                      <div className="p-[4px]">
                        <span className="font-['Montserrat'] font-medium text-[12px] text-[#415170]">
                          {user.company_role === "admin" ? "Admin" : "User"}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Кнопки действий */}
                  <div className="flex justify-end gap-[8px] text-right">
                    {canEdit && (
                      <>
                        <button
                          onClick={() => handleEditUser(user)}
                          className="p-[8px] hover:bg-[#EBF2FF] rounded-[6px] transition-colors group bg-[#F6F6F6]"
                        >
                          <SettingsIcon />
                        </button>
                        <button className="p-[8px] hover:bg-[#FEF2F2] rounded-[6px] transition-colors group">
                          <img
                            src={deleteIcon}
                            alt="Удалить"
                            className="w-[20px] h-[20px]"
                          />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Модалка создания/редактирования */}
      {isModalOpen && company && (
        <UserModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          onSave={handleSaveUser}
          userId={editingUserId}
          initialData={
            editingUser
              ? {
                  full_name: editingUser.full_name || "",
                  email: editingUser.email || "",
                  company_role: editingUser.company_role,
                }
              : undefined
          }
          companyId={company.id}
        />
      )}

      {/* Pop-over изменения роли */}
      {isRolePopoverOpen && selectedUserForRole && (
        <div className="fixed inset-0 z-40" onClick={() => setIsRolePopoverOpen(false)}>
          <div
            className="absolute bg-white rounded-[8px] shadow-lg z-50 w-[200px] overflow-hidden"
            style={{
              top: `${popoverPosition.top}px`,
              left: `${popoverPosition.left}px`
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="">
              <button
                onClick={() => handleRoleChange(selectedUserForRole.id, "user")}
                className={`w-full px-[12px] py-[8px] text-left flex items-center gap-[8px] hover:bg-[#EBF2FF] transition-colors ${
                  selectedUserForRole.company_role === "user" ? "bg-[#EBF2FF]" : ""
                }`}
              >
                <div className={`w-[12px] h-[12px] border rounded-[2px] flex items-center justify-center ${
                  selectedUserForRole.company_role === "user"
                    ? "border-[#0177FB] bg-[#0177FB]"
                    : "border-[#D1D5DB]"
                }`}>
                  {selectedUserForRole.company_role === "user" && (
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M1 4L3 6L7 2" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </div>
                <span className="font-['Montserrat'] text-[12px] text-[#415170]">User</span>
              </button>

              <div className="h-[1px] bg-[#EBEDF1] mx-[8px]"></div>

              <button
                onClick={() => handleRoleChange(selectedUserForRole.id, "admin")}
                className={`w-full px-[12px] py-[8px] text-left flex items-center gap-[8px] hover:bg-[#EBF2FF] transition-colors ${
                  selectedUserForRole.company_role === "admin" ? "bg-[#EBF2FF]" : ""
                }`}
              >
                <div className={`w-[12px] h-[12px] border rounded-[2px] flex items-center justify-center ${
                  selectedUserForRole.company_role === "admin"
                    ? "border-[#0177FB] bg-[#0177FB]"
                    : "border-[#D1D5DB]"
                }`}>
                  {selectedUserForRole.company_role === "admin" && (
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M1 4L3 6L7 2" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </div>
                <span className="font-['Montserrat'] text-[12px] text-[#415170]">Admin</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast уведомления */}
      {toastMessage && (
        <div className="fixed bottom-[20px] left-[50%] translate-x-[-50%] bg-[#FFFFFF] text-[#415170] px-[24px] py-[12px] rounded-[8px] shadow-lg z-50 transition-all duration-300">
          <p className="text-[12px] font-medium">{toastMessage}</p>
        </div>
      )}
    </>
  );
};

export default UsersTableWidget;
