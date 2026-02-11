import React, { useState, useRef, useEffect } from "react";
import { changePassword } from "../../services/demo/userService";
import { PasswordInput } from "../ui";
import { logger } from "../../utils/logger";

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (newPassword: string) => void;
}

const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  isOpen,
  onClose,
  onSave,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showPasswordError, setShowPasswordError] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Закрытие модального окна при клике вне его
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        modalRef.current &&
        !modalRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  // Сброс состояния при открытии модального окна
  useEffect(() => {
    if (isOpen) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setError(null);
      setShowPasswordError(false);
    }
  }, [isOpen]);

  const handleCurrentPasswordChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setCurrentPassword(e.target.value);
    if (error) setError(null);
  };

  const handleNewPasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewPassword(e.target.value);
    if (error) setError(null);
    if (showPasswordError) setShowPasswordError(false);
  };

  const handleConfirmPasswordChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setConfirmPassword(e.target.value);
    if (error) setError(null);
    if (showPasswordError) setShowPasswordError(false);
  };

  const handleSave = async () => {
    if (!currentPassword.trim()) {
      setError("Введите текущий пароль");
      return;
    }

    if (newPassword.length < 6) {
      setError("Пароль должен содержать минимум 6 символов");
      return;
    }

    if (newPassword !== confirmPassword) {
      setShowPasswordError(true);
      return;
    }

    try {
      setIsChangingPassword(true);
      setError(null);

      await changePassword(currentPassword.trim(), newPassword);

      // Показываем уведомление об успешной смене пароля
      onSave(newPassword);
      onClose();
    } catch (err: any) {
      logger.error("Ошибка смены пароля:", err);

      // Извлекаем сообщение об ошибке из ответа API
      let errorMessage = "Не удалось изменить пароль";

      if (err?.message) {
        // Если есть сообщение в ошибке, используем его
        errorMessage = err.message;
      } else if (err?.response?.data?.message) {
        // Если ошибка содержит данные ответа с сообщением
        errorMessage = err.response.data.message;
      } else if (err?.response?.data?.detail) {
        // Если ошибка содержит детали
        errorMessage = err.response.data.detail;
      } else if (typeof err === "string") {
        // Если ошибка - это строка
        errorMessage = err;
      }

      setError(errorMessage);
    } finally {
      setIsChangingPassword(false);
    }
  };

  // Проверяем, есть ли ошибка совпадения паролей
  const hasPasswordMismatchError =
    showPasswordError &&
    newPassword !== confirmPassword &&
    confirmPassword !== "";

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-hidden">
      <div
        ref={modalRef}
        className="bg-white rounded-[16px] shadow-lg mx-[20px] relative overflow-hidden"
      >
        {/* Заголовок */}
        <div className="flex justify-between gap-[8px] w-full p-[10px] bg-[#F3F7FF]">
          <h2 className="text-[14px] font-semibold text-[#415170]">
            Смена пароля
          </h2>
          <button
            onClick={onClose}
            className="w-[20px] h-[20px] flex items-center justify-center text-[#7685A1] hover:text-[#6B7280] transition-colors"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M18 6L6 18M6 6L18 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {/* основная форма */}
        <div className="p-[20px] gap-[20px] flex flex-col min-w-[300px]">
          {/* Подзаголовок */}
          {/* <div className="bg-[#F3F7FF] px-[10px] py-[20px] min-w-[300px]">
            <p className="text-[12px] font-regular text-[#415170]">
              Введите новый пароль для входа в аккаунт
            </p>
          </div> */}

          {/* Поле "Текущий пароль" */}
          <PasswordInput
            label="Текущий пароль"
            name="currentPassword"
            value={currentPassword}
            onChange={handleCurrentPasswordChange}
            placeholder="Введите текущий пароль"
            showToggle
            required
            isValid={!error}
            errorText="Введите текущий пароль"
          />

          {/* Поле "Новый пароль" */}
          <PasswordInput
            label="Новый пароль"
            name="newPassword"
            value={newPassword}
            onChange={handleNewPasswordChange}
            placeholder="Введите новый пароль"
            showToggle
            required
            isValid={!error && !hasPasswordMismatchError}
            errorText="Введите новый пароль"
          />

          {/* Поле "Повторите новый пароль" */}
          <PasswordInput
            label="Повторите новый пароль"
            name="confirmPassword"
            value={confirmPassword}
            onChange={handleConfirmPasswordChange}
            placeholder="Повторите новый пароль"
            showToggle
            required
            isValid={!error && !hasPasswordMismatchError}
            errorText="Повторите новый пароль"
          />

          {/* Сообщение об ошибке совпадения паролей */}
          {hasPasswordMismatchError && (
            <div className="bg-[#FFF0ED] border border-[#FF4C00] rounded-[8px] p-[10px]">
              <p className="text-[#FF4C00] text-[12px]">Пароли не совпадают</p>
            </div>
          )}

          {/* Сообщение об ошибке длины пароля */}
          {error && (
            <div className="bg-[#FFF0ED] border border-[#FF4C00] rounded-[8px] p-[10px] max-w-[300px]">
              <p className="text-[#FF4C00] text-[12px]">{error}</p>
            </div>
          )}

          {/* Кнопка сохранения */}
          <button
            onClick={handleSave}
            disabled={
              !currentPassword ||
              !newPassword ||
              !confirmPassword ||
              isChangingPassword
            }
            className="w-full h-[38px] bg-[#0177FB] text-white rounded-[8px] font-medium text-[12px] hover:bg-[#0159C7] transition-colors disabled:bg-[#EBEDF1] disabled:text-[#BFBFBF] disabled:cursor-not-allowed"
          >
            {isChangingPassword ? "Смена пароля..." : "Сохранить"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChangePasswordModal;