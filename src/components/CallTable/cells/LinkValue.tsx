import React, { useState } from "react";
import { logger } from "../../../utils/logger";
import copyIcon from "../../../assets/icons/copy.svg";
import { Toast } from "../ui/Toast";

interface LinkValueProps {
  value: string;
  searchQuery?: string;
  integrationServiceName?: string;
}

export const LinkValue: React.FC<LinkValueProps> = ({
  value,
  searchQuery = "",
  integrationServiceName: _integrationServiceName,
}) => {
  const [copied, setCopied] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);

  // Функция для удаления префикса https:// или http:// из ссылки для отображения
  const removeUrlPrefix = (url: string): string => {
    if (!url) return url;
    return url.replace(/^https?:\/\//i, "");
  };

  // Функция для копирования в буфер обмена
  const copyToClipboard = async () => {
    try {
      // Копируем полную ссылку с префиксом
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setToastVisible(true);
      setTimeout(() => {
        setCopied(false);
        setToastVisible(false);
      }, 2000);
    } catch (err) {
      logger.error("Ошибка при копировании:", err);
    }
  };

  // Обработчик клика на иконку копирования
  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await copyToClipboard();
  };

  // Обработчик клика на ссылку - открытие в новом окне
  const handleLinkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    window.open(value, '_blank', 'noopener,noreferrer');
  };
  // Функция для подсветки текста поиска
  const highlightText = (text: string, query: string): React.ReactNode => {
    if (!query || !text) return text;

    const queryLower = query.toLowerCase();
    const textLower = text.toLowerCase();
    const index = textLower.indexOf(queryLower);

    if (index === -1) return text;

    const before = text.substring(0, index);
    const match = text.substring(index, index + query.length);
    const after = text.substring(index + query.length);

    return (
      <>
        {before}
        <span style={{ color: '#FFBB38' }}>{match}</span>
        {after}
      </>
    );
  };

  // Форматируем ссылку для отображения (убираем префикс)
  const displayValue = removeUrlPrefix(value);

  return (
    <div
      className="w-full h-full rounded-full font-medium flex items-center gap-[8px] px-[10px] py-[5px] min-w-0 overflow-hidden max-w-full"
      style={{
        backgroundColor: "#F9F9F9",
        width: "100%",
        maxWidth: "100%",
      }}
    >
      {/* Ссылка */}
      <span
        onClick={handleLinkClick}
        className="font-['Montserrat'] font-medium text-[12px] text-[#0177FB] text-center truncate whitespace-nowrap min-w-0 flex-1 cursor-pointer hover:opacity-70 transition-opacity"
        style={{
          maxWidth: "100%",
        }}
        title="Открыть в новом окне"
      >
        {highlightText(displayValue, searchQuery)}
      </span>

      {/* Иконка копирования */}
      <button
        onClick={handleCopy}
        className="flex-shrink-0 w-[16px] h-[16px] flex items-center justify-center hover:opacity-70 transition-opacity"
        title={copied ? "Скопировано!" : "Копировать ссылку"}
      >
        <img
          src={copyIcon}
          alt="Копировать"
          className="w-[16px] h-[16px]"
        />
      </button>

      {/* Toast уведомление */}
      <Toast
        message="Скопировано"
        visible={toastVisible}
        onClose={() => setToastVisible(false)}
      />
    </div>
  );
};

