import { useState, useCallback, useRef } from "react";

interface DropdownPosition {
  top: number;
  left: number;
  width: number;
}

interface DropdownState {
  isOpen: boolean;
  position: DropdownPosition | null;
}

type DropdownKey = string | number;

/**
 * Хук для унифицированного управления состоянием дропдаунов
 */
export const useDropdownState = () => {
  const [dropdowns, setDropdowns] = useState<Record<DropdownKey, DropdownState>>({});
  const buttonRefs = useRef<Record<DropdownKey, HTMLElement | null>>({});

  /**
   * Снимает фокус с активного инпута
   */
  const blurActiveInput = useCallback(() => {
    const activeElement = document.activeElement;
    if (activeElement && activeElement instanceof HTMLInputElement) {
      activeElement.blur();
    }
  }, []);

  /**
   * Переключает состояние дропдауна
   * При открытии нового дропдауна автоматически закрывает все остальные и снимает фокус с инпутов
   */
  const toggleDropdown = useCallback((key: DropdownKey) => {
    setDropdowns((prev) => {
      const current = prev[key];
      const isCurrentlyOpen = current?.isOpen ?? false;

      if (isCurrentlyOpen) {
        // Закрываем дропдаун
        const newState = { ...prev };
        delete newState[key];
        return newState;
      } else {
        // Снимаем фокус с активного инпута при открытии дропдауна
        blurActiveInput();

        // Открываем дропдаун и вычисляем позицию
        // При этом закрываем все остальные дропдауны
        const button = buttonRefs.current[key];
        let position: DropdownPosition | null = null;

        if (button) {
          const rect = button.getBoundingClientRect();
          position = {
            top: rect.bottom,
            left: rect.left,
            width: rect.width,
          };
        }

        // Закрываем все остальные дропдауны, оставляя только текущий
        return {
          [key]: {
            isOpen: true,
            position,
          },
        };
      }
    });
  }, [blurActiveInput]);

  /**
   * Закрывает дропдаун
   */
  const closeDropdown = useCallback((key: DropdownKey) => {
    setDropdowns((prev) => {
      const newState = { ...prev };
      delete newState[key];
      return newState;
    });
  }, []);

  /**
   * Закрывает все дропдауны
   */
  const closeAllDropdowns = useCallback(() => {
    setDropdowns({});
  }, []);

  /**
   * Проверяет, открыт ли дропдаун
   */
  const isDropdownOpen = useCallback(
    (key: DropdownKey): boolean => {
      return dropdowns[key]?.isOpen ?? false;
    },
    [dropdowns]
  );

  /**
   * Получает позицию дропдауна
   */
  const getDropdownPosition = useCallback(
    (key: DropdownKey): DropdownPosition | null => {
      return dropdowns[key]?.position ?? null;
    },
    [dropdowns]
  );

  /**
   * Устанавливает ссылку на кнопку дропдауна
   */
  const setButtonRef = useCallback((key: DropdownKey, element: HTMLElement | null) => {
    buttonRefs.current[key] = element;
  }, []);

  /**
   * Пересчитывает позицию дропдауна
   */
  const recalculatePosition = useCallback((key: DropdownKey) => {
    const button = buttonRefs.current[key];
    if (button && dropdowns[key]?.isOpen) {
      const rect = button.getBoundingClientRect();
      setDropdowns((prev) => ({
        ...prev,
        [key]: {
          ...prev[key],
          position: {
            top: rect.bottom,
            left: rect.left,
            width: rect.width,
          },
        },
      }));
    }
  }, [dropdowns]);

  return {
    toggleDropdown,
    closeDropdown,
    closeAllDropdowns,
    isDropdownOpen,
    getDropdownPosition,
    setButtonRef,
    recalculatePosition,
    blurActiveInput,
  };
};

