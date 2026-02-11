import React from "react";

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  type?: "delete" | "warning" | "info";
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title = "Подтверждение",
  message = "Вы уверены, что хотите продолжить?",
  confirmText = "Подтвердить",
  cancelText = "Отмена",
  type = "info",
}) => {
  if (!isOpen) return null;

  const getTypeStyles = () => {
    switch (type) {
      case "delete":
        return {
          iconColor: "#FF4C00",
          confirmBg: "bg-[#FF4C00] hover:bg-[#E63E00]",
          icon: (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M11.499 4.25H4.49902V12.4167C4.49902 12.7388 4.76019 13 5.08236 13H10.9157C11.2379 13 11.499 12.7388 11.499 12.4167V4.25Z"
                stroke="#FF4C00"
                strokeWidth="1.16667"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M3.33301 4.25H12.6663"
                stroke="#FF4C00"
                strokeWidth="1.16667"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M9.74837 2.5H6.24837C5.92621 2.5 5.66504 2.76117 5.66504 3.08333V4.25H10.3317V3.08333C10.3317 2.76117 10.0705 2.5 9.74837 2.5Z"
                stroke="#FF4C00"
                strokeWidth="1.16667"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ),
        };
      case "warning":
        return {
          iconColor: "#FFA500",
          confirmBg: "bg-[#FFA500] hover:bg-[#E69500]",
          icon: (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 9V13M12 17H12.01M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                stroke="#FFA500"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ),
        };
      default:
        return {
          iconColor: "#0177FB",
          confirmBg: "bg-[#0177FB] hover:bg-[#0159C7]",
          icon: (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M9 12L11 14L15 10M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                stroke="#0177FB"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ),
        };
    }
  };

  const styles = getTypeStyles();

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleConfirm = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onConfirm();
    onClose();
  };

  const handleCancel = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center" 
      style={{ zIndex: 5000 }}
      onClick={handleBackdropClick}
    >
      {/* Модальное окно */}
      <div
        className="bg-white rounded-[16px] shadow-xl max-w-md w-full mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex items-start">
            <div className="flex-1">
              <h3 className="font-['Montserrat'] font-semibold text-[16px] text-[#415170] mb-2">
                {title}
              </h3>
              <p className="font-['Montserrat'] text-[14px] text-[#7F8899] mb-6">
                {message}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={handleConfirm}
                  className={`px-6 py-2 rounded-[8px] font-['Montserrat'] font-medium text-[14px] text-white transition-colors ${styles.confirmBg}`}
                >
                  {confirmText}
                </button>
                <button
                  onClick={handleCancel}
                  className="px-6 py-2 rounded-[8px] font-['Montserrat'] font-medium text-[14px] text-[#7F8899] bg-[#F6F6F6] hover:bg-[#E5E5E5] transition-colors"
                >
                  {cancelText}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;
