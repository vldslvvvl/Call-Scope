import React, { useState, useEffect } from "react";
import { patchToApi } from "../services/apiClient";
import { logger } from "../utils/logger";

interface EditCompanyModalProps {
  isOpen: boolean;
  onClose: () => void;
  company: Record<string, any> | null;
  onCompanyUpdated: () => void;
}

const EditCompanyModal: React.FC<EditCompanyModalProps> = ({
  isOpen,
  onClose,
  company,
  onCompanyUpdated,
}) => {
  const [formData, setFormData] = useState({
    name: "",
    firm_name: "",
    bitrix_company_id: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Заполняем форму данными компании при открытии модального окна
  useEffect(() => {
    if (isOpen && company) {
      setFormData({
        name: company.name || "",
        firm_name: company.firm_name || "",
        bitrix_company_id: company.bitrix_company_id || "",
      });
      setError(null);
    }
  }, [isOpen, company]);

  // Обработчик изменения полей формы
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  // Обработчик отправки формы
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!company?.id) {
      setError("Не удалось определить ID компании");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Отправляем PATCH запрос для обновления компании
      await patchToApi(`/companies/${company.id}`, {
        name: formData.name.trim(),
        firm_name: formData.firm_name.trim(),
        bitrix_company_id: formData.bitrix_company_id.trim(),
      });

      // Уведомляем родительский компонент об успешном обновлении
      onCompanyUpdated();
      onClose();
    } catch (err) {
      logger.error("Ошибка обновления компании:", err);

      let errorMessage = "Ошибка обновления компании";
      
      if (err instanceof Error) {
        const originalMessage = (err as any).originalMessage;
        if (originalMessage) {
          errorMessage = originalMessage;
        } else {
          if (err.message.includes("400")) {
            errorMessage = "Некорректные данные компании";
          } else if (err.message.includes("401")) {
            errorMessage = "Необходима авторизация";
          } else if (err.message.includes("403")) {
            errorMessage = "Нет доступа к редактированию компании";
          } else if (err.message.includes("404")) {
            errorMessage = "Компания не найдена";
          } else if (err.message.includes("500")) {
            errorMessage = "Внутренняя ошибка сервера";
          } else {
            errorMessage = err.message;
          }
        }
      }
      
      setError(errorMessage);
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
      <div
        className="bg-white rounded-[16px] w-[400px] shadow-lg max-h-[90vh] overflow-y-auto"
      >
        {/* Заголовок */}
        <div className="flex items-center justify-between px-[10px] py-[10px] bg-[#F3F7FF] sticky top-0">
          <p className="font-['Montserrat'] font-semibold text-[14px] leading-[100%] text-[#415170]">
            Редактирование компании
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
        <form onSubmit={handleSubmit} className="px-[10px] mt-[20px] pb-[20px]">
          {/* Поле названия компании */}
          <div className="mb-[20px]">
            <label className="block font-['Montserrat'] font-medium text-[14px] leading-[120%] text-[#415170] ml-[6px] mb-[4px] font-light">
              Название компании
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="Введите название компании"
              className="w-full px-[10px] py-[15px] rounded-[8px] bg-[#F6F6F6] text-[#415170] placeholder-[#C3C3C3] font-['Montserrat'] text-[12px] leading-[100%] focus:border-[#0177FB] focus:outline-none transition-colors"
              disabled={isLoading}
            />
          </div>

          {/* Поле фирменного названия */}
          <div className="mb-[20px]">
            <label className="block font-['Montserrat'] font-medium text-[14px] leading-[120%] text-[#415170] ml-[6px] mb-[4px] font-light">
              Название фирмы            </label>
            <input
              type="text"
              name="firm_name"
              value={formData.firm_name}
              onChange={handleInputChange}
              placeholder="Введите название фирмы"
              className="w-full px-[10px] py-[15px] rounded-[8px] bg-[#F6F6F6] text-[#415170] placeholder-[#C3C3C3] font-['Montserrat'] text-[12px] leading-[100%] focus:border-[#0177FB] focus:outline-none transition-colors"
              disabled={isLoading}
            />
          </div>

          {/* Поле Bitrix Company ID */}
          <div className="mb-[20px]">
            <label className="block font-['Montserrat'] font-medium text-[14px] leading-[120%] text-[#415170] ml-[6px] mb-[4px] font-light">
              Bitrix Company ID
            </label>
            <input
              type="text"
              name="bitrix_company_id"
              value={formData.bitrix_company_id}
              onChange={handleInputChange}
              placeholder="Введите Bitrix Company ID"
              className="w-full px-[10px] py-[15px] rounded-[8px] bg-[#F6F6F6] text-[#415170] placeholder-[#C3C3C3] font-['Montserrat'] text-[12px] leading-[100%] focus:border-[#0177FB] focus:outline-none transition-colors"
              disabled={isLoading}
            />
          </div>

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
              type="submit"
              className={`flex-1 px-[24px] py-[12px] rounded-[8px] font-['Montserrat'] font-medium text-[14px] leading-[120%] transition-colors flex items-center justify-center ${
                isLoading
                  ? "bg-[#EBEDF1] text-[#BCBCBC] cursor-not-allowed"
                  : "bg-[#0177FB] text-white hover:bg-[#0159C7]"
              }`}
              disabled={isLoading}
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
              {isLoading ? "Сохранение..." : "Сохранить"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditCompanyModal;
