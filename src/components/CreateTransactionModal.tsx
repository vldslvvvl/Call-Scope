import React, { useState, useEffect } from "react";
import { postToApi } from "../services/apiClient";
import { logger } from "../utils/logger";

interface CreateTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  company: Record<string, any> | null;
  onTransactionCreated: () => void;
}

const CreateTransactionModal: React.FC<CreateTransactionModalProps> = ({
  isOpen,
  onClose,
  company,
  onTransactionCreated,
}) => {
  const [formData, setFormData] = useState({
    payment_sum: "",
    minutes: "",
    payment_type: "",
    description: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Сброс формы при открытии модального окна
  useEffect(() => {
    if (isOpen) {
      setFormData({
        payment_sum: "",
        minutes: "",
        payment_type: "",
        description: "",
      });
      setError(null);
    }
  }, [isOpen]);

  // Обработчик изменения полей формы
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };


  // Валидация формы
  const validateForm = (): boolean => {
    if (!formData.payment_sum.trim()) {
      setError("Сумма платежа обязательна для заполнения");
      return false;
    }

    if (!formData.minutes.trim()) {
      setError("Количество минут обязательно для заполнения");
      return false;
    }

    if (!formData.payment_type.trim()) {
      setError("Тип платежа обязателен для заполнения");
      return false;
    }

    if (!formData.description.trim()) {
      setError("Описание обязательно для заполнения");
      return false;
    }

    // Проверяем, что payment_sum и minutes являются числами
    const paymentSum = parseFloat(formData.payment_sum);
    const minutes = parseFloat(formData.minutes);

    if (isNaN(paymentSum)) {
      setError("Сумма платежа должна быть числом");
      return false;
    }

    if (isNaN(minutes)) {
      setError("Количество минут должно быть числом");
      return false;
    }

    return true;
  };

  // Обработчик отправки формы
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!company?.id) {
      setError("Не удалось определить ID компании");
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Подготавливаем данные для отправки
      const transactionData = {
        company_id: company.id,
        payment_sum: parseFloat(formData.payment_sum),
        minutes: parseFloat(formData.minutes),
        payment_type: formData.payment_type.trim(),
        description: formData.description.trim(),
      };

      // Отправляем POST запрос для создания транзакции
      await postToApi("/transactions", transactionData);

      // Уведомляем родительский компонент об успешном создании
      onTransactionCreated();
      onClose();
    } catch (err) {
      logger.error("Ошибка создания транзакции:", err);

      let errorMessage = "Ошибка создания транзакции";
      
      if (err instanceof Error) {
        const originalMessage = (err as any).originalMessage;
        if (originalMessage) {
          errorMessage = originalMessage;
        } else {
          if (err.message.includes("400")) {
            errorMessage = "Некорректные данные транзакции";
          } else if (err.message.includes("401")) {
            errorMessage = "Необходима авторизация";
          } else if (err.message.includes("403")) {
            errorMessage = "Нет доступа к созданию транзакций";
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
            Создание транзакции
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

        {/* Информация о компании */}
        {company && (
          <div className="px-[10px] pt-[10px]">
            <p className="text-[12px] text-[#67758F] font-['Montserrat']">
              Компания: <span className="font-medium">{company.name || company.firm_name || `ID: ${company.id}`}</span>
            </p>
          </div>
        )}

        {/* Содержимое */}
        <form onSubmit={handleSubmit} className="px-[10px] mt-[20px] pb-[20px]">
          {/* Поле суммы платежа */}
          <div className="mb-[20px]">
            <label className="block font-['Montserrat'] font-medium text-[14px] leading-[120%] text-[#415170] ml-[6px] mb-[4px] font-light">
              Сумма платежа *
            </label>
            <input
              type="number"
              name="payment_sum"
              value={formData.payment_sum}
              onChange={handleInputChange}
              placeholder="Введите сумму"
              step="0.01"
              className="w-full px-[10px] py-[15px] rounded-[8px] bg-[#F6F6F6] text-[#415170] placeholder-[#C3C3C3] font-['Montserrat'] text-[12px] leading-[100%] focus:border-[#0177FB] focus:outline-none transition-colors"
              disabled={isLoading}
            />
          </div>

          {/* Поле количества минут */}
          <div className="mb-[20px]">
            <label className="block font-['Montserrat'] font-medium text-[14px] leading-[120%] text-[#415170] ml-[6px] mb-[4px] font-light">
              Количество минут *
            </label>
            <input
              type="number"
              name="minutes"
              value={formData.minutes}
              onChange={handleInputChange}
              placeholder="Введите количество минут"
              step="1"
              className="w-full px-[10px] py-[15px] rounded-[8px] bg-[#F6F6F6] text-[#415170] placeholder-[#C3C3C3] font-['Montserrat'] text-[12px] leading-[100%] focus:border-[#0177FB] focus:outline-none transition-colors"
              disabled={isLoading}
            />
          </div>

          {/* Поле типа платежа */}
          <div className="mb-[20px]">
            <label className="block font-['Montserrat'] font-medium text-[14px] leading-[120%] text-[#415170] ml-[6px] mb-[4px] font-light">
              Тип платежа *
            </label>
            <input
              type="text"
              name="payment_type"
              value={formData.payment_type}
              onChange={handleInputChange}
              placeholder="Введите тип платежа"
              className="w-full px-[10px] py-[15px] rounded-[8px] bg-[#F6F6F6] text-[#415170] placeholder-[#C3C3C3] font-['Montserrat'] text-[12px] leading-[100%] focus:border-[#0177FB] focus:outline-none transition-colors"
              disabled={isLoading}
            />
          </div>

          {/* Поле описания */}
          <div className="mb-[20px]">
            <label className="block font-['Montserrat'] font-medium text-[14px] leading-[120%] text-[#415170] ml-[6px] mb-[4px] font-light">
              Описание *
            </label>
            <input
              type="text"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Введите описание транзакции"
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
              {isLoading ? "Создание..." : "Создать"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTransactionModal;
