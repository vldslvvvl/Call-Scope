import React, { useState, useEffect, useRef } from "react";
import closeIcon from "../../assets/icons/close.svg";
import { PasswordInput } from "../ui";
import { logger } from "../../utils/logger";

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (userData: UserFormData) => Promise<void>;
  userId?: number;
  initialData?: {
    full_name: string;
    email: string;
    company_role: "admin" | "user";
  };
  companyId: number;
}

export interface UserFormData {
  company_id: number;
  company_role: "admin" | "user";
  full_name: string;
  email: string;
  password?: string;
}

// Интерфейс для текстового поля
interface TextInputProps {
  label: string;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
  isValid?: boolean;
  errorText?: string;
}

// Компонент TextInput - обычное текстовое поле
const TextInput: React.FC<TextInputProps> = ({
  label,
  name,
  value,
  onChange,
  placeholder = "Введите значение",
  className = "",
  required = false,
  isValid = true,
  errorText = "Поле обязательно для заполнения",
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className={`relative ${className}`}>
      <label className="block text-[#415170] text-[14px] font-normal mb-[6px] ml-[6px]">
        {label}
      </label>
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          name={name}
          value={value}
          onChange={onChange}
          className={`w-full h-[38px] px-[12px] bg-[#F6F6F6] border-none rounded-[6px] text-[12px] text-[#464646] placeholder-[#C3C3C3] outline-none ${
            !isValid ? "border-[1px] border-[#FF4C00] bg-[#FFF0ED]" : ""
          }`}
          placeholder={placeholder}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck="false"
          data-form-type="other"
          required={required}
        />
      </div>
      {!isValid && value === "" && (
        <p className="text-[#FF4C00] text-[10px] mt-[4px] ml-[6px]">
          {errorText}
        </p>
      )}
    </div>
  );
};

const UserModal: React.FC<UserModalProps> = ({
  isOpen,
  onClose,
  onSave,
  userId,
  initialData,
  companyId,
}) => {
  const isEditMode = !!userId;

  const [formData, setFormData] = useState<UserFormData>({
    company_id: companyId,
    company_role: "user",
    full_name: "",
    email: "",
    password: "",
  });

  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  // Загружаем начальные данные при редактировании
  useEffect(() => {
    if (isEditMode && initialData) {
      setFormData({
        company_id: companyId,
        company_role: initialData.company_role,
        full_name: initialData.full_name,
        email: initialData.email,
      });
    } else {
      setFormData({
        company_id: companyId,
        company_role: "user",
        full_name: "",
        email: "",
        password: "",
      });
      setConfirmPassword("");
    }
    setError(null);
  }, [isEditMode, initialData, companyId, isOpen]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setError(null);
  };

  const handleRoleChange = (role: "admin" | "user") => {
    setFormData((prev) => ({
      ...prev,
      company_role: role,
    }));
    setError(null);
  };

  const handleSubmit = async () => {
    setAttemptedSubmit(true);

    // Валидация
    if (!formData.full_name.trim()) {
      setError("Введите полное имя");
      return;
    }

    if (!formData.email.trim()) {
      setError("Введите email");
      return;
    }

    if (!isEditMode) {
      if (!formData.password || formData.password.length < 6) {
        setError("Пароль должен содержать минимум 6 символов");
        return;
      }

      if (formData.password !== confirmPassword) {
        setError("Пароли не совпадают");
        return;
      }
    }

    try {
      setIsSaving(true);
      setError(null);
      await onSave(formData);
      onClose();
    } catch (err) {
      logger.error("Ошибка при сохранении пользователя:", err);
      setError(
        err instanceof Error ? err.message : "Не удалось сохранить пользователя"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    onClose();
    setTimeout(() => {
      setFormData({
        company_id: companyId,
        company_role: "user",
        full_name: "",
        email: "",
        password: "",
      });
      setConfirmPassword("");
      setError(null);
      setAttemptedSubmit(false);
    }, 300);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 animate-fadeIn">
      <div className="bg-white rounded-[10px] w-[343px] max-h-[90vh] overflow-auto shadow-lg animate-slideIn">
        {/* Верхняя секция */}
        <div className="h-[40px] bg-[#F3F7FF] flex items-center justify-between px-[10px] sticky top-0 z-10 rounded-t-[10px]">
          <div className="flex items-center">
            <span className="font-['Montserrat'] font-semibold text-[14px] text-[#415170]">
              {isEditMode ? "Редактировать пользователя" : "Добавить пользователя"}
            </span>
          </div>
          <button
            onClick={handleClose}
            className="w-[20px] h-[20px] flex items-center justify-center"
          >
            <img
              src={closeIcon}
              alt="Закрыть"
              className="w-[20px] h-[20px]"
              style={{
                filter:
                  "invert(49%) sepia(10%) saturate(1011%) hue-rotate(178deg) brightness(96%) contrast(90%)",
              }}
            />
          </button>
        </div>

        {/* Содержимое */}
        <div className="pt-[10px] pb-[20px] px-[26px]">


          {/* Форма с инпутами */}
          <form
            className="mb-[20px]"
            autoComplete="off"
            onSubmit={(e) => e.preventDefault()}
          >
            <TextInput
              label="Полное имя"
              name="full_name"
              value={formData.full_name}
              onChange={handleInputChange}
              placeholder="Введите полное имя"
              className="mb-[20px]"
              required={true}
              isValid={!attemptedSubmit || formData.full_name !== ""}
            />

            <TextInput
              label="Email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder="example@email.com"
              className="mb-[20px]"
              required={true}
              isValid={!attemptedSubmit || formData.email !== ""}
            />

            {/* Роль */}
            <div className="mb-[20px]">
              <label className="block text-[#415170] text-[14px] font-normal mb-[6px] ml-[6px]">
                Роль
              </label>
              <div className="space-y-[12px]">
                <label className="flex items-center gap-[12px] cursor-pointer">
                  <input
                    type="radio"
                    name="role"
                    value="user"
                    checked={formData.company_role === "user"}
                    onChange={() => handleRoleChange("user")}
                    className="w-[16px] h-[16px] text-[#0177FB]"
                  />
                  <span className="font-['Montserrat'] text-[14px] text-[#415170]">User</span>
                </label>
                <label className="flex items-center gap-[12px] cursor-pointer">
                  <input
                    type="radio"
                    name="role"
                    value="admin"
                    checked={formData.company_role === "admin"}
                    onChange={() => handleRoleChange("admin")}
                    className="w-[16px] h-[16px] text-[#0177FB]"
                  />
                  <span className="font-['Montserrat'] text-[14px] text-[#415170]">Admin</span>
                </label>
              </div>
            </div>

            {/* Пароль (только при создании) */}
            {!isEditMode && (
              <>
                <PasswordInput
                  label="Пароль"
                  name="password"
                  value={formData.password || ""}
                  onChange={handleInputChange}
                  placeholder="Минимум 6 символов"
                  className="mb-[20px]"
                  showToggle
                  required
                  isValid={!attemptedSubmit || formData.password !== ""}
                />

                <PasswordInput
                  label="Подтверждение пароля"
                  name="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Повторите пароль"
                  showToggle
                  required
                  isValid={!attemptedSubmit || confirmPassword !== ""}
                />
              </>
            )}
          </form>

          {/* Показать сообщение об ошибке, если есть */}
          {error && (
            <div className="bg-[#FFF0ED] border border-[#FF4C00] rounded-[8px] p-[10px] mb-[15px]">
              <p className="text-[#FF4C00] text-[12px]">{error}</p>
            </div>
          )}

          {/* Кнопки действий */}
          <div className="flex space-x-[10px] mb-[15px]">
            <button
              onClick={handleClose}
              disabled={isSaving}
              className="flex-1 py-[12px] bg-[#EFF6FF] text-[#0177FB] font-medium text-[12px] rounded-[8px] hover:bg-[#D4E5FF] transition-colors"
            >
              Отмена
            </button>

            <button
              onClick={handleSubmit}
              disabled={isSaving}
              className={`flex-1 py-[12px] bg-[#0177FB] text-white font-semibold text-[12px] rounded-[8px] hover:bg-[#0165D4] transition-colors ${
                isSaving ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              {isSaving
                ? "Сохранение..."
                : isEditMode
                ? "Сохранить"
                : "Создать"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserModal;