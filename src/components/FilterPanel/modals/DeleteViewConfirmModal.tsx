import React, { useState, useCallback, useEffect } from "react";
import closeIcon from "../../../assets/icons/close.svg";

interface DeleteViewConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  viewName: string | null;
}

export const DeleteViewConfirmModal: React.FC<DeleteViewConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  viewName,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);

  // Сбрасываем состояние при закрытии
  useEffect(() => {
    if (!isOpen) {
      setIsDeleting(false);
    }
  }, [isOpen]);

  const handleConfirm = useCallback(async () => {
    setIsDeleting(true);
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      // Ошибка обрабатывается в onConfirm
    } finally {
      setIsDeleting(false);
    }
  }, [onConfirm, onClose]);

  const handleClose = useCallback(() => {
    if (!isDeleting) {
      onClose();
    }
  }, [onClose, isDeleting]);

  // Escape key handler
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isDeleting) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, isDeleting]);

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black bg-opacity-30"
        style={{ zIndex: 70 }}
        onClick={handleClose}
      />

      {/* Модальное окно */}
      <div
        className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white rounded-[8px] shadow-xl w-[340px] overflow-hidden"
        style={{ zIndex: 70 }}
      >
        {/* Заголовок */}
        <div className="flex items-center justify-between p-[10px] bg-[#FEF2F2]">
          <p className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
            Удалить вид
          </p>
          <button
            onClick={handleClose}
            disabled={isDeleting}
            className="w-[20px] h-[20px] flex items-center justify-center text-[#67758F] hover:text-[#415170] transition-colors disabled:opacity-50"
          >
            <img src={closeIcon} alt="Закрыть" className="w-[16px] h-[16px]" />
          </button>
        </div>

        {/* Содержимое */}
        <div className="p-[16px]">
          <p className="font-['Montserrat'] text-[13px] text-[#415170] leading-[140%]">
            Вы действительно хотите удалить вид{" "}
            <span className="font-semibold">"{viewName}"</span>?
          </p>
          <p className="font-['Montserrat'] text-[12px] text-[#67758F] mt-[8px] leading-[140%]">
            Это действие нельзя отменить. Все настройки фильтров и колонок этого вида будут удалены.
          </p>

          {/* Кнопки */}
          <div className="flex gap-[8px] justify-end mt-[16px]">
            <button
              onClick={handleClose}
              disabled={isDeleting}
              className="px-[12px] py-[8px] text-[#67758F] font-medium text-[12px] leading-[100%] hover:text-[#415170] transition-colors disabled:opacity-50"
            >
              Отмена
            </button>
            <button
              onClick={handleConfirm}
              disabled={isDeleting}
              className="px-[12px] py-[8px] bg-[#FF4C00] text-white rounded-[6px] font-['Montserrat'] font-medium text-[12px] leading-[100%] hover:bg-[#E63E00] transition-colors disabled:bg-[#D1D5DB] disabled:cursor-not-allowed"
            >
              {isDeleting ? (
                <div className="flex items-center gap-[6px]">
                  <div className="w-[12px] h-[12px] border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Удаление...
                </div>
              ) : (
                "Удалить"
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
