import React, { useState, useEffect } from "react";
import dotsIcon from "../../../assets/icons/dots.svg";
import { logger } from "../../../utils/logger";

interface TableHeaderProps {
  title: string;
  showDots?: boolean;
  isDraggable?: boolean;
  isDragging?: boolean;
  onDotsClick?: (event: React.MouseEvent) => void;
  columnWidth?: number;
}

export const TableHeader: React.FC<TableHeaderProps> = ({
  title,
  showDots = true,
  isDraggable = true,
  isDragging = false,
  onDotsClick,
  columnWidth,
}) => {
  const [canShowDots, setCanShowDots] = useState(true);
  const [displayTitle, setDisplayTitle] = useState(title);
  const [shouldApplyClamp, setShouldApplyClamp] = useState(false);
  const [lineClampValue, setLineClampValue] = useState(3);

  // Единый эффект для определения canShowDots и обрезки текста
  // Сначала проверяем, помещается ли весь текст (с учетом переноса на 3 строки) С кнопкой
  useEffect(() => {
    if (!columnWidth || !title) {
      setDisplayTitle(title);
      setCanShowDots(true);
      setShouldApplyClamp(false);
      return;
    }

    try {
      const padding = 40; // px-[10px] с каждой стороны (10px слева + 10px справа = 20px)
      const dotsWidth = 25; // Ширина кнопки с точками (w-[25px])
      const marginRight = 10; // mr-[10px] отступ справа от кнопки
      const dotsTotalWidth = dotsWidth + marginRight; // Общая ширина, занимаемая кнопкой (25px + 10px = 35px)

      // Проверяем, помещается ли текст БЕЗ кнопки (с учетом переноса на 3 строки)
      const availableWidthWithoutDots = columnWidth - padding;
      
      // Проверяем, помещается ли текст С кнопкой (с учетом переноса на 3 строки)
      const availableWidthWithDots = columnWidth - padding - dotsTotalWidth;

      // Сначала проверяем, помещается ли первое слово С кнопкой
      // Это более точная проверка для определения, нужно ли скрывать кнопку
      const words = title.split(/\s+/);
      let firstWordWidth = 0;
      if (words.length > 0) {
        const firstWord = words[0];
        const firstWordSpan = document.createElement("span");
        firstWordSpan.className = "font-[Montserrat] font-semibold text-xs leading-[120%]";
        firstWordSpan.style.position = "absolute";
        firstWordSpan.style.visibility = "hidden";
        firstWordSpan.style.whiteSpace = "nowrap";
        firstWordSpan.textContent = firstWord;

        document.body.appendChild(firstWordSpan);
        firstWordWidth = firstWordSpan.offsetWidth;
        document.body.removeChild(firstWordSpan);
      }

      // Проверяем, помещается ли первое слово С кнопкой
      const firstWordFitsWithDots = firstWordWidth <= availableWidthWithDots;

      // Проверяем, помещается ли весь текст в одну строку (без переноса) С кнопкой
      const fullTextSpanWithDots = document.createElement("span");
      fullTextSpanWithDots.className = "font-[Montserrat] font-semibold text-xs leading-[120%]";
      fullTextSpanWithDots.style.position = "absolute";
      fullTextSpanWithDots.style.visibility = "hidden";
      fullTextSpanWithDots.style.whiteSpace = "nowrap";
      fullTextSpanWithDots.textContent = title;

      document.body.appendChild(fullTextSpanWithDots);
      const fullTextWidthWithDots = fullTextSpanWithDots.offsetWidth;
      const fullTextFitsInOneLineWithDots = fullTextWidthWithDots <= availableWidthWithDots;
      document.body.removeChild(fullTextSpanWithDots);

      // Проверяем, помещается ли весь текст в одну строку (без переноса) БЕЗ кнопки
      const fullTextSpanWithoutDots = document.createElement("span");
      fullTextSpanWithoutDots.className = "font-[Montserrat] font-semibold text-xs leading-[120%]";
      fullTextSpanWithoutDots.style.position = "absolute";
      fullTextSpanWithoutDots.style.visibility = "hidden";
      fullTextSpanWithoutDots.style.whiteSpace = "nowrap";
      fullTextSpanWithoutDots.textContent = title;

      document.body.appendChild(fullTextSpanWithoutDots);
      const fullTextWidthWithoutDots = fullTextSpanWithoutDots.offsetWidth;
      const fullTextFitsInOneLineWithoutDots = fullTextWidthWithoutDots <= availableWidthWithoutDots;
      document.body.removeChild(fullTextSpanWithoutDots);

      // Используем максимальную высоту для 3 строк (примерно 43px для text-xs leading-[120%])
      const lineHeight = 14.4; // text-xs = 12px, leading-[120%] = 14.4px
      const maxHeightFor3Lines = lineHeight * 3; // ~43.2px

      // Упрощенная проверка: проверяем только высоту текста С кнопкой
      // Если текст помещается на 3 строки (по высоте) - показываем кнопку
      // ВАЖНО: воспроизводим условия реального элемента (min-w-0, box-sizing и т.д.)
      const tempSpanWithDots = document.createElement("span");
      tempSpanWithDots.className = "font-[Montserrat] font-semibold text-xs leading-[120%]";
      tempSpanWithDots.style.position = "absolute";
      tempSpanWithDots.style.visibility = "hidden";
      tempSpanWithDots.style.width = `${availableWidthWithDots}px`;
      tempSpanWithDots.style.minWidth = "0"; // min-w-0 из реального элемента
      tempSpanWithDots.style.boxSizing = "content-box"; // По умолчанию
      tempSpanWithDots.style.whiteSpace = "normal";
      tempSpanWithDots.style.wordWrap = "break-word";
      tempSpanWithDots.textContent = title;

      document.body.appendChild(tempSpanWithDots);
      const textHeightWithDots = tempSpanWithDots.offsetHeight;
      // Текст помещается, если его высота не превышает максимальную для 3 строк
      const textFitsWithDots = textHeightWithDots <= maxHeightFor3Lines + 1;
      document.body.removeChild(tempSpanWithDots);

      // Проверяем, помещается ли текст БЕЗ кнопки (для обрезки текста через JS, если нужно)
      // ВАЖНО: воспроизводим условия реального элемента
      const tempSpanWithoutDots = document.createElement("span");
      tempSpanWithoutDots.className = "font-[Montserrat] font-semibold text-xs leading-[120%]";
      tempSpanWithoutDots.style.position = "absolute";
      tempSpanWithoutDots.style.visibility = "hidden";
      tempSpanWithoutDots.style.width = `${availableWidthWithoutDots}px`;
      tempSpanWithoutDots.style.minWidth = "0"; // min-w-0 из реального элемента
      tempSpanWithoutDots.style.boxSizing = "content-box"; // По умолчанию
      tempSpanWithoutDots.style.whiteSpace = "normal";
      tempSpanWithoutDots.style.wordWrap = "break-word";
      tempSpanWithoutDots.textContent = title;

      document.body.appendChild(tempSpanWithoutDots);
      const textHeightWithoutDots = tempSpanWithoutDots.offsetHeight;
      const textFitsWithoutDots = textHeightWithoutDots <= maxHeightFor3Lines + 1;
      document.body.removeChild(tempSpanWithoutDots);

      // Упрощенная логика: кнопка показывается только если:
      // 1. Первое слово помещается С кнопкой И
      // 2. Весь текст помещается на 3 строки С кнопкой (по высоте)
      const shouldShowDots = showDots && firstWordFitsWithDots && textFitsWithDots;
      setCanShowDots(shouldShowDots);

      // Определяем, помещается ли текст в одну строку
      // Если кнопка видима - проверяем с учетом кнопки
      // Если кнопка невидима - проверяем без учета кнопки (вся доступная ширина)
      const fullTextFitsInOneLine = shouldShowDots ? fullTextFitsInOneLineWithDots : fullTextFitsInOneLineWithoutDots;

      // Определяем высоту текста
      // Если кнопка видима - проверяем с учетом кнопки
      // Если кнопка невидима - проверяем без учета кнопки (вся доступная ширина)
      const textHeight = shouldShowDots ? textHeightWithDots : textHeightWithoutDots;

      // Определяем количество строк, которое занимает текст
      const numberOfLines = Math.ceil(textHeight / lineHeight);

      // Определяем значение line-clamp в зависимости от ситуации
      let clampValue = 3;
      if (!fullTextFitsInOneLine) {
        // Если текст не помещается в одну строку, используем количество строк, которое он занимает
        // но не более 3
        clampValue = Math.min(numberOfLines, 3);
        // Если текст занимает 1-2 строки, но не помещается в одну строку, используем 1 для обрезки
        // Это обеспечит обрезку текста тремя точками, даже если он занимает 1-2 строки
        if (numberOfLines <= 2) {
          clampValue = 1;
        }
      }

      setLineClampValue(clampValue);

      // ВАЖНО: Применяем CSS clamp если:
      // 1. Кнопка показывается (shouldShowDots = true) ИЛИ
      // 2. Текст не помещается БЕЗ кнопки по высоте (textFitsWithoutDots = false) ИЛИ
      // 3. Текст не помещается в одну строку (fullTextFitsInOneLine = false)
      // Это обеспечивает обрезку текста тремя точками во всех случаях, когда текст не помещается
      setShouldApplyClamp(shouldShowDots || !textFitsWithoutDots || !fullTextFitsInOneLine);

      // ВАЖНО: Когда кнопка невидима, обрезка текста происходит ТОЛЬКО через CSS clamp
      // Не используем обрезку через JavaScript, чтобы текст мог полностью заполнять доступное пространство
      // CSS clamp автоматически обрежет текст тремя точками, если он не помещается
      setDisplayTitle(title);
    } catch (error) {
      logger.error("Ошибка при обработке заголовка:", error);
      setDisplayTitle(title);
      setCanShowDots(true);
      setShouldApplyClamp(false);
    }
  }, [title, columnWidth, showDots]);

  return (
    <div
      className={`group relative flex items-start justify-between h-[58px] border-r border-b border-t border-[#D9E7FF] py-0 px-0 m-0 w-full min-w-0 ${
        isDraggable ? "draggable-column" : ""
      } ${isDragging ? "opacity-75" : ""}`}
      style={{
        backgroundColor: "#EFF6FF",
      }}
    >
      <span 
        className={`font-[Montserrat] font-semibold text-xs leading-[120%] text-[#415170] px-[10px] text-left flex-1 min-w-0 self-center ${shouldApplyClamp ? 'column-header-text' : ''}`}
        style={shouldApplyClamp ? {
          WebkitLineClamp: lineClampValue,
          lineClamp: lineClampValue,
        } : undefined}
      >
        {displayTitle}
      </span>

      {/* Кнопка по умолчанию - показывается если помещается */}
      {showDots && canShowDots && (
        <div
          className="mr-[10px] cursor-pointer hover:bg-[#D9E7FF] rounded transition-colors min-w-[25px] w-[25px] h-[25px] flex items-center justify-center flex-shrink-0 self-center"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDotsClick?.(e);
          }}
        >
          <img src={dotsIcon} alt="Опции" className="w-[25px] h-[25px]" />
        </div>
      )}

      {/* Кнопка при hover - показывается поверх текста если не помещается */}
      {showDots && !canShowDots && (
        <div
          className={`absolute top-1/2 cursor-pointer hover:bg-[#D9E7FF] rounded transition-all duration-200 min-w-[25px] w-[25px] h-[25px] flex items-center justify-center flex-shrink-0 opacity-0 group-hover:opacity-100 z-10 ${
            columnWidth && columnWidth <= 50
              ? "left-1/2 -translate-x-1/2 -translate-y-1/2"
              : "right-[10px] -translate-y-1/2"
          }`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDotsClick?.(e);
          }}
        >
          <img src={dotsIcon} alt="Опции" className="w-[25px] h-[25px]" />
        </div>
      )}
    </div>
  );
};
