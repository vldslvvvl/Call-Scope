import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

interface CreateDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (name: string) => void;
  initialName?: string;
  isEditing?: boolean;
}

export const CreateDashboardModal: React.FC<CreateDashboardModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialName = '',
  isEditing = false,
}) => {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');

  useEffect(() => {
    setName(initialName);
    setError('');
  }, [initialName, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Введите название дашборда');
      return;
    }
    onSubmit(name.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[5000]"
      onClick={onClose}
      onKeyDown={handleKeyDown}
    >
      <div
        className="bg-white rounded-[16px] shadow-xl w-[400px] mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-[20px] py-[16px] border-b border-[#EBF2FF]">
          <h2 className="text-[18px] font-semibold text-[#415170]">
            {isEditing ? 'Переименовать дашборд' : 'Создать дашборд'}
          </h2>
          <button
            onClick={onClose}
            className="w-[28px] h-[28px] flex items-center justify-center hover:bg-[#F6F6F6] rounded-[6px] transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path
                d="M1 1L13 13M1 13L13 1"
                stroke="#415170"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="px-[20px] py-[20px]">
          <div className="mb-[16px]">
            <label className="block text-[14px] font-medium text-[#415170] mb-[8px]">
              Название
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="Введите название дашборда"
              className="w-full h-[38px] bg-[#F6F6F6] border border-[#F6F6F6] rounded-[8px] px-[10px] outline-none focus:border-[#0177FB] transition-colors text-[14px] text-[#415170]"
              autoFocus
            />
            {error && (
              <p className="text-[12px] text-[#FF4B55] mt-[4px]">{error}</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-[8px]">
            <button
              type="button"
              onClick={onClose}
              className="px-[16px] py-[8px] bg-[#F6F6F6] text-[#415170] rounded-[8px] hover:bg-[#EBEDF1] transition-colors text-[14px] font-medium"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="px-[16px] py-[8px] bg-[#0177FB] text-white rounded-[8px] hover:bg-[#0159C7] transition-colors text-[14px] font-medium"
            >
              {isEditing ? 'Сохранить' : 'Создать'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
