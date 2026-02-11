import { useState, useRef, useEffect, useCallback } from "react";
import closeIcon from "../../assets/icons/close.svg";
import { hexToHsv, hsvToHex, DEFAULT_PRESET_COLORS } from "./colorUtils";

export interface ColorPickerProps {
  /** Текущий цвет в формате HEX (#RRGGBB) */
  value: string;
  /** Callback при применении цвета */
  onApply: (color: string) => void;
  /** Callback при отмене */
  onCancel: () => void;
  /** Позиция попапа */
  position?: { x: number; y: number };
  /** Preset цвета (по умолчанию 9 стандартных) */
  presetColors?: string[];
  /** Заголовок попапа (по умолчанию "Цвет элемента") */
  title?: string;
}

export const ColorPicker = ({
  value,
  onApply,
  onCancel,
  position = { x: 100, y: 100 },
  presetColors = DEFAULT_PRESET_COLORS,
  title = "Цвет элемента",
}: ColorPickerProps) => {
  const [tempColor, setTempColor] = useState(value.toUpperCase());
  const [isMouseDown, setIsMouseDown] = useState(false);
  const colorPickerRef = useRef<HTMLDivElement>(null);

  // Получаем HSV значения для текущего цвета
  const [currentHue, currentSaturation, currentValue] = hexToHsv(tempColor);

  // Обновляем tempColor при изменении value извне
  useEffect(() => {
    setTempColor(value.toUpperCase());
  }, [value]);

  // Закрытие по клику вне области
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        colorPickerRef.current &&
        !colorPickerRef.current.contains(event.target as Node)
      ) {
        onCancel();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onCancel]);

  // Закрытие по Escape
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCancel();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  // Обновление цвета по позиции в основной области (saturation/value)
  const updateColorFromPosition = useCallback(
    (e: React.MouseEvent, element: HTMLElement) => {
      const rect = element.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

      const saturation = x * 100;
      const brightness = (1 - y) * 100;
      const newColor = hsvToHex(currentHue, saturation, brightness);
      setTempColor(newColor);
    },
    [currentHue]
  );

  // Обновление hue по позиции в hue slider
  const updateHueFromPosition = useCallback(
    (e: React.MouseEvent, element: HTMLElement) => {
      const rect = element.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const newHue = x * 360;
      const newColor = hsvToHex(newHue, currentSaturation, currentValue);
      setTempColor(newColor);
    },
    [currentSaturation, currentValue]
  );

  // Обработчик изменения HEX инпута
  const handleHexChange = (hex: string) => {
    if (hex.startsWith("#") && hex.length <= 7) {
      setTempColor(hex.toUpperCase());
    } else if (!hex.startsWith("#") && hex.length <= 6) {
      setTempColor("#" + hex.toUpperCase());
    }
  };

  // Применение цвета
  const handleApply = () => {
    onApply(tempColor);
  };

  return (
    <>
      {/* Color Picker попап */}
      <div
        ref={colorPickerRef}
        className="fixed bg-white rounded-[8px] shadow-[0px_0px_4px_0px_rgba(65,81,112,0.2)] z-[10000] w-[247px]"
        style={{
          left: `${position.x}px`,
          top: `${position.y}px`,
        }}
      >
        {/* Заголовок */}
        <div className="bg-[#f3f7ff] flex items-center justify-between p-[10px] rounded-t-[8px]">
          <span className="font-['Montserrat'] font-semibold text-[14px] text-[#415170]">
            {title}
          </span>
          <button
            onClick={onCancel}
            className="text-[#67758F] hover:text-[#415170] transition-colors"
          >
            <img src={closeIcon} alt="Закрыть" className="w-[20px] h-[20px]" />
          </button>
        </div>

        {/* Цветовая область */}
        <div className="flex flex-col gap-[6px] pt-[10px] pb-[14px] px-[10px]">
          {/* Превью выбранного цвета */}
          <div
            className="w-[73px] h-[30px] rounded-[8px]"
            style={{ backgroundColor: tempColor }}
          />

          {/* Основная цветовая палитра (насыщенность и яркость) */}
          <div
            data-color-area="main"
            className="w-[227px] h-[146px] rounded-[8px] relative cursor-crosshair select-none"
            style={{
              background: `linear-gradient(to top, black 0%, transparent 100%),
                           linear-gradient(to right, white 0%, hsl(${currentHue}, 100%, 50%) 100%)`,
            }}
            onMouseDown={(e) => {
              setIsMouseDown(true);
              updateColorFromPosition(e, e.currentTarget);
            }}
            onMouseMove={(e) => {
              if (isMouseDown) {
                updateColorFromPosition(e, e.currentTarget);
              }
            }}
            onMouseUp={() => setIsMouseDown(false)}
            onMouseLeave={() => setIsMouseDown(false)}
            onClick={(e) => {
              updateColorFromPosition(e, e.currentTarget);
            }}
          >
            {/* Индикатор выбранного цвета */}
            <div
              className="absolute w-[12px] h-[12px] border-2 border-white rounded-full pointer-events-none shadow-sm"
              style={{
                left: `${currentSaturation}%`,
                top: `${100 - currentValue}%`,
                transform: "translate(-50%, -50%)",
                backgroundColor: tempColor,
              }}
            />
          </div>

          {/* Ползунок выбора оттенка */}
          <div
            data-color-area="hue"
            className="w-[227px] h-[17px] rounded-[8px] relative cursor-pointer select-none"
            style={{
              background:
                "linear-gradient(to right, #FF0000 0%, #FFFF00 16.67%, #00FF00 33.33%, #00FFFF 50%, #0000FF 66.67%, #FF00FF 83.33%, #FF0000 100%)",
            }}
            onMouseDown={(e) => {
              setIsMouseDown(true);
              updateHueFromPosition(e, e.currentTarget);
            }}
            onMouseMove={(e) => {
              if (isMouseDown) {
                updateHueFromPosition(e, e.currentTarget);
              }
            }}
            onMouseUp={() => setIsMouseDown(false)}
            onMouseLeave={() => setIsMouseDown(false)}
            onClick={(e) => {
              updateHueFromPosition(e, e.currentTarget);
            }}
          >
            {/* Индикатор оттенка */}
            <div
              className="absolute w-[4px] h-[21px] bg-white border border-gray-300 rounded-sm pointer-events-none shadow-sm"
              style={{
                left: `${(currentHue / 360) * 100}%`,
                top: "50%",
                transform: "translate(-50%, -50%)",
              }}
            />
          </div>

          {/* HEX инпут */}
          <div className="bg-[#f6f6f6] w-[118px] h-[38px] rounded-[8px] px-[10px] flex items-center gap-[10px]">
            <span className="font-['Montserrat'] font-semibold text-[12px] text-[#c3c3c3]">
              HEX
            </span>
            <input
              type="text"
              value={tempColor}
              onChange={(e) => handleHexChange(e.target.value)}
              className="flex-1 bg-transparent outline-none text-[12px] text-[#415170] font-['Montserrat']"
            />
          </div>

          {/* Палитра готовых цветов */}
          <div className="flex gap-[4px]">
            {presetColors.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setTempColor(color.toUpperCase())}
                className={`w-[22px] h-[22px] rounded-[6px] transition-all ${
                  tempColor.toUpperCase() === color.toUpperCase()
                    ? "ring-2 ring-[#0177FB] ring-offset-1"
                    : ""
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        {/* Кнопки */}
        <div className="flex justify-between items-center h-[48px] p-[10px] border-t border-[#f3f7ff] rounded-b-[8px]">
          <button
            onClick={onCancel}
            className="h-[28px] px-[10px] rounded-[8px] bg-[#bbb] font-['Montserrat'] font-semibold text-[12px] text-[#415170] hover:bg-[#aaa] transition-colors flex items-center justify-center"
          >
            Отмена
          </button>
          <button
            onClick={handleApply}
            className="h-[28px] px-[10px] rounded-[8px] bg-[#0177FB] font-['Montserrat'] font-semibold text-[12px] text-white hover:bg-[#0159C7] transition-colors flex items-center justify-center"
          >
            Сохранить
          </button>
        </div>
      </div>

      {/* Глобальные обработчики мыши для плавного drag */}
      <div
        className="fixed inset-0 pointer-events-none z-[9999]"
        onMouseUp={() => setIsMouseDown(false)}
        onMouseMove={(e) => {
          if (isMouseDown && colorPickerRef.current) {
            const elementFromPoint = document.elementFromPoint(
              e.clientX,
              e.clientY
            );
            if (elementFromPoint) {
              const colorArea = elementFromPoint.closest(
                '[data-color-area="main"]'
              );
              const hueArea = elementFromPoint.closest(
                '[data-color-area="hue"]'
              );

              if (colorArea) {
                updateColorFromPosition(e as any, colorArea as HTMLElement);
              } else if (hueArea) {
                updateHueFromPosition(e as any, hueArea as HTMLElement);
              }
            }
          }
        }}
      />
    </>
  );
};
