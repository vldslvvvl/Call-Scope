/**
 * Утилиты для работы с цветами в формате HSV/HEX
 */

/**
 * Конвертирует HEX цвет в HSV
 * @param hex - цвет в формате #RRGGBB
 * @returns [hue (0-360), saturation (0-100), value (0-100)]
 */
export const hexToHsv = (hex: string): [number, number, number] => {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const diff = max - min;

  let h = 0;
  if (diff !== 0) {
    if (max === r) h = ((g - b) / diff) % 6;
    else if (max === g) h = (b - r) / diff + 2;
    else h = (r - g) / diff + 4;
  }
  h = Math.round(h * 60);
  if (h < 0) h += 360;

  const s = max === 0 ? 0 : diff / max;
  const v = max;

  return [h, s * 100, v * 100];
};

/**
 * Конвертирует HSV цвет в HEX
 * @param h - hue (0-360)
 * @param s - saturation (0-100)
 * @param v - value (0-100)
 * @returns цвет в формате #RRGGBB
 */
export const hsvToHex = (h: number, s: number, v: number): string => {
  h /= 360;
  s /= 100;
  v /= 100;

  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);

  let r: number, g: number, b: number;
  switch (i % 6) {
    case 0:
      [r, g, b] = [v, t, p];
      break;
    case 1:
      [r, g, b] = [q, v, p];
      break;
    case 2:
      [r, g, b] = [p, v, t];
      break;
    case 3:
      [r, g, b] = [p, q, v];
      break;
    case 4:
      [r, g, b] = [t, p, v];
      break;
    case 5:
      [r, g, b] = [v, p, q];
      break;
    default:
      [r, g, b] = [0, 0, 0];
  }

  const toHex = (c: number) => {
    const hex = Math.round(c * 255).toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  };

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
};

/** Дефолтные preset цвета для color picker */
export const DEFAULT_PRESET_COLORS = [
  "#C1DC5B",
  "#DC5B5B",
  "#FFCD60",
  "#FF6A00",
  "#56EEFF",
  "#0177FB",
  "#B3C4E4",
  "#8CA2CD",
  "#37C27C",
];
