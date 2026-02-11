import { logger } from '../../../utils/logger';

// Функция для определения яркости цвета (светлый/темный)
export const getColorBrightness = (color: string): number => {
  // Удаляем # если есть и приводим к нижнему регистру
  let hex = color.replace("#", "").toLowerCase();

  // Если короткий формат (#RGB), расширяем до #RRGGBB
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((char) => char + char)
      .join("");
  }

  // Проверяем корректность hex цвета
  if (hex.length !== 6 || !/^[0-9a-f]{6}$/i.test(hex)) {
    logger.warn(`Некорректный hex цвет: ${color}`);
    return 128; // Возвращаем средний уровень яркости для некорректных цветов
  }

  // Конвертируем в RGB
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);

  // Формула для определения яркости (0-255)
  // Используем стандартную формулу luminance
  return (r * 299 + g * 587 + b * 114) / 1000;
};

// Функция для определения контрастного цвета текста
export const getContrastTextColor = (backgroundColor: string): string => {
  const brightness = getColorBrightness(backgroundColor);
  // Если яркость > 128, то фон светлый - используем темный текст
  // Если яркость <= 128, то фон темный - используем светлый текст
  return brightness > 128 ? "#111111" : "#FFFFFF";
};
