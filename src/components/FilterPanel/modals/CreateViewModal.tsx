import React, { useState, useRef, useEffect, useCallback } from "react";
import closeIcon from "../../../assets/icons/close.svg";

interface CreateViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (viewName: string) => Promise<void>;
  mode?: 'create' | 'save'; // Режим: 'create' - создание локального вида, 'save' - сохранение на бэке
  initialName?: string; // Начальное название (для режима сохранения)
}

export const CreateViewModal: React.FC<CreateViewModalProps> = ({
  isOpen,
  onClose,
  onCreate,
  mode = 'create',
  initialName = '',
}) => {
  const [newViewName, setNewViewName] = useState("");
  const [isCreatingView, setIsCreatingView] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Сбрасываем название при открытии модального окна
  useEffect(() => {
    if (isOpen) {
      setNewViewName(initialName || "");
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }
  }, [isOpen, initialName]);

  const handleCreate = useCallback(async () => {
    if (!newViewName.trim()) return;

    setIsCreatingView(true);
    try {
      await onCreate(newViewName.trim());
      setNewViewName("");
    } catch (error) {
    } finally {
      setIsCreatingView(false);
    }
  }, [newViewName, onCreate]);

  const handleClose = useCallback(() => {
    setNewViewName("");
    onClose();
  }, [onClose]);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setNewViewName(e.target.value);
    },
    []
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" && newViewName.trim()) {
        handleCreate();
      }
    },
    [newViewName, handleCreate]
  );

  if (!isOpen) return null;

  const title = mode === 'save' ? 'Сохранить вид' : 'Создать новый вид';
  const buttonText = mode === 'save' ? 'Сохранить' : 'Добавить';

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black bg-opacity-30"
        style={{
          zIndex: 60,
        }}
        onClick={handleClose}
      />

      {/* Модальное окно */}
      <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white rounded-[8px] shadow-xl z-[70] w-[300px] overflow-hidden"
      style={{
        zIndex: 70,
      }}
      >
        {/* Заголовок */}
        <div className="flex items-center justify-between p-[10px] bg-[#F3F7FF]">
          <p className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
            {title}
          </p>
          <button
            onClick={handleClose}
            className="w-[20px] h-[20px] flex items-center justify-center text-[#67758F] hover:text-[#415170] transition-colors"
          >
            <img src={closeIcon} alt="Закрыть" className="w-[16px] h-[16px]" />
          </button>
        </div>

        {/* Содержимое */}
        <div className="p-[16px]">
          <div>
            <label className="block font-['Montserrat'] font-medium text-[12px] text-[#415170] mb-[4px] ml-[6px] leading-[100%]">
              Название вида
            </label>
            <input
              ref={inputRef}
              type="text"
              value={newViewName}
              onChange={handleInputChange}
              placeholder="Введите название вида"
              className="w-full h-[36px] px-[10px] border border-[#F6F6F6] bg-[#F6F6F6] rounded-[6px] font-['Montserrat'] text-[12px] text-[#415170] placeholder-[#9CA3AF] focus:border-[#0177FB] focus:outline-none"
              onKeyDown={handleKeyDown}
            />
          </div>

          {/* Кнопки */}
          <div className="flex gap-[8px] justify-end mt-[14px]">
            <button
              onClick={handleClose}
              className="px-[12px] py-[8px] text-[#67758F] font-medium text-[12px] leading-[100%] hover:text-[#415170] transition-colors"
            >
              Отмена
            </button>
            <button
              onClick={handleCreate}
              disabled={!newViewName.trim() || isCreatingView}
              className="px-[12px] py-[8px] bg-[#0177FB] text-white rounded-[6px] font-['Montserrat'] font-medium text-[12px] leading-[100%] hover:bg-[#0159C7] transition-colors disabled:bg-[#D1D5DB] disabled:cursor-not-allowed"
            >
              {isCreatingView ? (
                <div className="flex items-center gap-[6px]">
                  <div className="w-[12px] h-[12px] border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  {mode === 'save' ? 'Сохранение...' : 'Создание...'}
                </div>
              ) : (
                buttonText
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
