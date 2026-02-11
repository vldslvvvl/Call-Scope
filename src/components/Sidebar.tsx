import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import arrowSvg from "../assets/icons/menu/arrow.svg";
import reportSvg from "../assets/icons/menu/report.svg";
import reportColorSvg from "../assets/icons/menu/report-color.svg";
import settingSvg from "../assets/icons/menu/setting.svg";
import summarizationSvg from "../assets/icons/summarization.svg";
import helpSvg from "../assets/icons/menu/help.svg";
import { useAuth } from "../utils/AuthContext";
import { useNavigate } from "react-router-dom";
import { useHelpDrawer } from "./help/HelpDrawerContext";
import AdminCompanySelector from "./sidebar/AdminCompanySelector";

// Типы кабинетов
type CabinetType = "profile" | "partner-profile";

// Интерфейс для поповера выбора кабинета
interface CabinetPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (type: CabinetType | "logout") => void;
  sidebarWidth: number;
}

// Компонент дропдауна для выбора кабинета
const CabinetDropdown: React.FC<CabinetPopoverProps> = ({
  isOpen,
  onSelect,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="absolute bottom-full left-0 right-0 mb-[8px] bg-white rounded-[10px] shadow-lg z-50 overflow-hidden border border-gray-200"
      data-dropdown
    >
      <div className="flex flex-col">
        <button
          onClick={() => onSelect("profile")}
          className="w-full p-[10px] hover:bg-[#F3F7FF] text-[12px] font-medium text-[#0177FB] transition-colors text-left flex items-center justify-between"
        >
          Личный профиль
          <svg
            width="16"
            height="16"
            viewBox="0 0 23 22"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{
              shapeRendering: "geometricPrecision",
              textRendering: "geometricPrecision",
              transform: "rotate(180deg)",
            }}
          >
            <path
              d="M14.9043 5L8.9043 11L14.9043 17"
              stroke="#0177FB"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
        <div className="h-[1px] bg-[#EBF2FF] w-full mx-[10px]" />
        <button
          onClick={() => onSelect("partner-profile")}
          className="w-full p-[10px] hover:bg-[#F3F7FF] text-[12px] font-medium text-[#0177FB] transition-colors text-left flex items-center justify-between"
        >
          Кабинет партнера
          <svg
            className="rotate-180"
            width="16"
            height="16"
            viewBox="0 0 23 22"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{
              shapeRendering: "geometricPrecision",
              textRendering: "geometricPrecision",
              transform: "rotate(180deg)",
            }}
          >
            <path
              d="M14.9043 5L8.9043 11L14.9043 17"
              stroke="#0177FB"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
        <div className="h-[1px] bg-[#EBF2FF] w-full mx-[10px]" />
        <button
          onClick={() => onSelect("logout")}
          className="w-full p-[10px] hover:bg-red-50 hover:text-red-600 text-[12px] font-medium text-red-600 transition-colors text-left flex items-center justify-between"
        >
          Выйти
          <svg
            width="23"
            height="23"
            viewBox="0 0 23 23"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{
              shapeRendering: "geometricPrecision",
              textRendering: "geometricPrecision",
              transform: "translateZ(0)",
            }}
          >
            <path
              d="M12.4578 10.8613C12.4578 10.5575 12.2116 10.3113 11.9078 10.3113C11.6041 10.3113 11.3578 10.5575 11.3578 10.8613V12.3279C11.3578 12.6317 11.6041 12.8779 11.9078 12.8779C12.2116 12.8779 12.4578 12.6317 12.4578 12.3279V10.8613Z"
              fill="#FF4C00"
            />
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M13.1726 4.28113L14.9574 4.57859C15.8049 4.71984 16.4916 4.83427 17.0287 4.99418C17.5881 5.16072 18.0503 5.39402 18.4061 5.81407C18.7619 6.23411 18.9161 6.72835 18.9884 7.30751C19.0578 7.86362 19.0578 8.55973 19.0578 9.41898V13.7702C19.0578 14.6294 19.0578 15.3255 18.9884 15.8817C18.9161 16.4608 18.7619 16.9551 18.4061 17.3751C18.0503 17.7951 17.5881 18.0284 17.0287 18.195C16.4916 18.3549 15.805 18.4693 14.9575 18.6106L13.1726 18.908C12.4149 19.0343 11.7885 19.1388 11.2881 19.1509C10.7634 19.1635 10.2769 19.0792 9.87096 18.7353C9.52832 18.4451 9.35863 18.0678 9.26969 17.6446H8.93511C8.10438 17.6446 7.42549 17.6446 6.88953 17.5726C6.3293 17.4972 5.84358 17.3342 5.45588 16.9465C5.06817 16.5588 4.90516 16.0731 4.82984 15.5129C4.75778 14.9769 4.7578 14.2981 4.75781 13.4673V9.72188C4.7578 8.89115 4.75778 8.21227 4.82984 7.67631C4.90516 7.11608 5.06817 6.63036 5.45588 6.24265C5.84358 5.85494 6.3293 5.69194 6.88953 5.61662C7.4255 5.54456 8.10436 5.54457 8.93511 5.54459L9.26969 5.54459C9.35863 5.12142 9.52831 4.7441 9.87096 4.45384C10.2769 4.10998 10.7634 4.02563 11.2881 4.03831C11.7885 4.0504 12.415 4.15483 13.1726 4.28113ZM9.15781 15.507C9.1578 15.8854 9.15779 16.2315 9.16619 16.5446H8.97448C8.09469 16.5446 7.49018 16.5434 7.0361 16.4824C6.59785 16.4235 6.38296 16.318 6.23369 16.1687C6.08443 16.0194 5.97895 15.8046 5.92003 15.3663C5.85898 14.9122 5.85781 14.3077 5.85781 13.4279V9.76126C5.85781 8.88147 5.85898 8.27695 5.92003 7.82288C5.97895 7.38463 6.08443 7.16973 6.23369 7.02047C6.38296 6.87121 6.59785 6.76573 7.0361 6.70681C7.49018 6.64576 8.09469 6.64459 8.97448 6.64459H9.16619C9.15779 6.95765 9.1578 7.30378 9.15781 7.68219V15.507ZM11.2616 5.13799C10.8639 5.12838 10.6947 5.19765 10.582 5.29316C10.4692 5.38866 10.3731 5.54415 10.3172 5.938C10.2591 6.34706 10.2578 6.90344 10.2578 7.72394V15.4652C10.2578 16.2857 10.2591 16.8421 10.3172 17.2512C10.3731 17.645 10.4692 17.8005 10.582 17.896C10.6947 17.9915 10.8639 18.0608 11.2616 18.0512C11.6746 18.0412 12.2236 17.951 13.033 17.8161L14.7408 17.5315C15.6327 17.3829 16.2512 17.2788 16.7149 17.1407C17.1638 17.0071 17.4013 16.8595 17.5668 16.6641C17.7323 16.4687 17.8389 16.2102 17.8969 15.7454C17.9568 15.2654 17.9578 14.6381 17.9578 13.7339V9.45528C17.9578 8.55107 17.9568 7.92382 17.8969 7.44379C17.8389 6.979 17.7323 6.72048 17.5668 6.52508C17.4013 6.32968 17.1638 6.1821 16.7149 6.04845C16.2512 5.91042 15.6327 5.80631 14.7408 5.65766L13.033 5.37303C12.2236 5.23814 11.6746 5.14797 11.2616 5.13799Z"
              fill="#FF4C00"
            />
          </svg>
        </button>
      </div>
    </div>
  );
};

// Встроенные стили для гарантии отображения
const styles = {
  sidebar: {
    zIndex: "50",
    backgroundColor: "white",
    height: "100%",
    display: "flex",
    flexDirection: "column" as const,
    boxShadow: "0px 0px 4px 0px rgba(1, 119, 251, 0.2)",
    position: "relative" as const,
    transition: "width 0.3s ease",
  },
  logoContainer: {
    padding: "20px",
    display: "flex",
    alignItems: "center",
  },
  menuContainer: {
    marginTop: "40px",
    fontSize: "0.875rem",
  },
  menuTitle: {
    marginBottom: "10px",
    color: "#415170",
    paddingLeft: "10px",
  },
  divider: {
    borderTop: "1px solid #EBF2FF",
    margin: "16px 16px",
  },
  bottomSection: {
    marginTop: "auto",
  },
  accountContainer: {
    height: "72px",
    backgroundColor: "#F6F6F6",
    borderRadius: "8px",
    padding: "16px 10px",
  },
  resizer: {
    position: "absolute" as const,
    top: 0,
    right: 0,
    width: "10px",
    height: "100%",
    zIndex: 10,
  },
};

interface MenuItemProps {
  icon: React.ReactNode;
  text: string;
  count?: number;
  active?: boolean;
  onClick?: () => void;
  sidebarWidth: number;
  type?: "primary" | "secondary";
  zIndex?: number; // Для элементов, которые должны быть выше overlay
}

const MenuItem: React.FC<MenuItemProps> = ({
  icon,
  text,
  count,
  active,
  onClick,
  sidebarWidth,
  type = "primary",
  zIndex,
}) => {
  const isVeryNarrow = sidebarWidth <= 110;
  const isNarrow = sidebarWidth <= 200;
  const isSecondary = type === "secondary";

  return (
    <div
      onClick={onClick}
      className={`
        relative h-[42px] rounded-lg flex items-center cursor-pointer
        ${
          isVeryNarrow ? "justify-center w-[42px] h-[42px]" : "w-full px-[16px]"
        }
        ${
          active 
            ? isSecondary 
              ? "bg-[#7685A1]" 
              : text === "Помощь"
              ? "bg-[#FFBB38]"
              : "bg-[#0177FB]" 
            : "hover:bg-[#F3F7FF]"
        }
      `}
      style={{
        overflow: "hidden",
        transition: "width 0.3s ease, height 0.3s ease",
        zIndex: zIndex,
        position: zIndex ? "relative" : undefined,
      }}
    >
      <div
        className={`flex items-center ${
          isVeryNarrow ? "justify-center w-full" : "gap-[10px]"
        } z-50 ${isVeryNarrow ? "" : "w-full"}`}
      >
        <div
          className={`${isVeryNarrow ? "" : "min-w-[23px] min-h-[23px]"} flex-shrink-0 flex items-center justify-center ${
            active ? "filter brightness-0 invert" : ""
          }`}
        >
          {icon}
        </div>
        {!isVeryNarrow && (
          <>
            <div
              className={`
                font-semibold text-[14px] truncate
                ${active ? "text-white" : "text-[#415170]"}
                flex-grow
              `}
            >
              {text}
            </div>
            {count !== undefined && !isNarrow && (
              <div
                className={`
                  min-w-[14px] min-h-[14px] w-[14px] h-[14px] rounded-[4px] flex items-center justify-center 
                  flex-shrink-0 ml-[10px]
                  ${
                    active
                      ? "bg-white text-[#0177FB]"
                      : "bg-[#0177FB] text-white"
                  }
                  font-medium text-[12px]
                `}
              >
                {count}
              </div>
            )}
          </>
        )}
      </div>
      {!isVeryNarrow && !isNarrow && !isSecondary && (
        <div className="flex items-center z-50 ml-[10px] flex-shrink-0">
          {/* <img
            src={arrowSvg}
            alt="arrow"
            className={active ? "filter brightness-0 invert" : ""}
            style={{
              width: "16px",
              height: "16px",
              minWidth: "16px",
              minHeight: "16px",
            }}
          /> */}
        </div>
      )}
    </div>
  );
};

// Обновляем интерфейс для компонента Sidebar
interface SidebarProps {
  onMenuChange?: (menu: string) => void;
  activeMenu: string;
  selectedReportId?: number;
}

const Sidebar: React.FC<SidebarProps> = ({
  onMenuChange,
  activeMenu = "reports",
}) => {
  const { handleLogout, isLoggedIn, userData } = useAuth();
  const navigate = useNavigate();
  const { openDrawer, closeDrawer, isOpen: isHelpDrawerOpen } = useHelpDrawer();

  // Состояние для свернутого/развернутого состояния панели
  const [isCollapsed, setIsCollapsed] = useState(() => {
    const savedCollapsed = localStorage.getItem("sidebarCollapsed");
    return savedCollapsed === "true";
  });

  // Используем переданный activeMenu или 'reports' по умолчанию
  const [width, setWidth] = useState(() => {
    // Получаем значение из localStorage или используем значение по умолчанию
    const savedWidth = localStorage.getItem("sidebarWidth");
    return savedWidth ? parseInt(savedWidth, 10) : 274;
  });
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const helpMenuItemRef = useRef<HTMLDivElement>(null);
  const [helpMenuItemPosition, setHelpMenuItemPosition] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  // Состояния для функциональности профилей
  const [isCabinetModalOpen, setIsCabinetModalOpen] = useState(false);
  const [isCollapsedProfilePopoverOpen, setIsCollapsedProfilePopoverOpen] = useState(false);
  const collapsedProfileRef = useRef<HTMLDivElement>(null);

  // Сохраняем предыдущую ширину перед сворачиванием
  const [previousWidth, setPreviousWidth] = useState(() => {
    const savedWidth = localStorage.getItem("sidebarWidth");
    return savedWidth ? parseInt(savedWidth, 10) : 274;
  });

  const isVeryNarrow = isCollapsed || width <= 110;
  
  // Плавный переход между логотипами с пороговым значением
  // Переход происходит в диапазоне от 100px до 130px для плавности
  const transitionStart = 100;
  const transitionEnd = 130;
  
  // Вычисляем opacity для плавного перехода между логотипами
  let fullLogoOpacity = 0;
  let miniLogoOpacity = 1;
  
  if (isCollapsed) {
    fullLogoOpacity = 0;
    miniLogoOpacity = 1;
  } else if (width <= transitionStart) {
    fullLogoOpacity = 0;
    miniLogoOpacity = 1;
  } else if (width >= transitionEnd) {
    fullLogoOpacity = 1;
    miniLogoOpacity = 0;
  } else {
    // Плавный переход в диапазоне от transitionStart до transitionEnd
    const progress = (width - transitionStart) / (transitionEnd - transitionStart);
    fullLogoOpacity = progress;
    miniLogoOpacity = 1 - progress;
  }
  
  // Вычисляем масштаб для полного логотипа (от 0 до 1)
  // Базовый размер логотипа: 200px ширина (примерно)
  const fullLogoBaseWidth = 200;
  const fullLogoMaxScale = 0.5; // максимальный масштаб (50% от базового размера)
  
  let fullLogoScale = 0;
  if (!isCollapsed && width >= transitionEnd) {
    // Вычисляем масштаб от 0 до fullLogoMaxScale в зависимости от ширины sidebar
    const scaleProgress = Math.min(1, (width - transitionEnd) / (274 - transitionEnd));
    fullLogoScale = scaleProgress * fullLogoMaxScale;
  }

  // Обработчик сворачивания/разворачивания панели
  const handleToggleCollapse = () => {
    if (isCollapsed) {
      // Разворачиваем: восстанавливаем предыдущую ширину
      setWidth(previousWidth);
      setIsCollapsed(false);
      localStorage.setItem("sidebarCollapsed", "false");
    } else {
      // Сворачиваем: сохраняем текущую ширину и устанавливаем 74px
      setPreviousWidth(width);
      setWidth(74);
      setIsCollapsed(true);
      localStorage.setItem("sidebarCollapsed", "true");
    }
  };

  useEffect(() => {
    // Сохраняем ширину в localStorage при изменении (только если не свернуто)
    if (!isCollapsed) {
      localStorage.setItem("sidebarWidth", width.toString());
    }
  }, [width, isCollapsed]);

  // Обновляем handleMenuClick для вызова onMenuChange и навигации
  const handleMenuClick = (menu: string) => {
    // Для "help" не вызываем onMenuChange
    if (menu === "help") {
      if (isHelpDrawerOpen) {
        closeDrawer();
      } else {
        openDrawer();
      }
      return;
    }

    if (onMenuChange) {
      onMenuChange(menu);
    }

    // Навигация на соответствующую страницу
    switch (menu) {
      case "reports":
        // Устанавливаем флаг, что пользователь переходит на страницу отчетов (не перезагружает)
        sessionStorage.setItem("navigatingToReport", "true");
        navigate("/reports");
        break;
      case "summarization":
        navigate("/summarization");
        break;
      case "dashboards":
        navigate("/dashboards");
        break;
      case "settings":
        navigate("/company");
        break;
      default:
        sessionStorage.setItem("navigatingToReport", "true");
        navigate("/reports");
    }
  };

  // Обработчик выбора кабинета
  const handleCabinetSelect = (cabinetType: CabinetType | "logout") => {
    setIsCabinetModalOpen(false);

    if (cabinetType === "logout") {
      handleLogout();
      return;
    }

    navigate(`/${cabinetType}`);
  };

  // Обработчик клика на профиль
  const handleProfileClick = () => {
    if (!userData) return;

    // В свернутом состоянии показываем popover
    if (isCollapsed) {
      setIsCollapsedProfilePopoverOpen(!isCollapsedProfilePopoverOpen);
      return;
    }

    // Для админов сразу переходим в профиль компании
    if (userData.company_role === "admin" || userData.is_admin === true) {
      navigate("/company");
      return;
    }

    // Для обычных пользователей показываем дропдаун выбора кабинета
    setIsCabinetModalOpen(!isCabinetModalOpen);
  };

  // Закрываем дропдаун при клике вне его области
  const handleClickOutside = (event: MouseEvent) => {
    // Проверяем, что клик был не по секции профиля
    const target = event.target as Node;
    const profileSection = document.querySelector("[data-profile-section]");

    if (profileSection && profileSection.contains(target)) {
      return; // Не закрываем, если клик был по секции профиля
    }

    // Проверяем, что клик был не по самому дропдауну
    const dropdown = document.querySelector("[data-dropdown]");
    if (dropdown && dropdown.contains(target)) {
      return; // Не закрываем, если клик был по дропдауну
    }

    // Закрываем дропдаун при любом другом клике в sidebar
    setIsCabinetModalOpen(false);
  };

  useEffect(() => {
    if (isCabinetModalOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isCabinetModalOpen]);

  // Закрываем popover для свернутого состояния при клике вне его области
  const handleCollapsedProfileClickOutside = (event: MouseEvent) => {
    if (
      collapsedProfileRef.current &&
      !collapsedProfileRef.current.contains(event.target as Node)
    ) {
      setIsCollapsedProfilePopoverOpen(false);
    }
  };

  useEffect(() => {
    if (isCollapsedProfilePopoverOpen) {
      document.addEventListener("mousedown", handleCollapsedProfileClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleCollapsedProfileClickOutside);
    };
  }, [isCollapsedProfilePopoverOpen]);

  const handleMouseMove = (e: MouseEvent) => {
    if (!isResizing || !sidebarRef.current || isCollapsed) return;

    const sidebarRect = sidebarRef.current.getBoundingClientRect();
    const newWidth = e.clientX - sidebarRect.left;

    // Ограничиваем ширину между 48px и 275px
    if (newWidth >= 48 && newWidth <= 275) {
      setWidth(newWidth);
    }
  };

  const handleMouseUp = () => {
    setIsResizing(false);
    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", handleMouseUp);
  };

  // Удаляем слушатели событий при размонтировании компонента
  useEffect(() => {
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing]);

  // Вычисляем фактическую ширину для отображения
  const displayWidth = isCollapsed ? 74 : width;

  // Обновляем позицию кнопки "Помощь" когда панель открыта
  useEffect(() => {
    if (isHelpDrawerOpen && helpMenuItemRef.current) {
      const updatePosition = () => {
        const rect = helpMenuItemRef.current?.getBoundingClientRect();
        if (rect) {
          setHelpMenuItemPosition({
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
          });
        }
      };

      updatePosition();
      window.addEventListener('resize', updatePosition);
      window.addEventListener('scroll', updatePosition, true);

      return () => {
        window.removeEventListener('resize', updatePosition);
        window.removeEventListener('scroll', updatePosition, true);
      };
    } else {
      setHelpMenuItemPosition(null);
    }
  }, [isHelpDrawerOpen, displayWidth, isCollapsed]);

  return (
    <div
      ref={sidebarRef}
      className={`${isResizing ? "select-none" : ""}`}
      style={{ ...styles.sidebar, width: `${displayWidth}px` }}
    >
      <div 
        style={{
          ...styles.logoContainer,
          position: "relative",
          justifyContent: isCollapsed ? "center" : "flex-start",
          flexDirection: isCollapsed ? "column" : "row",
          gap: isCollapsed ? "16px" : "0",
          transition: "all 0.3s ease",
        }}
      >
        <div
          style={{
            position: "relative",
            width: isVeryNarrow ? "42px" : "auto",
            height: isVeryNarrow ? "42px" : "auto",
            transition: "width 0.3s ease, height 0.3s ease",
            display: "flex",
            alignItems: "center",
            justifyContent: isCollapsed ? "center" : "flex-start",
            overflow: "hidden",
          }}
        >
          {/* Полный логотип (Rechka_AI_logo.svg) с плавным уменьшением */}
          <div
            style={{
              width: `${fullLogoBaseWidth}px`,
              height: "40px",
              opacity: fullLogoOpacity,
              transform: fullLogoScale > 0 ? `scale(${fullLogoScale})` : "scale(0)",
              transformOrigin: "left center",
              transition: "transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease",
              pointerEvents: fullLogoOpacity < 0.5 ? "none" : "auto",
              visibility: fullLogoOpacity === 0 ? "hidden" : "visible",
              willChange: "transform",
            }}
          >
            <svg
              viewBox="0 0 1006 200"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              preserveAspectRatio="xMidYMid meet"
              shapeRendering="geometricPrecision"
              textRendering="geometricPrecision"
              style={{ width: "100%", height: "100%", display: "block" }}
            >
              <mask id="sidebar_logo_full_mask" style={{ maskType: "luminance" }} maskUnits="userSpaceOnUse" x="18" y="10" width="208" height="181">
                <path d="M226 10H18V190.313H226V10Z" fill="white" />
              </mask>
              <g mask="url(#sidebar_logo_full_mask)">
                <path d="M31.1066 80.3918L26.9736 53.0598C34.9966 51.8451 53.7168 42.7343 65.3865 36.1746C98.8153 4.10491 155.949 4.59081 188.892 37.5109L169.32 57.0686C146.345 34.1096 106.352 34.1096 83.499 57.0686L80.5817 59.2551C75.2329 62.292 47.5172 77.8411 30.9851 80.2703L31.1066 80.3918Z" fill="#0177FB" />
                <path d="M121.912 72.2526C94.0751 44.3132 52.0154 39.0897 18.708 56.3394V89.9882C42.4122 68.3657 79.3663 68.7297 102.949 92.2964C104.408 93.6326 118.265 105.416 145.738 111.733L152.059 84.8861C132.245 80.2701 122.034 72.2526 121.912 72.2526Z" fill="#3531DD" />
                <path d="M18.708 126.557V160.206C42.5338 138.462 79.3663 138.948 102.341 161.906L121.912 142.348C93.9535 114.531 52.0154 109.186 18.708 126.435V126.557Z" fill="#58E4FF" />
                <path d="M262.923 46.259C239.706 59.6214 208.221 56.8274 188.893 37.5127L169.322 57.0704C185.976 73.7128 208.221 82.9449 231.804 82.9449C242.623 82.9449 253.077 80.7581 262.923 77.1142V46.3805V46.259Z" fill="#0177FB" />
                <path d="M33.2923 149.146L32.1982 121.571C52.134 120.721 62.7098 108.452 63.196 107.966C98.2053 72.7376 155.581 73.5882 189.011 106.994L169.439 126.552C146.464 103.593 106.471 103.593 83.6181 126.552C83.6181 126.552 65.9919 147.932 33.2923 149.146Z" fill="#58E4FF" />
                <path d="M262.923 115.743C239.706 129.105 208.221 126.311 188.893 106.996L169.322 126.554C185.976 143.196 208.221 152.428 231.804 152.428C242.623 152.428 253.077 150.242 262.923 146.598V115.864V115.743Z" fill="#58E4FF" />
                <path d="M186.457 155.712C164.698 163.609 138.685 159.235 121.909 142.472L102.338 162.029C118.992 178.671 141.237 187.904 164.82 187.904C172.235 187.904 179.407 186.689 186.457 184.867V155.712Z" fill="#58E4FF" />
              </g>
              <path d="M370.916 79.3158H357.585C356.797 75.4814 355.417 72.1129 353.446 69.2102C351.511 66.3076 349.146 63.8708 346.351 61.8998C343.591 59.8931 340.527 58.388 337.159 57.3846C333.79 56.3812 330.278 55.8795 326.623 55.8795C319.958 55.8795 313.92 57.5638 308.508 60.9323C303.133 64.3008 298.851 69.264 295.661 75.8219C292.508 82.3797 290.931 90.4247 290.931 99.9569C290.931 109.489 292.508 117.534 295.661 124.092C298.851 130.65 303.133 135.613 308.508 138.982C313.92 142.35 319.958 144.034 326.623 144.034C330.278 144.034 333.79 143.533 337.159 142.529C340.527 141.526 343.591 140.039 346.351 138.068C349.146 136.061 351.511 133.606 353.446 130.704C355.417 127.765 356.797 124.397 357.585 120.598H370.916C369.912 126.224 368.085 131.259 365.433 135.703C362.781 140.146 359.484 143.927 355.542 147.045C351.6 150.126 347.175 152.474 342.265 154.086C337.392 155.699 332.178 156.505 326.623 156.505C317.234 156.505 308.885 154.212 301.574 149.625C294.264 145.038 288.512 138.516 284.32 130.059C280.127 121.601 278.031 111.568 278.031 99.9569C278.031 88.3463 280.127 78.3124 284.32 69.8553C288.512 61.3981 294.264 54.8761 301.574 50.2892C308.885 45.7023 317.234 43.4088 326.623 43.4088C332.178 43.4088 337.392 44.2151 342.265 45.8277C347.175 47.4403 351.6 49.8054 355.542 52.9231C359.484 56.0049 362.781 59.7676 365.433 64.2112C368.085 68.6189 369.912 73.6538 370.916 79.3158ZM415.033 156.935C409.801 156.935 405.053 155.95 400.789 153.979C396.524 151.972 393.138 149.087 390.63 145.324C388.121 141.526 386.867 136.939 386.867 131.564C386.867 126.833 387.799 122.999 389.662 120.061C391.525 117.086 394.016 114.757 397.134 113.073C400.251 111.388 403.692 110.134 407.454 109.31C411.253 108.45 415.069 107.769 418.904 107.267C423.921 106.622 427.988 106.139 431.106 105.816C434.259 105.458 436.553 104.866 437.986 104.042C439.455 103.218 440.19 101.785 440.19 99.7419V99.3119C440.19 94.0083 438.738 89.8872 435.836 86.9487C432.969 84.0102 428.615 82.541 422.774 82.541C416.718 82.541 411.97 83.8669 408.529 86.5187C405.089 89.1705 402.67 92.0015 401.273 95.0117L389.232 90.7114C391.382 85.6945 394.249 81.7884 397.832 78.9933C401.452 76.1623 405.394 74.1913 409.658 73.0804C413.958 71.9337 418.187 71.3604 422.344 71.3604C424.996 71.3604 428.042 71.6829 431.482 72.3279C434.958 72.9371 438.308 74.2093 441.534 76.1444C444.795 78.0795 447.5 81.0001 449.65 84.9061C451.8 88.8122 452.876 94.0441 452.876 100.602V155H440.19V143.819H439.545C438.685 145.611 437.251 147.528 435.245 149.571C433.238 151.614 430.568 153.352 427.235 154.785C423.903 156.218 419.835 156.935 415.033 156.935ZM416.969 145.539C421.985 145.539 426.214 144.554 429.654 142.583C433.13 140.612 435.746 138.068 437.502 134.95C439.294 131.832 440.19 128.554 440.19 125.113V113.503C439.652 114.148 438.47 114.739 436.642 115.277C434.85 115.778 432.772 116.226 430.407 116.62C428.077 116.979 425.802 117.301 423.58 117.588C421.394 117.839 419.62 118.054 418.259 118.233C414.962 118.663 411.88 119.362 409.013 120.329C406.182 121.261 403.889 122.677 402.133 124.576C400.413 126.439 399.553 128.984 399.553 132.209C399.553 136.616 401.183 139.949 404.444 142.207C407.741 144.429 411.916 145.539 416.969 145.539ZM488.715 44.9139V155H476.03V44.9139H488.715ZM524.636 44.9139V155H511.95V44.9139H524.636ZM609.794 72.4354C609.149 66.9884 606.533 62.7599 601.946 59.7497C597.359 56.7395 591.733 55.2345 585.068 55.2345C580.194 55.2345 575.93 56.0228 572.274 57.5996C568.655 59.1763 565.824 61.3444 563.781 64.1037C561.775 66.863 560.771 69.9986 560.771 73.5105C560.771 76.449 561.47 78.9754 562.868 81.0896C564.301 83.1681 566.129 84.9061 568.35 86.3037C570.572 87.6654 572.901 88.7942 575.338 89.6901C577.775 90.5502 580.015 91.249 582.057 91.7865L593.238 94.7967C596.105 95.5492 599.294 96.5884 602.806 97.9143C606.354 99.2402 609.74 101.05 612.965 103.343C616.226 105.601 618.914 108.504 621.028 112.051C623.143 115.599 624.2 119.953 624.2 125.113C624.2 131.062 622.641 136.437 619.523 141.239C616.441 146.041 611.926 149.858 605.977 152.689C600.065 155.52 592.88 156.935 584.423 156.935C576.539 156.935 569.712 155.663 563.943 153.119C558.209 150.574 553.694 147.027 550.397 142.476C547.136 137.924 545.29 132.639 544.86 126.618H558.621C558.979 130.775 560.377 134.216 562.814 136.939C565.286 139.627 568.404 141.633 572.167 142.959C575.965 144.249 580.051 144.894 584.423 144.894C589.511 144.894 594.08 144.07 598.13 142.422C602.179 140.738 605.386 138.408 607.751 135.434C610.116 132.424 611.299 128.912 611.299 124.898C611.299 121.243 610.278 118.269 608.235 115.975C606.192 113.682 603.505 111.818 600.172 110.385C596.839 108.952 593.238 107.697 589.368 106.622L575.822 102.752C567.222 100.279 560.413 96.7497 555.396 92.1628C550.379 87.5758 547.87 81.5734 547.87 74.1555C547.87 67.9918 549.537 62.6165 552.869 58.0296C556.238 53.4069 560.753 49.8233 566.415 47.279C572.113 44.6989 578.474 43.4088 585.498 43.4088C592.593 43.4088 598.9 44.681 604.419 47.2253C609.937 49.7337 614.309 53.1739 617.534 57.5458C620.795 61.9177 622.515 66.8809 622.695 72.4354H609.794ZM677.939 156.72C670.199 156.72 663.533 154.892 657.943 151.237C652.353 147.582 648.053 142.547 645.042 136.133C642.032 129.718 640.527 122.39 640.527 114.148C640.527 105.762 642.068 98.3623 645.15 91.9477C648.268 85.4974 652.604 80.4625 658.158 76.8432C663.748 73.188 670.271 71.3604 677.724 71.3604C683.53 71.3604 688.762 72.4354 693.42 74.5855C698.079 76.7357 701.895 79.7458 704.87 83.616C707.844 87.4862 709.689 92.0015 710.406 97.1618H697.72C696.753 93.3991 694.603 90.0664 691.27 87.1637C687.973 84.2252 683.53 82.756 677.939 82.756C672.994 82.756 668.658 84.0461 664.931 86.6262C661.24 89.1705 658.355 92.772 656.277 97.4306C654.234 102.053 653.213 107.482 653.213 113.718C653.213 120.096 654.216 125.651 656.223 130.381C658.266 135.111 661.133 138.785 664.824 141.4C668.55 144.016 672.922 145.324 677.939 145.324C681.236 145.324 684.228 144.751 686.916 143.604C689.604 142.458 691.879 140.809 693.743 138.659C695.606 136.509 696.932 133.929 697.72 130.919H710.406C709.689 135.792 707.916 140.182 705.085 144.088C702.289 147.958 698.58 151.04 693.958 153.334C689.371 155.591 684.031 156.72 677.939 156.72ZM762.493 156.72C755.039 156.72 748.499 154.946 742.873 151.399C737.283 147.851 732.911 142.888 729.757 136.509C726.639 130.13 725.081 122.677 725.081 114.148C725.081 105.547 726.639 98.0397 729.757 91.6252C732.911 85.2107 737.283 80.2296 742.873 76.6819C748.499 73.1342 755.039 71.3604 762.493 71.3604C769.946 71.3604 776.468 73.1342 782.059 76.6819C787.685 80.2296 792.057 85.2107 795.175 91.6252C798.328 98.0397 799.905 105.547 799.905 114.148C799.905 122.677 798.328 130.13 795.175 136.509C792.057 142.888 787.685 147.851 782.059 151.399C776.468 154.946 769.946 156.72 762.493 156.72ZM762.493 145.324C768.155 145.324 772.813 143.873 776.468 140.97C780.124 138.068 782.829 134.251 784.585 129.521C786.341 124.791 787.219 119.666 787.219 114.148C787.219 108.629 786.341 103.487 784.585 98.7206C782.829 93.9545 780.124 90.1022 776.468 87.1637C772.813 84.2252 768.155 82.756 762.493 82.756C756.831 82.756 752.172 84.2252 748.517 87.1637C744.862 90.1022 742.156 93.9545 740.4 98.7206C738.644 103.487 737.766 108.629 737.766 114.148C737.766 119.666 738.644 124.791 740.4 129.521C742.156 134.251 744.862 138.068 748.517 140.97C752.172 143.873 756.831 145.324 762.493 145.324ZM819.269 185.962V72.4354H831.525V85.5511H833.03C833.962 84.1177 835.252 82.2901 836.9 80.0683C838.585 77.8107 840.986 75.8039 844.103 74.048C847.257 72.2562 851.521 71.3604 856.896 71.3604C863.848 71.3604 869.976 73.0984 875.28 76.5744C880.584 80.0504 884.723 84.9778 887.697 91.3565C890.671 97.7351 892.158 105.261 892.158 113.933C892.158 122.677 890.671 130.256 887.697 136.67C884.723 143.049 880.601 147.994 875.334 151.506C870.066 154.982 863.992 156.72 857.111 156.72C851.808 156.72 847.561 155.842 844.372 154.086C841.183 152.294 838.728 150.27 837.008 148.012C835.288 145.719 833.962 143.819 833.03 142.314H831.955V185.962H819.269ZM831.74 113.718C831.74 119.953 832.654 125.454 834.481 130.22C836.309 134.95 838.979 138.659 842.491 141.347C846.002 143.999 850.303 145.324 855.391 145.324C860.695 145.324 865.121 143.927 868.668 141.132C872.252 138.301 874.94 134.502 876.731 129.736C878.559 124.934 879.473 119.595 879.473 113.718C879.473 107.912 878.577 102.68 876.785 98.0218C875.029 93.3274 872.359 89.6185 868.776 86.895C865.228 84.1356 860.767 82.756 855.391 82.756C850.231 82.756 845.895 84.064 842.383 86.68C838.871 89.2601 836.219 92.8795 834.428 97.5381C832.636 102.161 831.74 107.554 831.74 113.718ZM946.126 156.72C938.171 156.72 931.308 154.964 925.539 151.452C919.805 147.905 915.38 142.959 912.262 136.616C909.18 130.238 907.639 122.82 907.639 114.363C907.639 105.906 909.18 98.4519 912.262 92.0015C915.38 85.5153 919.716 80.4625 925.27 76.8432C930.861 73.188 937.383 71.3604 944.836 71.3604C949.137 71.3604 953.383 72.0771 957.576 73.5105C961.768 74.9439 965.585 77.2732 969.025 80.4984C972.465 83.6877 975.207 87.9163 977.249 93.1841C979.292 98.4519 980.313 104.938 980.313 112.643V118.018H916.67V107.052H967.413C967.413 102.394 966.481 98.2368 964.617 94.5816C962.79 90.9264 960.174 88.0417 956.769 85.9274C953.401 83.8131 949.423 82.756 944.836 82.756C939.784 82.756 935.412 84.0102 931.721 86.5187C928.065 88.9913 925.252 92.2165 923.281 96.1942C921.31 100.172 920.325 104.436 920.325 108.987V116.298C920.325 122.533 921.4 127.819 923.55 132.155C925.736 136.455 928.764 139.734 932.634 141.992C936.505 144.214 941.002 145.324 946.126 145.324C949.459 145.324 952.469 144.859 955.157 143.927C957.88 142.959 960.228 141.526 962.199 139.627C964.169 137.692 965.692 135.291 966.768 132.424L979.023 135.864C977.733 140.021 975.565 143.676 972.519 146.83C969.473 149.947 965.71 152.384 961.231 154.14C956.752 155.86 951.717 156.72 946.126 156.72Z" fill="black" />
            </svg>
          </div>
          {/* Мини логотип (logo_mini.svg) с плавным появлением */}
          <div
            style={{
              width: "41px",
              height: "40px",
              opacity: miniLogoOpacity,
              position: "absolute",
              top: "50%",
              left: isCollapsed ? "50%" : "0",
              marginTop: "-20px",
              marginLeft: isCollapsed ? "-20.5px" : "0",
              transition: "opacity 0.3s ease, left 0.3s ease",
              pointerEvents: miniLogoOpacity < 0.5 ? "none" : "auto",
              visibility: miniLogoOpacity === 0 ? "hidden" : "visible",
              willChange: "opacity",
            }}
          >
            <svg
              viewBox="0 0 41 40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              preserveAspectRatio="xMidYMid meet"
              shapeRendering="geometricPrecision"
              textRendering="geometricPrecision"
              style={{ width: "100%", height: "100%", display: "block" }}
            >
              <g clipPath="url(#sidebar_logo_mini_clip)">
                <path d="M3.32475 16.6357L2.5498 11.5074C4.05411 11.2794 7.56415 9.57 9.75223 8.33921C16.0202 2.322 26.7326 2.41317 32.9094 8.58993L29.2398 12.2595C24.932 7.95174 17.4333 7.95174 13.1483 12.2595L12.6013 12.6698C11.5984 13.2396 6.40173 16.157 3.30196 16.6129L3.32475 16.6357Z" fill="#0177FB"/>
                <path d="M20.3508 15.1085C15.1313 9.86619 7.24514 8.88612 1 12.1226V18.4362C5.44453 14.3791 12.3734 14.4475 16.7952 18.8692C17.0687 19.1199 19.667 21.3308 24.8181 22.516L26.0033 17.4789C22.2882 16.6128 20.3736 15.1085 20.3508 15.1085Z" fill="#3531DD"/>
                <path d="M1 25.297V31.6105C5.46733 27.5306 12.3734 27.6218 16.6812 31.9296L20.3508 28.26C15.1085 23.0405 7.24514 22.0377 1 25.2742V25.297Z" fill="#58E4FF"/>
                <path d="M46.7899 10.231C42.4366 12.7381 36.5333 12.2139 32.9093 8.5899L29.2397 12.2595C32.3623 15.3821 36.5333 17.1143 40.9551 17.1143C42.9836 17.1143 44.9438 16.704 46.7899 16.0203V10.2538V10.231Z" fill="#0177FB"/>
                <path d="M3.73394 29.5362L3.52881 24.3623C7.26677 24.2028 9.24972 21.9007 9.34089 21.8096C15.9051 15.1997 26.6632 15.3593 32.9311 21.6272L29.2615 25.2968C24.9537 20.989 17.455 20.989 13.17 25.2968C13.17 25.2968 9.86512 29.3083 3.73394 29.5362Z" fill="#58E4FF"/>
                <path d="M46.7899 23.2684C42.4366 25.7756 36.5333 25.2514 32.9093 21.6274L29.2397 25.297C32.3623 28.4195 36.5333 30.1518 40.9551 30.1518C42.9836 30.1518 44.9438 29.7415 46.7899 29.0577V23.2912V23.2684Z" fill="#58E4FF"/>
                <path d="M32.4531 30.767C28.3732 32.2485 23.4956 31.428 20.3503 28.2827L16.6807 31.9522C19.8032 35.0748 23.9743 36.807 28.396 36.807C29.7863 36.807 31.1311 36.5791 32.4531 36.2372V30.767Z" fill="#58E4FF"/>
              </g>
              <defs>
                <clipPath id="sidebar_logo_mini_clip">
                  <rect width="39" height="33" fill="white" transform="translate(1 4)" />
                </clipPath>
              </defs>
            </svg>
          </div>
        </div>
        
        {/* Кнопка сворачивания в развернутом состоянии - справа от логотипа */}
        {!isCollapsed && (
          <button
            onClick={handleToggleCollapse}
            className="absolute right-[20px] top-1/2 -translate-y-1/2 p-1 hover:bg-[#EFF6FF] rounded transition-colors bg-[#F3F7FF]"
            title="Свернуть панель"
          >
            <img
              src={arrowSvg}
              alt="Collapse"
              style={{
                width: "16px",
                height: "16px",
                transform: "rotate(90deg) translateZ(0)",
                imageRendering: "-webkit-optimize-contrast",
                willChange: "transform",
                backfaceVisibility: "hidden",
              }}
            />
          </button>
        )}

        {/* Кнопка разворачивания в свернутом состоянии - под логотипом */}
        {isCollapsed && (
          <button
            onClick={handleToggleCollapse}
            className="flex items-center justify-center w-[24px] h-[24px] hover:bg-[#EFF6FF] rounded transition-colors bg-[#F3F7FF]"
            title="Развернуть панель"
          >
            <img
              src={arrowSvg}
              alt="Expand"
              style={{
                width: "16px",
                height: "16px",
                transform: "rotate(-90deg) translateZ(0)",
                imageRendering: "-webkit-optimize-contrast",
                willChange: "transform",
                backfaceVisibility: "hidden",
              }}
            />
          </button>
        )}
      </div>

      <div style={{ ...styles.menuContainer, marginTop: isCollapsed ? "60px" : "40px" }}>
        {!isVeryNarrow && (
          <div
            style={styles.menuTitle}
            className="font-['Montserrat'] font-semibold text-[12px] leading-[150%] tracking-[0.4px]"
          >
            Меню
          </div>
        )}

        <div className={`flex flex-col gap-[10px] ${isCollapsed ? "items-center" : "px-[16px]"}`}>
          <MenuItem
            icon={
              <img
                src={activeMenu === "reports" ? reportSvg : reportColorSvg}
                alt="Reports"
                style={{
                  imageRendering: "-webkit-optimize-contrast",
                  transform: "translateZ(0)",
                  willChange: "transform",
                  backfaceVisibility: "hidden",
                }}
              />
            }
            text="Отчёты"
            active={activeMenu === "reports"}
            onClick={() => handleMenuClick("reports")}
            sidebarWidth={displayWidth}
          />
            <MenuItem
            icon={
              <img
                src={summarizationSvg}
                alt="Summarization"
                style={{
                  imageRendering: "-webkit-optimize-contrast",
                  transform: "translateZ(0)",
                  willChange: "transform",
                  backfaceVisibility: "hidden",
                }}
              />
            }
            text="Саммаризации"
            active={activeMenu === "summarization"}
            onClick={() => handleMenuClick("summarization")}
            sidebarWidth={displayWidth}
          /> 
          <MenuItem
            icon={
              <svg
                width="22"
                height="22"
                viewBox="0 0 22 22"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                style={{
                  shapeRendering: "geometricPrecision",
                  textRendering: "geometricPrecision",
                  transform: "translateZ(0)",
                }}
              >
                <path
                  d="M3.66663 11C3.66663 7.54299 3.66663 5.81451 4.74057 4.74057C5.81451 3.66663 7.54299 3.66663 11 3.66663C14.4569 3.66663 16.1854 3.66663 17.2594 4.74057C18.3333 5.81451 18.3333 7.54299 18.3333 11C18.3333 14.4569 18.3333 16.1854 17.2594 17.2594C16.1854 18.3333 14.4569 18.3333 11 18.3333C7.54299 18.3333 5.81451 18.3333 4.74057 17.2594C3.66663 16.1854 3.66663 14.4569 3.66663 11Z"
                  stroke={activeMenu === "dashboards" ? "#FFFFFF" : "#0177FB"}
                  strokeWidth="1.5"
                />
                <path
                  d="M7.33337 12.4667L9.01483 10.7852C9.30121 10.4988 9.76553 10.4988 10.0519 10.7852L11.2148 11.9481C11.5012 12.2345 11.9655 12.2345 12.2519 11.9481L14.6667 9.53333M14.6667 9.53333V11.3667M14.6667 9.53333H12.8334"
                  stroke={activeMenu === "dashboards" ? "#FFFFFF" : "#0177FB"}
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
            text="Дашборды"
            active={activeMenu === "dashboards"}
            onClick={() => handleMenuClick("dashboards")}
            sidebarWidth={displayWidth}
          />
        </div>
        {!isVeryNarrow && (userData?.company_role === "admin" || userData?.is_admin === true) && (
          <div style={styles.divider} />
        )}

        <div className={`flex flex-col gap-[10px] ${isCollapsed ? "items-center mt-[10px]" : "px-[16px]"}`}>
          {/* Показываем настройки для админов или пользователей с is_admin = true */}
          {(userData?.company_role === "admin" || userData?.is_admin === true) && (
            <MenuItem
              icon={
                <img
                  src={settingSvg}
                  alt="Settings"
                  style={{
                    imageRendering: "-webkit-optimize-contrast",
                    transform: "translateZ(0)",
                    willChange: "transform",
                    backfaceVisibility: "hidden",
                  }}
                />
              }
              text="Настройки"
              sidebarWidth={displayWidth}
              active={activeMenu === "settings"}
              onClick={() => handleMenuClick("settings")}
              type="secondary"
            />
          )}
          {/* Всегда рендерим кнопку для отслеживания позиции */}
          <div 
            ref={helpMenuItemRef}
            style={isHelpDrawerOpen ? { visibility: 'hidden' } : undefined}
          >
            <MenuItem
              icon={<img src={helpSvg} alt="Help" />}
              text="Помощь"
              sidebarWidth={displayWidth}
              active={isHelpDrawerOpen || activeMenu === "help"}
              onClick={() => handleMenuClick("help")}
            />
          </div>
          {/* Когда панель открыта, рендерим кнопку через Portal поверх overlay */}
          {isHelpDrawerOpen && helpMenuItemPosition && createPortal(
            <div
              style={{
                position: 'fixed',
                top: `${helpMenuItemPosition.top}px`,
                left: `${helpMenuItemPosition.left}px`,
                width: `${helpMenuItemPosition.width}px`,
                height: `${helpMenuItemPosition.height}px`,
                zIndex: 75, // Выше overlay (70), но ниже панели HelpDrawer (80)
                pointerEvents: 'auto',
              }}
            >
              <MenuItem
                icon={<img src={helpSvg} alt="Help" />}
                text="Помощь"
                sidebarWidth={displayWidth}
                active={true}
                onClick={() => handleMenuClick("help")}
              />
            </div>,
            document.body
          )}
        </div>
      </div>

      <div style={styles.bottomSection} className={`${isCollapsed ? "p-[16px] flex justify-center" : "p-[16px]"}`}>
        {/* Селектор компании для суперадминов */}
        {!isCollapsed && <AdminCompanySelector className="mb-2" />}

        {isLoggedIn && width > 110}

        <div className="relative" ref={collapsedProfileRef}>
          {isCollapsed ? (
            // Свернутое состояние - только кружок, центрированный
            <>
              <div
                onClick={handleProfileClick}
                data-profile-section
                className="cursor-pointer flex justify-center"
              >
                <div className="w-[42px] h-[42px] bg-gray-200 rounded-full flex items-center justify-center">
                  {userData?.full_name
                    ? userData.full_name.charAt(0).toUpperCase()
                    : "R"}
                </div>
              </div>
              
              {/* Popover для свернутого состояния */}
              {isCollapsedProfilePopoverOpen && (
                <div
                  className="absolute left-full bottom-full  bg-white rounded-[10px] shadow-lg border border-gray-200 min-w-[180px]"
                  style={{ zIndex: 9999999 }}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                >
                  <div className="flex flex-col">
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsCollapsedProfilePopoverOpen(false);
                        if (userData?.company_role === "admin" || userData?.is_admin === true) {
                          navigate("/company");
                        } else {
                          navigate("/profile");
                        }
                      }}
                      className="w-full p-[10px] hover:bg-[#F3F7FF] text-[12px] font-medium text-[#0177FB] transition-colors text-left flex items-center justify-between"
                    >
                      Профиль
                      <svg
                        className="rotate-180"
                        width="16"
                        height="16"
                        viewBox="0 0 23 22"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        style={{
                          shapeRendering: "geometricPrecision",
                          textRendering: "geometricPrecision",
                          transform: "rotate(180deg)",
                        }}
                      >
                        <path
                          d="M14.9043 5L8.9043 11L14.9043 17"
                          stroke="#0177FB"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
                    <div className="h-[1px] bg-[#EBF2FF] w-full mx-[10px]" />
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsCollapsedProfilePopoverOpen(false);
                        handleLogout();
                      }}
                      className="w-full p-[10px] hover:bg-red-50 hover:text-red-600 text-[12px] font-medium text-red-600 transition-colors text-left flex items-center justify-between"
                    >
                      Выйти
                      <svg
                        width="23"
                        height="23"
                        viewBox="0 0 23 23"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        style={{
                          shapeRendering: "geometricPrecision",
                          textRendering: "geometricPrecision",
                          transform: "translateZ",
                        }}
                      >
                        <path
                          d="M12.4578 10.8613C12.4578 10.5575 12.2116 10.3113 11.9078 10.3113C11.6041 10.3113 11.3578 10.5575 11.3578 10.8613V12.3279C11.3578 12.6317 11.6041 12.8779 11.9078 12.8779C12.2116 12.8779 12.4578 12.6317 12.4578 12.3279V10.8613Z"
                          fill="#FF4C00"
                        />
                        <path
                          fillRule="evenodd"
                          clipRule="evenodd"
                          d="M13.1726 4.28113L14.9574 4.57859C15.8049 4.71984 16.4916 4.83427 17.0287 4.99418C17.5881 5.16072 18.0503 5.39402 18.4061 5.81407C18.7619 6.23411 18.9161 6.72835 18.9884 7.30751C19.0578 7.86362 19.0578 8.55973 19.0578 9.41898V13.7702C19.0578 14.6294 19.0578 15.3255 18.9884 15.8817C18.9161 16.4608 18.7619 16.9551 18.4061 17.3751C18.0503 17.7951 17.5881 18.0284 17.0287 18.195C16.4916 18.3549 15.805 18.4693 14.9575 18.6106L13.1726 18.908C12.4149 19.0343 11.7885 19.1388 11.2881 19.1509C10.7634 19.1635 10.2769 19.0792 9.87096 18.7353C9.52832 18.4451 9.35863 18.0678 9.26969 17.6446H8.93511C8.10438 17.6446 7.42549 17.6446 6.88953 17.5726C6.3293 17.4972 5.84358 17.3342 5.45588 16.9465C5.06817 16.5588 4.90516 16.0731 4.82984 15.5129C4.75778 14.9769 4.7578 14.2981 4.75781 13.4673V9.72188C4.7578 8.89115 4.75778 8.21227 4.82984 7.67631C4.90516 7.11608 5.06817 6.63036 5.45588 6.24265C5.84358 5.85494 6.3293 5.69194 6.88953 5.61662C7.4255 5.54456 8.10436 5.54457 8.93511 5.54459L9.26969 5.54459C9.35863 5.12142 9.52831 4.7441 9.87096 4.45384C10.2769 4.10998 10.7634 4.02563 11.2881 4.03831C11.7885 4.0504 12.415 4.15483 13.1726 4.28113ZM9.15781 15.507C9.1578 15.8854 9.15779 16.2315 9.16619 16.5446H8.97448C8.09469 16.5446 7.49018 16.5434 7.0361 16.4824C6.59785 16.4235 6.38296 16.318 6.23369 16.1687C6.08443 16.0194 5.97895 15.8046 5.92003 15.3663C5.85898 14.9122 5.85781 14.3077 5.85781 13.4279V9.76126C5.85781 8.88147 5.85898 8.27695 5.92003 7.82288C5.97895 7.38463 6.08443 7.16973 6.23369 7.02047C6.38296 6.87121 6.59785 6.76573 7.0361 6.70681C7.49018 6.64576 8.09469 6.64459 8.97448 6.64459H9.16619C9.15779 6.95765 9.1578 7.30378 9.15781 7.68219V15.507ZM11.2616 5.13799C10.8639 5.12838 10.6947 5.19765 10.582 5.29316C10.4692 5.38866 10.3731 5.54415 10.3172 5.938C10.2591 6.34706 10.2578 6.90344 10.2578 7.72394V15.4652C10.2578 16.2857 10.2591 16.8421 10.3172 17.2512C10.3731 17.645 10.4692 17.8005 10.582 17.896C10.6947 17.9915 10.8639 18.0608 11.2616 18.0512C11.6746 18.0412 12.2236 17.951 13.033 17.8161L14.7408 17.5315C15.6327 17.3829 16.2512 17.2788 16.7149 17.1407C17.1638 17.0071 17.4013 16.8595 17.5668 16.6641C17.7323 16.4687 17.8389 16.2102 17.8969 15.7454C17.9568 15.2654 17.9578 14.6381 17.9578 13.7339V9.45528C17.9578 8.55107 17.9568 7.92382 17.8969 7.44379C17.8389 6.979 17.7323 6.72048 17.5668 6.52508C17.4013 6.32968 17.1638 6.1821 16.7149 6.04845C16.2512 5.91042 15.6327 5.80631 14.7408 5.65766L13.033 5.37303C12.2236 5.23814 11.6746 5.14797 11.2616 5.13799Z"
                          fill="#FF4C00"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            // Развернутое состояние - полный профиль
            <div
              style={styles.accountContainer}
              className="flex items-center justify-between cursor-pointer hover:bg-[#EBEDF1] transition-colors"
              onClick={handleProfileClick}
              data-profile-section
            >
              <div className="flex items-center min-w-0 flex-1">
                <div className="w-[42px] h-[42px] bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                  {userData?.full_name
                    ? userData.full_name.charAt(0).toUpperCase()
                    : "R"}
                </div>
                <div className="ml-3 min-w-0 flex-1 overflow-hidden">
                  <div className="text-sm font-medium truncate">
                    {userData?.full_name ? userData.full_name.split(" ")[0] : "Профиль"}
                  </div>
                  <div className="text-xs text-gray-500 truncate">
                    {userData?.full_name ? userData.full_name.split(" ").slice(1).join(" ") || "" : ""}
                  </div>
                </div>
              </div>
              
              {/* Кнопка выхода для админов */}
              {(userData?.company_role === "admin" || userData?.is_admin === true) && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleLogout();
                  }}
                  className="p-1 hover:bg-red-50 rounded transition-colors"
                  title="Выйти"
                >
                  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M11.5516 10.2695C11.5516 9.9657 11.3053 9.71946 11.0016 9.71946C10.6978 9.71946 10.4516 9.9657 10.4516 10.2695V11.7361C10.4516 12.0399 10.6978 12.2861 11.0016 12.2861C11.3053 12.2861 11.5516 12.0399 11.5516 11.7361V10.2695Z" fill="#FF4C00"/>
                    <path fillRule="evenodd" clipRule="evenodd" d="M12.2664 3.68934L14.0511 3.9868C14.8987 4.12804 15.5853 4.24247 16.1225 4.40238C16.6819 4.56892 17.144 4.80223 17.4999 5.22227C17.8557 5.64231 18.0098 6.13655 18.0822 6.71571C18.1516 7.27182 18.1516 7.96794 18.1516 8.82718V13.1784C18.1516 14.0376 18.1516 14.7338 18.0822 15.2899C18.0098 15.869 17.8557 16.3633 17.4999 16.7833C17.144 17.2033 16.6819 17.4367 16.1225 17.6032C15.5854 17.7631 14.8987 17.8775 14.0512 18.0188L12.2663 18.3162C11.5087 18.4425 10.8822 18.547 10.3819 18.5591C9.85714 18.5717 9.37062 18.4874 8.96471 18.1435C8.62207 17.8533 8.45238 17.476 8.36344 17.0528H8.02886C7.19813 17.0528 6.51924 17.0528 5.98328 16.9808C5.42305 16.9054 4.93733 16.7424 4.54963 16.3547C4.16192 15.967 3.99891 15.4813 3.92359 14.9211C3.85153 14.3851 3.85155 13.7063 3.85156 12.8755V9.13009C3.85155 8.29935 3.85153 7.62047 3.92359 7.08451C3.99891 6.52428 4.16192 6.03856 4.54963 5.65086C4.93733 5.26315 5.42305 5.10014 5.98328 5.02482C6.51925 4.95276 7.19811 4.95278 8.02886 4.95279L8.36344 4.95279C8.45238 4.52963 8.62206 4.1523 8.96471 3.86204C9.37062 3.51818 9.85714 3.43384 10.3819 3.44651C10.8822 3.4586 11.5087 3.56303 12.2664 3.68934ZM8.25156 14.9152C8.25155 15.2936 8.25154 15.6397 8.25994 15.9528H8.06823C7.18844 15.9528 6.58393 15.9516 6.12985 15.8906C5.6916 15.8317 5.47671 15.7262 5.32744 15.5769C5.17818 15.4277 5.0727 15.2128 5.01378 14.7745C4.95273 14.3204 4.95156 13.7159 4.95156 12.8361V9.16946C4.95156 8.28967 4.95273 7.68516 5.01378 7.23108C5.0727 6.79283 5.17818 6.57794 5.32744 6.42867C5.47671 6.27941 5.6916 6.17393 6.12985 6.11501C6.58393 6.05396 7.18844 6.05279 8.06823 6.05279H8.25994C8.25154 6.36586 8.25155 6.71199 8.25156 7.09039V14.9152ZM10.3553 4.54619C9.95764 4.53658 9.78846 4.60586 9.67572 4.70136C9.56298 4.79687 9.46684 4.95236 9.41094 5.3462C9.35288 5.75527 9.35156 6.31164 9.35156 7.13214V14.8734C9.35156 15.6939 9.35288 16.2503 9.41094 16.6594C9.46684 17.0532 9.56298 17.2087 9.67572 17.3042C9.78846 17.3997 9.95764 17.469 10.3553 17.4594C10.7684 17.4494 11.3174 17.3592 12.1267 17.2243L13.8345 16.9397C14.7264 16.7911 15.345 16.687 15.8086 16.5489C16.2575 16.4153 16.495 16.2677 16.6605 16.0723C16.8261 15.8769 16.9326 15.6184 16.9906 15.1536C17.0506 14.6736 17.0516 14.0463 17.0516 13.1421V8.86348C17.0516 7.95927 17.0506 7.33202 16.9906 6.85199C16.9326 6.3872 16.8261 6.12868 16.6605 5.93328C16.495 5.73788 16.2575 5.5903 15.8086 5.45665C15.345 5.31862 14.7264 5.21451 13.8345 5.06586L12.1267 4.78123C11.3174 4.64634 10.7684 4.55617 10.3553 4.54619Z" fill="#FF4C00"/>
                  </svg>
                </button>
              )}
            </div>
          )}

          {/* Дропдаун для выбора кабинета - только для обычных пользователей */}
          {!(userData?.company_role === "admin" || userData?.is_admin === true) && (
            <CabinetDropdown
              isOpen={isCabinetModalOpen}
              onClose={() => setIsCabinetModalOpen(false)}
              onSelect={handleCabinetSelect}
              sidebarWidth={width}
            />
          )}
        </div>
      </div>

      {/* Элемент для изменения размера - скрываем при свернутом состоянии */}
      {!isCollapsed && (
        <div
          style={styles.resizer}
          onMouseDown={() => {
            setIsResizing(true);
            document.addEventListener("mousemove", handleMouseMove);
            document.addEventListener("mouseup", handleMouseUp);
          }}
        />
      )}
    </div>
  );
};

export default Sidebar;