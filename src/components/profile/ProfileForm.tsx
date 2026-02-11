import React, { useState, useEffect } from "react";
import cameraSvg from "../../assets/icons/profile/camera.svg";
import ChangePasswordModal from "./ChangePasswordModal";
import UploadPhotoModal from "./UploadPhotoModal";
import { updateUserData } from "../../services/demo/userService";
import { useAuth } from "../../utils/AuthContext";
import { logger } from "../../utils/logger";

// Компонент для инпута
interface InputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: "text" | "email" | "password";
  disabled?: boolean;
}

const Input: React.FC<InputProps> = ({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  disabled = false,
}) => {
  return (
    <div className="flex flex-col">
      <label className="text-[#415170] text-[14px] font-regular ml-[10px]">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="w-full h-[38px] px-[10px] bg-[#F6F6F6] border border-transparent rounded-[8px] text-[12px] text-[#415170] font-semibold placeholder-[#C3C3C3] placeholder:font-semibold placeholder:text-[12px] outline-none focus:bg-[#EFF6FF] focus:border-[#D9E7FF] disabled:opacity-50 disabled:cursor-not-allowed box-border"
      />
    </div>
  );
};

// Компонент для секции
interface SectionProps {
  title: string;
  children: React.ReactNode;
}

const Section: React.FC<SectionProps> = ({ title, children }) => {
  return (
    <div className="bg-white rounded-[10px] p-[10px] mb-[10px]">
      <h2 className="text-[#415170] text-[16px] font-semibold mb-[10px] leading-[100%]">
        {title}
      </h2>
      {children}
    </div>
  );
};

/**
 * Общий компонент формы профиля
 * Может использоваться как на странице Profile, так и в секции CompanyProfileData
 */
const ProfileForm: React.FC = () => {
  const { userData, isLoggedIn, refreshUserData } = useAuth();

  // Состояние для данных профиля
  const [profileData, setProfileData] = useState({
    firstName: "",
    lastName: "Rechka",
    email: "",
    role: "Администратор",
  });

  // Состояние для загрузки данных
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Состояние для смены пароля
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

  // Состояние для загрузки фото
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [userAvatar, setUserAvatar] = useState<string | null>(null);

  // Состояние для toast уведомлений
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Обработчик изменения данных профиля
  const handleProfileChange = (field: string, value: string) => {
    setProfileData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Обработчик сохранения нового пароля
  const handleSaveNewPassword = (_newPassword: string) => {
    showToast("Пароль успешно изменен");
  };

  // Показ toast уведомления
  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Обработчик клика на аватар
  const handleAvatarClick = () => {
    setIsPhotoModalOpen(true);
  };

  // Обработчик загрузки фото
  const handlePhotoUpload = (file: File) => {
    const imageUrl = URL.createObjectURL(file);
    setUserAvatar(imageUrl);
  };

  // Проверка на пустые поля
  const isFormValid =
    profileData.firstName.trim() !== "" && profileData.email.trim() !== "";

  // Обработчик сохранения профиля
  const handleSaveProfile = async () => {
    if (!isFormValid) {
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      const updateData = {
        full_name: profileData.firstName.trim(),
        email: profileData.email.trim(),
      };

      await updateUserData(updateData);
      await refreshUserData();

      showToast("Данные профиля успешно сохранены");
    } catch (err) {
      logger.error("Ошибка сохранения профиля:", err);
      setError("Не удалось сохранить данные профиля");
    } finally {
      setIsSaving(false);
    }
  };

  // Функция для маппинга роли
  const getRoleDisplayName = (companyRole?: "admin" | "user"): string => {
    switch (companyRole) {
      case "admin":
        return "Администратор";
      case "user":
        return "Пользователь";
      default:
        return "Пользователь";
    }
  };

  // Обновление данных профиля при изменении userData из контекста
  useEffect(() => {
    if (userData) {
      setProfileData({
        firstName: userData.full_name || "",
        lastName: "Rechka",
        email: userData.email || "",
        role: getRoleDisplayName(userData.company_role),
      });
      setIsLoading(false);
      setError(null);
    } else if (isLoggedIn) {
      refreshUserData();
    } else {
      setIsLoading(true);
    }
  }, [userData, isLoggedIn, refreshUserData]);

  return (
    <>
      {/* Данные аккаунта */}
      <Section title="Данные аккаунта">
        <div className="w-full h-[1px] bg-[#EBEDF1] mb-[10px]"></div>

        {/* Индикатор загрузки */}
        {isLoading && (
          <div className="flex items-center justify-center py-[20px]">
            <div className="animate-spin rounded-full h-[32px] w-[32px] border-b-2 border-[#0177FB]"></div>
            <span className="ml-[12px] text-[#415170] text-[14px]">
              Загрузка данных...
            </span>
          </div>
        )}

        {/* Сообщение об ошибке */}
        {error && (
          <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-[8px] p-[12px] mb-[16px]">
            <p className="text-[#DC2626] text-[14px]">{error}</p>
          </div>
        )}

        {/* Основной контент */}
        {!isLoading && (
          <div className="flex items-center gap-[20px]">
            {/* Фотография пользователя с иконкой камеры */}
            <div className="relative flex-shrink-0">
              <div className="w-[80px] h-[80px] bg-gray-200 rounded-full flex items-center justify-center overflow-hidden">
                {userAvatar ? (
                  <img
                    src={userAvatar}
                    alt="Аватар пользователя"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[32px] font-medium text-[#415170]">
                    {userData?.full_name?.charAt(0).toUpperCase() || "R"}
                  </span>
                )}
              </div>
              {/* Иконка камеры */}
              <button
                onClick={handleAvatarClick}
                className="absolute -bottom-[4px] -right-[4px] w-[32px] h-[32px] bg-[#0177FB] rounded-full flex items-center justify-center border-[2px] border-white hover:bg-[#0159C7] transition-colors"
              >
                <img
                  src={cameraSvg}
                  alt="Изменить фото"
                  className="w-[24px] h-[24px]"
                  style={{
                    filter: "brightness(0) invert(1)",
                  }}
                />
              </button>
            </div>

            {/* Инпуты */}
            <div className="flex-1 flex gap-[16px] w-full">
              <div className="flex-1">
                <Input
                  label="Полное имя"
                  value={profileData.firstName}
                  onChange={(value) => handleProfileChange("firstName", value)}
                  placeholder="Введите имя"
                />
              </div>
              <div className="flex-1">
                <Input
                  label="E-mail"
                  value={profileData.email}
                  onChange={(value) => handleProfileChange("email", value)}
                  placeholder="Введите email"
                />
              </div>
              <div className="flex-1">
                <Input
                  label="Ваша роль"
                  value={profileData.role}
                  onChange={(value) => handleProfileChange("role", value)}
                  placeholder="Введите роль"
                  disabled={true}
                />
              </div>
            </div>
          </div>
        )}

        {/* Кнопка сохранения */}
        {!isLoading && (
          <div className="flex justify-end mt-[20px]">
            <button
              onClick={handleSaveProfile}
              disabled={!isFormValid || isSaving}
              className={`px-[10px] py-[10px] rounded-[8px] text-[12px] leading-[100%] font-medium transition-colors ${
                isFormValid && !isSaving
                  ? "bg-[#0177FB] text-white hover:bg-[#0159C7]"
                  : "bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed"
              }`}
            >
              {isSaving ? "Сохранение..." : "Сохранить"}
            </button>
          </div>
        )}
      </Section>

      {/* Изменить пароль */}
      <Section title="Изменить пароль">
        {!isLoading && (
          <div className="w-full">
            <div className="w-full h-[1px] bg-[#EBEDF1] mb-[10px]"></div>

            <button
              onClick={() => setIsPasswordModalOpen(true)}
              className="px-[16px] py-[10px] bg-[#0177FB] text-white rounded-[8px] text-[12px] font-medium hover:bg-[#0159C7] transition-colors"
            >
              Сменить пароль
            </button>
          </div>
        )}
      </Section>

      {/* Модальное окно смены пароля */}
      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        onSave={handleSaveNewPassword}
      />

      {/* Модальное окно загрузки фото */}
      <UploadPhotoModal
        isOpen={isPhotoModalOpen}
        onClose={() => setIsPhotoModalOpen(false)}
        onUpload={handlePhotoUpload}
        onShowToast={showToast}
      />

      {/* Toast уведомления */}
      {toastMessage && (
        <div className="fixed bottom-[20px] left-[50%] translate-x-[-50%] bg-[#FFFFFF] text-[#415170] px-[24px] py-[12px] rounded-[8px] shadow-lg z-50 transition-all duration-300">
          <p className="text-[12px] font-medium">{toastMessage}</p>
        </div>
      )}
    </>
  );
};

export default ProfileForm;

