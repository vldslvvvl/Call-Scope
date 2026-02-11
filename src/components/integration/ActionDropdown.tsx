import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import deleteIcon from "../../assets/icons/modals/delete.svg";
import { ConfirmationModal } from "../modals";

interface ActionDropdownProps {
  onActionClick?: (action: string) => void;
  isActive?: boolean;
  onToggleActive?: () => void;
  entityId?: string | number;
  onShowToast?: (message: string) => void;
  entityType?: "integration" | "report" | "other";
  customActions?: Array<{
    key: string;
    label: string;
    icon?: string;
    className?: string;
  }>;
  hideDefaultDelete?: boolean;
  // Пропсы для условий отображения кнопки саммаризации
  selectedViewId?: number | null;
  isCurrentViewPlus?: boolean;
  activeFilters?: Array<{
    mode_question_id: number;
    operation: string;
    value: string;
  }>;
  totalCount?: number;
}

const dotsIcon = () => {
  return (
    <svg
      width="20"
      height="21"
      viewBox="0 0 20 21"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="5.16889" cy="10.163" r="1.37788" fill="currentColor" />
      <circle cx="9.99995" cy="10.163" r="1.37788" fill="currentColor" />
      <circle cx="14.831" cy="10.163" r="1.37788" fill="currentColor" />
    </svg>
  );
};

const ActionDropdown: React.FC<ActionDropdownProps> = ({
  onActionClick,
  entityType = "integration",
  customActions = [],
  hideDefaultDelete = false,
  selectedViewId,
  isCurrentViewPlus = false,
  activeFilters = [],
  totalCount = 0,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Закрываем дропдаун при клике вне его (учитываем Portal)
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      // Проверяем клик вне кнопки И вне меню (которое теперь в Portal)
      const isOutsideButton = dropdownRef.current && !dropdownRef.current.contains(target);
      const isOutsideMenu = menuRef.current && !menuRef.current.contains(target);

      if (isOutsideButton && isOutsideMenu) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Закрываем дропдаун при скролле
  useEffect(() => {
    if (!isOpen) return;

    const handleScroll = () => {
      setIsOpen(false);
    };

    // Слушаем скролл на всех возможных контейнерах
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [isOpen]);

  // Вычисляем позицию меню для Portal
  useEffect(() => {
    if (isOpen && buttonRef.current) {
      const calculatePosition = () => {
        if (!buttonRef.current) return;

        const buttonRect = buttonRef.current.getBoundingClientRect();
        const menuWidth = 200; // Ширина меню
        // Используем актуальную высоту меню если доступна, иначе примерную
        const menuHeight = menuRef.current?.offsetHeight || 150;

        // Находим скроллируемый контейнер (если есть)
        const scrollContainer = buttonRef.current.closest('.overflow-y-auto') as HTMLElement;

        let spaceBelow: number;
        let spaceAbove: number;

        if (scrollContainer) {
          // Если есть скроллируемый контейнер, проверяем видимую область внутри него
          const containerRect = scrollContainer.getBoundingClientRect();
          spaceBelow = containerRect.bottom - buttonRect.bottom;
          spaceAbove = buttonRect.top - containerRect.top;
        } else {
          // Если нет скроллируемого контейнера, используем window
          spaceBelow = window.innerHeight - buttonRect.bottom;
          spaceAbove = buttonRect.top;
        }

        // Показываем меню сверху, если снизу недостаточно места и сверху достаточно
        const shouldShowAbove = spaceBelow < menuHeight && spaceAbove >= menuHeight;

        // Вычисляем позицию для fixed позиционирования
        const top = shouldShowAbove
          ? buttonRect.top - menuHeight - 2
          : buttonRect.bottom + 2;
        const left = buttonRect.right - menuWidth;

        setMenuPosition({ top, left });
      };

      // Первый расчёт позиции
      calculatePosition();

      // Пересчитываем после рендера меню, когда известна реальная высота
      requestAnimationFrame(() => {
        requestAnimationFrame(calculatePosition);
      });
    } else {
      setMenuPosition(null);
    }
  }, [isOpen]);

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsOpen(!isOpen);
  };

  const handleActionClick = (action: string) => {
    setIsOpen(false);
    if (action === "delete") {
      setShowDeleteModal(true);
    } else {
      onActionClick?.(action);
    }
  };

  const handleDeleteConfirm = () => {
    onActionClick?.("delete");
    setShowDeleteModal(false);
  };

  // Получаем текст для модального окна в зависимости от типа сущности
  const getDeleteModalText = () => {
    switch (entityType) {
      case "report":
        return {
          title: "Удаление отчета",
          message: "Вы точно хотите удалить отчет?",
        };
      case "integration":
        return {
          title: "Удаление интеграции",
          message: "Вы точно хотите удалить интеграцию?",
        };
      default:
        return {
          title: "Удаление",
          message: "Вы точно хотите удалить этот элемент?",
        };
    }
  };

  // Функция для проверки, должна ли отображаться кнопка саммаризации
  const shouldShowSummarizationAction = (actionKey: string): boolean => {
    // Если это не кнопка саммаризации, всегда показываем
    if (actionKey !== "summarization") {
      return true;
    }

    // Кнопка саммаризации отображается только если:
    // 1. Есть хотя бы 1 задача
    if (totalCount === 0) {
      return false;
    }

    // 2. Выбран существующий вид (не "По умолчанию" и не "Новый вид")
    const hasExistingView = selectedViewId !== null && selectedViewId !== undefined && !isCurrentViewPlus;
    
    // 3. ИЛИ выбран "По умолчанию" или "Новый вид" с локальными фильтрами
    const hasLocalFilters = isCurrentViewPlus && activeFilters.length > 0;

    return hasExistingView || hasLocalFilters;
  };

  // Фильтруем customActions с учетом условий отображения
  const filteredCustomActions = customActions.filter((action) =>
    shouldShowSummarizationAction(action.key)
  );

  return (
    <div className="relative w-full h-full" ref={dropdownRef}>
      {/* Кнопка с тремя точками */}
      <button
        ref={buttonRef}
        onClick={handleToggle}
        className="w-full h-full flex items-center justify-center transition-colors text-[#67758F] hover:text-[#0177FB]"
        aria-label="Действия"
        onMouseEnter={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onMouseLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onMouseOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onMouseOut={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        {dotsIcon()}
      </button>

      {/* Дропдаун меню - рендерится через Portal для выхода из stacking context */}
      {isOpen && menuPosition && createPortal(
        <div
          ref={menuRef}
          className="fixed bg-white border border-[#EFF6FF] rounded-[10px] shadow-lg z-[9999] w-[200px] overflow-hidden"
          style={{
            top: menuPosition.top,
            left: menuPosition.left,
          }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onMouseEnter={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onMouseLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onMouseOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onMouseOut={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <div
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onMouseEnter={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onMouseLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onMouseOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onMouseOut={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            {/* Разделитель */}
            <div className="h-[1px] bg-[#F9F9F9] mx-[10px]"></div>

            {/* Кастомные действия */}
            {filteredCustomActions.map((action) => (
              <button
                key={action.key}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleActionClick(action.key);
                }}
                className={`w-full px-[12px] py-[8px] font-medium text-left text-[12px] hover:bg-[#F6F6F6] transition-colors flex items-center gap-[8px] ${
                  action.className || ""
                }`}
              >
                {action.icon && (
                  <img
                    src={action.icon}
                    alt={action.label}
                    className="w-[16px] h-[16px]"
                  />
                )}
                {action.label}
              </button>
            ))}

            {/* Кнопка удаления */}
            {!hideDefaultDelete && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleActionClick("delete");
                }}
                className="w-full px-[12px] py-[8px] font-medium text-left text-[12px] text-[#FF4B55] hover:bg-[#FFF0F0] transition-colors flex items-center gap-[8px]"
              >
                <img
                  src={deleteIcon}
                  alt="Удалить"
                  className="w-[16px] h-[16px]"
                />
                Удалить
              </button>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Модальное окно подтверждения удаления */}
      <ConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteConfirm}
        title={getDeleteModalText().title}
        message={getDeleteModalText().message}
        confirmText="Удалить"
        cancelText="Отмена"
        type="delete"
      />
    </div>
  );
};

export default ActionDropdown;
