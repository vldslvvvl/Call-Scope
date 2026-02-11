import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { Z_INDEX } from "../../../utils/zIndexLayers";

interface ToastProps {
  message: string;
  visible: boolean;
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, visible, onClose }) => {
  useEffect(() => {
    if (visible) {
      const timer = setTimeout(() => {
        onClose();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [visible, onClose]);

  if (!visible) return null;

  const toastContent = (
    <div
      className="fixed bottom-[20px] left-[50%] translate-x-[-50%] bg-[#FFFFFF] text-[#415170] px-[24px] py-[12px] rounded-[8px] shadow-lg transition-all duration-300"
      style={{ zIndex: Z_INDEX.TOAST }}
    >
      <p className="text-[12px] font-medium">{message}</p>
    </div>
  );

  // Рендерим Toast через Portal в body, чтобы он был вне stacking context CallTable
  return createPortal(toastContent, document.body);
};
