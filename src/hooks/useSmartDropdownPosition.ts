import { useEffect, useState, useCallback } from 'react';
import { logger } from '../utils/logger';

/**
 * Размеры и настройки dropdown для расчета позиции
 */
export interface DropdownDimensions {
  /** Ожидаемая высота dropdown (для расчета до рендера) */
  height?: number;
  /** Минимальная ширина */
  minWidth?: number;
  /** Максимальная ширина */
  maxWidth?: number;
  /** Использовать ширину триггера? (default: true) */
  matchTriggerWidth?: boolean;
  /** Отступ от триггера в пикселях (default: 4) */
  offset?: number;
}

/**
 * Рассчитанная позиция dropdown
 */
export interface DropdownPosition {
  /** Позиция по оси Y */
  top: number;
  /** Позиция по оси X */
  left: number;
  /** Ширина dropdown */
  width: number | 'auto';
  /** Направление открытия */
  placement: 'down' | 'up';
}

/**
 * Параметры хука
 */
export interface UseSmartDropdownPositionProps {
  /** Ref триггера (кнопка) */
  triggerRef: React.RefObject<HTMLElement>;
  /** Ref dropdown контейнера */
  dropdownRef: React.RefObject<HTMLElement>;
  /** Открыт ли dropdown? */
  isOpen: boolean;
  /** Размеры dropdown */
  dimensions?: DropdownDimensions;
}

/**
 * Хук для умного позиционирования dropdown'ов
 *
 * Автоматически выбирает направление открытия (вверх/вниз) на основе доступного места.
 * Проверяет границы viewport и обновляет позицию при resize окна.
 *
 * @example
 * ```tsx
 * const dropdownPosition = useSmartDropdownPosition({
 *   triggerRef,
 *   dropdownRef: portalRef,
 *   isOpen,
 *   dimensions: { height: 250, matchTriggerWidth: true, offset: 4 }
 * });
 *
 * {isOpen && dropdownPosition && createPortal(
 *   <div
 *     ref={portalRef}
 *     style={{
 *       top: `${dropdownPosition.top}px`,
 *       left: `${dropdownPosition.left}px`,
 *       width: dropdownPosition.width === 'auto'
 *         ? 'auto'
 *         : `${dropdownPosition.width}px`,
 *     }}
 *   >
 *     ...
 *   </div>,
 *   document.body
 * )}
 * ```
 */
export function useSmartDropdownPosition({
  triggerRef,
  dropdownRef,
  isOpen,
  dimensions,
}: UseSmartDropdownPositionProps): DropdownPosition | null {
  const [position, setPosition] = useState<DropdownPosition | null>(null);

  const calculatePosition = useCallback((): DropdownPosition | null => {
    // Если не открыт или нет ref триггера — не рассчитываем
    if (!triggerRef.current || !isOpen) {
      return null;
    }

    // 1. Получить координаты триггера и viewport
    const triggerRect = triggerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;

    // 2. Рассчитать доступное пространство
    const spaceBelow = viewportHeight - triggerRect.bottom;
    const spaceAbove = triggerRect.top;

    // 3. Определить высоту dropdown (реальная или переданная)
    const offset = dimensions?.offset ?? 4;

    let dropdownHeight: number;
    if (dropdownRef.current && dropdownRef.current.offsetHeight > 0) {
      // Если dropdown уже отрендерен — измеряем реальную высоту
      dropdownHeight = dropdownRef.current.offsetHeight;
    } else {
      // Иначе используем переданную или дефолтную
      dropdownHeight = dimensions?.height ?? 250;
    }

    // Предупреждение если dropdown больше viewport
    if (dropdownHeight > viewportHeight - 16) {
      logger.warn(
        `[useSmartDropdownPosition] Dropdown height (${dropdownHeight}px) exceeds viewport height (${viewportHeight}px). ` +
        `Consider reducing max-height or adding overflow-y-auto.`
      );
    }

    // 4. Выбрать направление открытия
    let placement: 'down' | 'up';
    let top: number;

    if (spaceBelow >= dropdownHeight + offset) {
      // Снизу достаточно места → открываем вниз
      placement = 'down';
      top = triggerRect.bottom + offset;
    } else if (spaceAbove >= dropdownHeight + offset) {
      // Снизу мало, но сверху достаточно → открываем вверх
      placement = 'up';
      top = triggerRect.top - dropdownHeight - offset;
    } else {
      // Нигде не хватает → выбираем где больше места
      if (spaceBelow > spaceAbove) {
        placement = 'down';
        top = triggerRect.bottom + offset;
        // Dropdown будет с scroll (макс высота = spaceBelow - offset)
      } else {
        placement = 'up';
        top = Math.max(8, triggerRect.top - dropdownHeight - offset);
        // Dropdown будет с scroll (макс высота = spaceAbove - offset)
      }
    }

    // 5. Рассчитать ширину
    let width: number | 'auto';
    let left = triggerRect.left;

    if (dimensions?.matchTriggerWidth !== false) {
      // По умолчанию используем ширину триггера
      width = triggerRect.width;

      // Применяем min/max если указаны
      if (dimensions?.minWidth && width < dimensions.minWidth) {
        width = dimensions.minWidth;
      }
      if (dimensions?.maxWidth && width > dimensions.maxWidth) {
        width = dimensions.maxWidth;
      }
    } else {
      // Автоматическая ширина (по контенту)
      width = 'auto';
    }

    // 6. Обработать правый край экрана
    if (typeof width === 'number') {
      const rightEdge = left + width;

      if (rightEdge > viewportWidth) {
        // Сдвигаем влево, чтобы вписаться
        left = viewportWidth - width - 8; // 8px отступ от правого края
        // Но не меньше 8px от левого края
        left = Math.max(8, left);
      }

      // Если dropdown шире viewport
      if (width > viewportWidth - 16) {
        width = viewportWidth - 16;
        left = 8;
      }
    } else {
      // Для 'auto' ширины - проверяем реальный размер dropdown если он уже отрендерен
      if (dropdownRef.current && dropdownRef.current.offsetWidth > 0) {
        const actualWidth = dropdownRef.current.offsetWidth;
        const rightEdge = left + actualWidth;

        if (rightEdge > viewportWidth) {
          // Сдвигаем влево
          left = Math.max(8, viewportWidth - actualWidth - 8);
        }
      }
    }

    // 7. Проверить левый край
    left = Math.max(8, left);

    return {
      top,
      left,
      width,
      placement,
    };
  }, [triggerRef, dropdownRef, isOpen, dimensions]);

  // Обновить позицию только если она реально изменилась
  const updatePositionIfChanged = useCallback(() => {
    const newPosition = calculatePosition();
    setPosition(prev => {
      if (
        prev && newPosition &&
        prev.top === newPosition.top &&
        prev.left === newPosition.left &&
        prev.width === newPosition.width &&
        prev.placement === newPosition.placement
      ) {
        return prev;
      }
      return newPosition;
    });
  }, [calculatePosition]);

  // Пересчитать позицию при изменении зависимостей
  useEffect(() => {
    updatePositionIfChanged();
  }, [updatePositionIfChanged]);

  // Динамическое обновление позиции
  useEffect(() => {
    if (!isOpen || !dropdownRef.current) {
      return;
    }

    // Обновлять при resize окна
    window.addEventListener('resize', updatePositionIfChanged);

    // ResizeObserver для отслеживания изменений размера dropdown
    const resizeObserver = new ResizeObserver(() => {
      updatePositionIfChanged();
    });

    resizeObserver.observe(dropdownRef.current);

    return () => {
      window.removeEventListener('resize', updatePositionIfChanged);
      resizeObserver.disconnect();
    };
  }, [isOpen, dropdownRef, updatePositionIfChanged]);

  return position;
}
