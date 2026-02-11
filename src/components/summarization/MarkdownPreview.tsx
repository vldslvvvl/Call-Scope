import React from "react";

interface MarkdownPreviewProps {
  content: string;
  maxLines?: number;
}

/**
 * Компонент для компактного превью Markdown текста в списке
 * Извлекает ключевые пункты и форматирует их для краткого отображения
 */
const MarkdownPreview: React.FC<MarkdownPreviewProps> = ({
  content,
  maxLines = 5,
}) => {
  // Извлекаем ключевые строки для превью
  const previewContent = React.useMemo(() => {
    const lines = content.split("\n");
    const keyLines: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();

      // Пропускаем пустые строки, заголовки H1, таблицы и разделители
      if (
        !trimmed ||
        trimmed.startsWith("#") ||
        trimmed.startsWith("|") ||
        trimmed.match(/^[-=]{3,}$/)
      ) {
        continue;
      }

      // Очищаем от markdown разметки для превью
      let cleaned = trimmed;
      
      // Убираем жирный текст, оставляя содержимое
      cleaned = cleaned.replace(/\*\*([^*]+)\*\*/g, "$1");
      
      // Убираем маркеры списков
      cleaned = cleaned.replace(/^[-*+]\s+/, "");
      cleaned = cleaned.replace(/^\d+\.\s+/, "");

      if (cleaned) {
        keyLines.push(cleaned);
      }

      // Ограничиваем количество строк
      if (keyLines.length >= maxLines) {
        break;
      }
    }

    return keyLines.join(" ");
  }, [content, maxLines]);

  return (
    <p className="line-clamp-5 font-['Montserrat'] text-[12px] text-[#415170] leading-[1.5]">
      {previewContent}
    </p>
  );
};

export default MarkdownPreview;

