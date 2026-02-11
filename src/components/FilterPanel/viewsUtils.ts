/**
 * Утилитарные функции для секции "Виды" (ViewsSection)
 * Вынесены из FilterPanel.tsx для переиспользования
 */

/**
 * Получение первой буквы имени для аватара
 */
export const getInitial = (name: string): string => {
  return name.charAt(0).toUpperCase();
};

/**
 * Генерация цвета аватара на основе ID
 */
export const getAvatarColor = (id: string | number): string => {
  const colors = ["#B3C4E4", "#A8D5BA", "#F5C6AA", "#D4A5D9", "#A5C4D4"];
  const index =
    typeof id === "number" ? id % colors.length : id.charCodeAt(0) % colors.length;
  return colors[index];
};
